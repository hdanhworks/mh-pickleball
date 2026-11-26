'use server';

import { redirect } from 'next/navigation';
import { SESSION, authenticate, clientInfo, createSession, destroySession, loginStatus, recordAttempt, requireAdmin } from '@/lib/auth';

const safeNext = (n: unknown) => {
  const s = String(n ?? '');
  return s.startsWith('/admin') && !s.startsWith('//') ? s : '/admin';
};

export async function login(formData: FormData) {
  const username = String(formData.get('username') ?? '');
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));
  const back = (q: string) => `/admin/login?${q}${next !== '/admin' ? `&next=${encodeURIComponent(next)}` : ''}`;

  const { ip } = await clientInfo();
  const status = await loginStatus(ip);
  if (status.locked) redirect(back(`locked=${status.retryMinutes}`));

  const { user, dbError } = await authenticate(username, password);
  if (dbError) redirect(back(`db=${encodeURIComponent(dbError.slice(0, 160))}`)); // lỗi kết nối, không tính là nhập sai
  if (!user) {
    await recordAttempt(ip, username, false);
    const left = status.remaining - 1;
    redirect(back(left <= 0 ? `locked=${SESSION.lockMinutes}` : `error=1&left=${left}`));
  }

  await recordAttempt(ip, username, true);
  await createSession(user.id);
  redirect(next);
}

export async function logout() {
  await destroySession(false);
  redirect('/admin/login');
}

export async function logoutAll() {
  await requireAdmin();
  await destroySession(true);
  redirect('/admin/login?all=1');
}
