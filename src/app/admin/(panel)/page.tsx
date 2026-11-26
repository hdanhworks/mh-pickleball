import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { siteUrl, type Guest } from '@/lib/event';
import GuestManager from '@/components/admin/GuestManager';

export const metadata = { title: 'Khách mời · Admin' };

export default async function GuestsPage() {
  await requireAdmin();
  const { data, error } = await db().from('guests').select('*').order('created_at', { ascending: false });
  if (error) {
    return (
      <div className="font-mono text-sm">
        <p className="font-bold text-red-600">Không kết nối được database</p>
        <pre className="mt-2 whitespace-pre-wrap">{error.message}</pre>
        <p className="mt-3 text-neutral-500">Kiểm tra SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY và đã chạy supabase/schema.sql chưa.</p>
      </div>
    );
  }
  return <GuestManager guests={(data ?? []) as Guest[]} siteUrl={siteUrl()} />;
}
