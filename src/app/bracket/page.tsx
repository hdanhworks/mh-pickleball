/* eslint-disable @next/next/no-img-element */
import { db } from '@/lib/db';
import type { Match, Team } from '@/lib/event';
import BracketView from '@/components/BracketView';
import AutoRefresh from '@/components/AutoRefresh';

export const dynamic = 'force-dynamic';
export const metadata = { title: "Bracket · MH' Pickleball Open 2027" };

// Trang công khai: khách xem nhánh đấu trực tiếp (tự cập nhật mỗi 20 giây)
export default async function PublicBracket() {
  const [{ data: t }, { data: m }] = await Promise.all([
    db().from('teams').select('*'),
    db().from('matches').select('*'),
  ]);
  const matches = (m ?? []) as Match[];
  return (
    <main className="min-h-dvh bg-cream px-4 py-8 text-navy">
      <AutoRefresh seconds={20} />
      <div className="mx-auto max-w-5xl">
        <img src="/logo.png" alt="MH' Pickleball Open 2027" className="mx-auto w-48 h-auto" />
        <h1 className="mt-4 text-center font-almendra text-3xl font-bold">Mixed Double Tournament</h1>
        <div className="mt-6">
          {matches.length
            ? <BracketView matches={matches} teams={(t ?? []) as Team[]} theme="guest" />
            : <p className="text-center font-almendra text-lg">The bracket will appear here once the tournament starts 🎾</p>}
        </div>
      </div>
    </main>
  );
}
