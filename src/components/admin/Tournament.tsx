'use client';

import { useState, useTransition } from 'react';
import { addTeam, clearBracket, deleteTeam, generateBracket, generateTeams, setWinner } from '@/app/admin/_actions/tournament';
import { roundsFor } from '@/lib/bracket';
import { teamName, type Guest, type Match, type Team } from '@/lib/event';
import BracketView from '../BracketView';
import { Stat, btn, btnPrimary, input, useToast } from './ui';

const SOURCE: Record<Team['source'], string> = { partner: '🤝 Partner', random: '🎲 Ngẫu nhiên', manual: '✍️ Thêm tay' };

export default function Tournament({ present, teams, matches }: { present: Guest[]; teams: Team[]; matches: Match[] }) {
  const [busy, start] = useTransition();
  const [p1, setP1] = useState('');
  const [p2, setP2] = useState('');
  const toast = useToast();

  const inTeam = new Set(teams.flatMap((t) => [t.player1_id, t.player2_id]).filter(Boolean));
  const waiting = present.filter((g) => !inTeam.has(g.id));
  const inBracket = new Set(matches.flatMap((m) => [m.team_a, m.team_b]).filter(Boolean));
  const notInBracket = matches.length ? teams.filter((t) => !matches.some((m) => m.round === 1 && (m.team_a === t.id || m.team_b === t.id))) : [];
  const byes = teams.length >= 2 ? 2 ** roundsFor(teams.length) - teams.length : 0;

  const run = (fn: () => Promise<{ ok: boolean; error?: string } & Record<string, unknown>>, okMsg: (r: Record<string, unknown>) => string) =>
    start(async () => {
      const r = await fn();
      toast.show(r.ok ? okMsg(r) : r.error ?? 'Có lỗi');
    });

  return (
    <div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="👥 Đã check-in" value={present.length} />
        <Stat label="🎾 Số đội" value={teams.length} />
        <Stat label="⏳ Chưa có đội" value={waiting.length} />
        <Stat label="🎟️ Lượt đặc cách" value={byes} sub={teams.length >= 2 ? `nhánh ${2 ** roundsFor(teams.length)} chỗ` : undefined} />
      </section>

      {/* ---------------- Bước 1: Ghép đội ---------------- */}
      <section className="mt-6 border-2 border-navy bg-white p-4 sm:p-5">
        <h2 className="font-bold text-navy">Bước 1 · Ghép đội (từ những người đã check-in)</h2>
        <p className="mt-1 text-xs text-neutral-500">
          Người có partner được ghép với partner của mình. Người “cần ghép cặp” được ghép ngẫu nhiên với nhau.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={btnPrimary} disabled={busy}
            onClick={() => {
              if ((teams.length || matches.length) && !confirm('Xoá toàn bộ đội và nhánh đấu hiện tại để ghép lại từ đầu?')) return;
              run(() => generateTeams('reset'), (r) => `Đã tạo ${r.created} đội${r.leftover ? ` · ${r.leftover} đang chờ người ghép` : ''}`);
            }}>
            🎲 Ghép đội tự động (làm lại từ đầu)
          </button>
          <button className={`${btn} !px-3 !py-2 !text-sm`} disabled={busy || !waiting.length}
            onClick={() => run(() => generateTeams('append'), (r) =>
              `Đã thêm ${r.created} đội${r.leftover ? ` · ${r.leftover} đang chờ` : ''}${r.bracketOutdated ? ' · nhớ tạo lại nhánh đấu' : ''}`)}>
            ➕ Ghép thêm người mới tới ({waiting.length})
          </button>
        </div>

        {waiting.length > 0 && (
          <div className="mt-4 border border-amber-200 bg-amber-50 p-3 text-sm">
            <p className="font-medium text-amber-900">Đã check-in nhưng chưa có đội:</p>
            <p className="mt-1 text-amber-900/80">{waiting.map((g) => g.display_name).join(', ')}</p>
          </div>
        )}

        <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => { e.preventDefault(); run(() => addTeam(p1, p2), () => { setP1(''); setP2(''); return 'Đã thêm đội ✓'; }); }}>
          <input list="waiting" value={p1} onChange={(e) => setP1(e.target.value)} placeholder="Người chơi 1" className={input} />
          <input list="waiting" value={p2} onChange={(e) => setP2(e.target.value)} placeholder="Người chơi 2" className={input} />
          <datalist id="waiting">{waiting.map((g) => <option key={g.id} value={g.display_name} />)}</datalist>
          <button className={btnPrimary} disabled={busy}>Thêm đội</button>
        </form>

        <ul className="mt-4 grid gap-1.5 sm:grid-cols-2">
          {teams.map((t, i) => (
            <li key={t.id} className="flex items-center justify-between gap-2 border border-neutral-200 px-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="mr-1.5 text-neutral-400 tabular-nums">#{i + 1}</span>
                <b>{teamName(t)}</b>
                <span className="ml-2 text-[11px] text-neutral-500">{SOURCE[t.source]}</span>
                {matches.length > 0 && !inBracket.has(t.id) && <span className="ml-1 text-[11px] text-amber-700">· chưa vào nhánh</span>}
              </span>
              <button className={`${btn} text-red-600 shrink-0`} disabled={busy}
                onClick={() => confirm(`Xoá đội ${teamName(t)}?`) && run(() => deleteTeam(t.id), () => 'Đã xoá đội')}>Xoá</button>
            </li>
          ))}
          {!teams.length && <li className="text-sm text-neutral-500">Chưa có đội nào.</li>}
        </ul>
      </section>

      {/* ---------------- Bước 2: Nhánh đấu ---------------- */}
      <section className="mt-6 border-2 border-navy bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-navy">Bước 2 · Nhánh đấu loại trực tiếp</h2>
          <a href="/bracket" target="_blank" className="text-xs underline text-neutral-500">Trang xem công khai cho khách ↗</a>
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          Bốc thăm ngẫu nhiên. Nếu số đội không phải 2, 4, 8, 16…, hệ thống chọn ngẫu nhiên đội được <b>đặc cách</b> vào thẳng vòng sau.
          Bấm vào tên đội để chọn đội thắng — đội thắng tự vào trận kế tiếp. Bấm lại để huỷ.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button className={btnPrimary} disabled={busy || teams.length < 2}
            onClick={() => {
              if (matches.length && !confirm('Bốc thăm lại sẽ xoá toàn bộ kết quả hiện tại. Tiếp tục?')) return;
              run(generateBracket, (r) => `Đã tạo nhánh đấu${r.byes ? ` · ${r.byes} đội được đặc cách` : ''}`);
            }}>
            🏆 {matches.length ? 'Bốc thăm lại' : 'Tạo nhánh đấu'}
          </button>
          {matches.length > 0 && (
            <button className={`${btn} !px-3 !py-2 !text-sm text-red-600`} disabled={busy}
              onClick={() => confirm('Xoá nhánh đấu? (Giữ nguyên các đội)') && run(clearBracket, () => 'Đã xoá nhánh đấu')}>
              Xoá nhánh đấu
            </button>
          )}
        </div>
        {notInBracket.length > 0 && (
          <p className="mt-3 border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
            Có {notInBracket.length} đội mới chưa nằm trong nhánh đấu. Bấm “Bốc thăm lại” để đưa vào.
          </p>
        )}
        <div className="mt-5">
          {matches.length
            ? <BracketView matches={matches} teams={teams} busy={busy}
                onPick={(id, team) => run(() => setWinner(id, team), () => (team ? 'Đã cập nhật đội thắng ✓' : 'Đã huỷ kết quả'))} />
            : <p className="text-sm text-neutral-500">Chưa có nhánh đấu.</p>}
        </div>
      </section>
      {toast.node}
    </div>
  );
}
