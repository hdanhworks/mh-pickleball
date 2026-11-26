import 'server-only';
import { db } from './db';
import type { Guest } from './event';

export type CheckinResult =
  | { status: 'invalid' }
  | { status: 'ok' | 'already' | 'walkin'; guest: Pick<Guest, 'id' | 'display_name' | 'rsvp' | 'has_partner' | 'partner_name' | 'checked_in_at'> };

/** Lấy token từ nội dung QR (link .../admin/c/<token> hoặc chính token) */
export function parseToken(raw: string) {
  const s = String(raw ?? '').trim();
  const m = s.match(/\/admin\/c\/([A-Za-z0-9_-]+)/);
  const t = m ? m[1] : s;
  return /^[A-Za-z0-9_-]{8,40}$/.test(t) ? t : null;
}

export async function checkInByToken(raw: string, by: string): Promise<CheckinResult> {
  const token = parseToken(raw);
  if (!token) return { status: 'invalid' };
  const { data } = await db().from('guests').select('*').eq('checkin_token', token).maybeSingle();
  const g = data as Guest | null;
  if (!g) return { status: 'invalid' };

  const pick = (x: Guest) => ({
    id: x.id, display_name: x.display_name, rsvp: x.rsvp, has_partner: x.has_partner,
    partner_name: x.partner_name, checked_in_at: x.checked_in_at,
  });
  if (g.checked_in_at) return { status: 'already', guest: pick(g) };

  const at = new Date().toISOString();
  await db().from('guests').update({ checked_in_at: at, checked_in_by: by }).eq('id', g.id);
  return { status: g.rsvp === 'yes' ? 'ok' : 'walkin', guest: pick({ ...g, checked_in_at: at }) };
}

export async function setCheckin(id: string, arrived: boolean, by: string) {
  const { error } = await db()
    .from('guests')
    .update(arrived ? { checked_in_at: new Date().toISOString(), checked_in_by: by } : { checked_in_at: null, checked_in_by: null })
    .eq('id', id);
  return { ok: !error, error: error?.message };
}
