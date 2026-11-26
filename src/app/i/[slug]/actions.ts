'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { checkinUrl, type Guest } from '@/lib/event';

export async function submitRsvp(
  slug: string,
  input: { attending: boolean; hasPartner: boolean | null; partnerName: string },
) {
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(slug)) return { ok: false, error: 'Invalid invitation' };

  const { data: g } = await db().from('guests').select('*').eq('slug', slug).maybeSingle();
  const guest = g as Guest | null;
  if (!guest) return { ok: false, error: 'Invitation not found' };
  if (guest.checked_in_at) return { ok: false, error: "You've already checked in — please talk to the host to make changes." };

  const attending = !!input.attending;
  const hasPartner = attending ? !!input.hasPartner : null;
  const partnerName = attending && hasPartner ? String(input.partnerName ?? '').trim().slice(0, 60) : null;
  if (attending && hasPartner && !partnerName) return { ok: false, error: "Please enter your partner's name." };

  const { data, error } = await db()
    .from('guests')
    .update({
      rsvp: attending ? 'yes' : 'no',
      has_partner: hasPartner,
      partner_name: partnerName,
      rsvp_at: new Date().toISOString(),
    })
    .eq('id', guest.id)
    .select('*')
    .single();
  if (error || !data) return { ok: false, error: 'Could not save, please try again.' };

  revalidatePath('/admin');
  const u = data as Guest;
  return {
    ok: true,
    rsvp: u.rsvp,
    has_partner: u.has_partner,
    partner_name: u.partner_name,
    checkinUrl: u.rsvp === 'yes' ? checkinUrl(u.checkin_token) : null,
  };
}
