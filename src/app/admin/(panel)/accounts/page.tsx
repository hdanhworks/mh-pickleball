import { db } from '@/lib/db';
import { SESSION, requireAdmin } from '@/lib/auth';
import Accounts from '@/components/admin/Accounts';

export const metadata = { title: 'Tài khoản · Admin' };

export default async function AccountsPage() {
  const s = await requireAdmin();
  const [{ data: users }, { data: sessions }] = await Promise.all([
    db().from('admin_users').select('id, username, created_at, last_login_at').order('created_at'),
    db().from('admin_sessions').select('user_id, expires_at').gt('expires_at', new Date().toISOString()),
  ]);
  const counts: Record<string, number> = {};
  for (const x of sessions ?? []) counts[x.user_id] = (counts[x.user_id] ?? 0) + 1;
  return (
    <Accounts
      me={s.userId}
      users={(users ?? []).map((u) => ({ ...u, sessions: counts[u.id] ?? 0 }))}
      limits={SESSION}
    />
  );
}
