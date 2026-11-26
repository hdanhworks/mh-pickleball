'use server';

import { customAlphabet } from 'nanoid';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import type { Rsvp } from '@/lib/event';

// Bỏ ký tự dễ nhầm (0/O, 1/l/I)
const ALPHA = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const makeSlug = customAlphabet(ALPHA, 8);
const makeToken = customAlphabet(ALPHA, 20);
const clean = (s: unknown, max = 60) => String(s ?? '').trim().slice(0, max);

export async function createGuests(input: { names: string[]; note?: string }) {
  await requireAdmin();
  const names = input.names.map((n) => clean(n)).filter(Boolean).slice(0, 300);
  if (!names.length) return { ok: false, error: 'Chưa nhập tên khách' };
  const rows = names.map((display_name) => ({
    slug: makeSlug(), checkin_token: makeToken(), display_name, note: clean(input.note, 300) || null,
  }));
  const { error } = await db().from('guests').insert(rows);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin');
  return { ok: true, count: rows.length };
}

export async function updateGuest(
  id: string,
  patch: { display_name: string; note: string; rsvp: Rsvp; has_partner: boolean | null; partner_name: string },
) {
  await requireAdmin();
  const display_name = clean(patch.display_name);
  if (!display_name) return { ok: false, error: 'Tên không được để trống' };
  const rsvp: Rsvp = ['pending', 'yes', 'no'].includes(patch.rsvp) ? patch.rsvp : 'pending';
  const has_partner = rsvp === 'yes' ? !!patch.has_partner : null;
  const partner_name = rsvp === 'yes' && has_partner ? clean(patch.partner_name) || null : null;

  const { error } = await db()
    .from('guests')
    .update({ display_name, note: clean(patch.note, 300) || null, rsvp, has_partner, partner_name })
    .eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin', 'layout');
  return { ok: true };
}

export async function deleteGuest(id: string) {
  await requireAdmin();
  const { error } = await db().from('guests').delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin', 'layout');
  return { ok: true };
}
