'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { buildBracket, randomPairs } from '@/lib/bracket';
import { fold, type Guest, type Match, type Team } from '@/lib/event';

const refresh = () => { revalidatePath('/admin/tournament'); revalidatePath('/bracket'); };
const clean = (s: unknown) => String(s ?? '').trim().slice(0, 60);

async function load() {
  const [{ data: g }, { data: t }, { data: m }] = await Promise.all([
    db().from('guests').select('*').not('checked_in_at', 'is', null),
    db().from('teams').select('*'),
    db().from('matches').select('*'),
  ]);
  return { present: (g ?? []) as Guest[], teams: (t ?? []) as Team[], matches: (m ?? []) as Match[] };
}

/** So tên partner khách điền với tên khách khác (không dấu, không phân biệt hoa thường) */
function sameName(a: string, b: string) {
  const x = fold(a), y = fold(b);
  if (!x || !y) return false;
  if (x === y) return true;
  return Math.min(x.length, y.length) >= 3 && (x.includes(y) || y.includes(x));
}

/**
 * Ghép đội từ những người ĐÃ CHECK-IN.
 *  - mode 'reset'  : xoá hết đội + nhánh đấu, ghép lại từ đầu
 *  - mode 'append' : chỉ ghép những người chưa có đội (người tới muộn)
 * Ưu tiên: người đã có partner → bắt cặp với partner (nếu partner cũng là khách đã check-in thì gộp 1 đội).
 * Còn lại ghép ngẫu nhiên. Số lẻ → 1 người chờ (thêm tay hoặc đợi người tới sau).
 */
export async function generateTeams(mode: 'reset' | 'append') {
  await requireAdmin();
  let { present, teams, matches } = await load();

  if (mode === 'reset') {
    await db().from('matches').delete().not('id', 'is', null);
    await db().from('teams').delete().not('id', 'is', null);
    teams = []; matches = [];
  }

  const inTeam = new Set(teams.flatMap((t) => [t.player1_id, t.player2_id]).filter(Boolean) as string[]);
  const pool = present.filter((g) => !inTeam.has(g.id));
  const used = new Set<string>();
  const rows: Omit<Team, 'id' | 'created_at'>[] = [];

  for (const g of pool) {
    if (used.has(g.id) || !g.has_partner || !g.partner_name) continue;
    const mate = pool.find((o) => o.id !== g.id && !used.has(o.id) && sameName(g.partner_name!, o.display_name));
    used.add(g.id);
    if (mate) {
      used.add(mate.id);
      rows.push({ player1_id: g.id, player1_name: g.display_name, player2_id: mate.id, player2_name: mate.display_name, source: 'partner' });
    } else {
      rows.push({ player1_id: g.id, player1_name: g.display_name, player2_id: null, player2_name: g.partner_name, source: 'partner' });
    }
  }

  const rest = pool.filter((g) => !used.has(g.id));
  const { pairs, leftover } = randomPairs(rest);
  for (const [a, b] of pairs) {
    rows.push({ player1_id: a.id, player1_name: a.display_name, player2_id: b.id, player2_name: b.display_name, source: 'random' });
  }

  if (rows.length) {
    const { error } = await db().from('teams').insert(rows);
    if (error) return { ok: false, error: error.message };
  }
  refresh();
  return {
    ok: true,
    created: rows.length,
    leftover: leftover?.display_name ?? null,
    bracketOutdated: mode === 'append' && matches.length > 0 && rows.length > 0,
  };
}

export async function addTeam(p1: string, p2: string) {
  await requireAdmin();
  const a = clean(p1), b = clean(p2);
  if (!a || !b) return { ok: false, error: 'Nhập đủ tên 2 người' };
  const { present, teams } = await load();
  const inTeam = new Set(teams.flatMap((t) => [t.player1_id, t.player2_id]).filter(Boolean));
  const find = (n: string) => present.find((g) => !inTeam.has(g.id) && fold(g.display_name) === fold(n));
  const ga = find(a), gb = find(b);
  const { error } = await db().from('teams').insert({
    player1_id: ga?.id ?? null, player1_name: ga?.display_name ?? a,
    player2_id: gb && gb.id !== ga?.id ? gb.id : null, player2_name: gb?.display_name ?? b,
    source: 'manual',
  });
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteTeam(id: string) {
  await requireAdmin();
  const { matches } = await load();
  if (matches.some((m) => m.team_a === id || m.team_b === id)) {
    return { ok: false, error: 'Đội đang có trong nhánh đấu. Xoá nhánh đấu trước.' };
  }
  await db().from('teams').delete().eq('id', id);
  refresh();
  return { ok: true };
}

export async function generateBracket() {
  await requireAdmin();
  const { teams } = await load();
  if (teams.length < 2) return { ok: false, error: 'Cần ít nhất 2 đội' };
  const draft = buildBracket(teams.map((t) => t.id));
  await db().from('matches').delete().not('id', 'is', null);
  const { error } = await db().from('matches').insert(draft);
  if (error) return { ok: false, error: error.message };
  refresh();
  return { ok: true, byes: draft.filter((m) => m.is_bye).length };
}

export async function clearBracket() {
  await requireAdmin();
  await db().from('matches').delete().not('id', 'is', null);
  refresh();
  return { ok: true };
}

/** Chọn đội thắng (teamId) hoặc huỷ kết quả (null). Đội thắng tự vào trận kế tiếp. */
export async function setWinner(matchId: string, teamId: string | null) {
  await requireAdmin();
  const { matches } = await load();
  const m = matches.find((x) => x.id === matchId);
  if (!m) return { ok: false, error: 'Không tìm thấy trận' };
  if (m.is_bye) return { ok: false, error: 'Trận đặc cách không đổi được' };
  if (teamId && teamId !== m.team_a && teamId !== m.team_b) return { ok: false, error: 'Đội không thuộc trận này' };
  if (teamId && (!m.team_a || !m.team_b)) return { ok: false, error: 'Trận chưa đủ 2 đội' };

  const next = matches.find((x) => x.round === m.round + 1 && x.slot === Math.floor(m.slot / 2));
  const side = m.slot % 2 === 0 ? 'team_a' : 'team_b';
  if (next && next.winner && m.winner && next[side] === m.winner && teamId !== m.winner) {
    return { ok: false, error: 'Trận vòng sau đã có kết quả. Huỷ kết quả trận sau trước.' };
  }

  await db().from('matches').update({ winner: teamId }).eq('id', m.id);
  if (next) await db().from('matches').update({ [side]: teamId }).eq('id', next.id);
  refresh();
  return { ok: true };
}
