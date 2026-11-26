import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import type { Guest } from '@/lib/event';
import CheckinList from '@/components/admin/CheckinList';

export const metadata = { title: 'Check-in · Admin' };

export default async function CheckinPage() {
  await requireAdmin();
  const { data } = await db().from('guests').select('*').order('display_name');
  return <CheckinList guests={(data ?? []) as Guest[]} />;
}
