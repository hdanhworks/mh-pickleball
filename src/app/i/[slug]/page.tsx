import { cache } from 'react';
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { EVENT, checkinUrl, type Guest } from '@/lib/event';
import Invitation from '@/components/invite/Invitation';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ preview?: string }> };

const getGuest = cache(async (slug: string): Promise<Guest | null> => {
  if (!/^[A-Za-z0-9_-]{4,32}$/.test(slug)) return null;
  const { data } = await db().from('guests').select('*').eq('slug', slug).maybeSingle();
  return (data as Guest) ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await getGuest((await params).slug);
  if (!g) return { title: 'Invitation not found' };
  const title = `hey ${g.display_name}, you're invited to ${EVENT.title} 🎾`;
  const description = `${EVENT.date} · ${EVENT.time.from} to ${EVENT.time.to} · ${EVENT.location.name}`;
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: '/og.jpg', width: 1200, height: 630 }], type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images: ['/og.jpg'] },
  };
}

// Bot xem trước link (Zalo, Messenger...) không tính là "đã mở thiệp"
const BOT_UA = /bot|crawl|spider|preview|facebookexternalhit|zalo|whatsapp|telegram|slack|discord|skype/i;

export default async function InvitePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { preview } = await searchParams;
  const g = await getGuest(slug);
  if (!g) notFound();

  const ua = (await headers()).get('user-agent') ?? '';
  if (preview !== '1' && !BOT_UA.test(ua)) {
    await db()
      .from('guests')
      .update({ opened_at: g.opened_at ?? new Date().toISOString(), open_count: g.open_count + 1 })
      .eq('id', g.id);
  }

  return (
    <Invitation
      guest={{
        slug: g.slug, display_name: g.display_name, rsvp: g.rsvp,
        has_partner: g.has_partner, partner_name: g.partner_name, checked_in_at: g.checked_in_at,
      }}
      checkinUrl={g.rsvp === 'yes' ? checkinUrl(g.checkin_token) : null}
    />
  );
}
