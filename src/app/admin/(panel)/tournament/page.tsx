import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import type { Guest, Match, Team } from '@/lib/event';
import Tournament from '@/components/admin/Tournament';

export const metadata = { title: 'Giải đấu · Admin' };

export default async function TournamentPage() {
  await requireAdmin();
  const [{ data: g }, { data: t }, { data: m }] = await Promise.all([
    db().from('guests').select('*').not('checked_in_at', 'is', null).order('display_name'),
    db().from('teams').select('*').order('created_at'),
    db().from('matches').select('*').order('round').order('slot'),
  ]);
  return <Tournament present={(g ?? []) as Guest[]} teams={(t ?? []) as Team[]} matches={(m ?? []) as Match[]} />;
}
