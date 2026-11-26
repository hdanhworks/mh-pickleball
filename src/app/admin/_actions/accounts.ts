'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db';
import { hashPassword, requireAdmin, verifyPassword } from '@/lib/auth';

const USER_RE = /^[a-z0-9._-]{3,30}$/;

export async function createUser(username: string, password: string) {
  await requireAdmin();
  const u = username.trim().toLowerCase();
  if (!USER_RE.test(u)) return { ok: false, error: 'Tên đăng nhập 3–30 ký tự: chữ thường, số, dấu . _ -' };
  if (password.length < 8) return { ok: false, error: 'Mật khẩu tối thiểu 8 ký tự' };
  const { data: exists } = await db().from('admin_users').select('id').eq('username', u).maybeSingle();
  if (exists) return { ok: false, error: 'Tên đăng nhập đã tồn tại' };
  const { error } = await db().from('admin_users').insert({ username: u, password_hash: hashPassword(password) });
  if (error) return { ok: false, error: error.message };
  revalidatePath('/admin/accounts');
  return { ok: true };
}

export async function deleteUser(id: string) {
  const s = await requireAdmin();
  if (id === s.userId) return { ok: false, error: 'Không thể tự xoá tài khoản đang đăng nhập' };
  await db().from('admin_users').delete().eq('id', id); // phiên của tài khoản bị xoá theo (on delete cascade)
  await db().from('admin_sessions').delete().eq('user_id', id);
  revalidatePath('/admin/accounts');
  return { ok: true };
}

export async function changePassword(current: string, next: string) {
  const s = await requireAdmin();
  if (next.length < 8) return { ok: false, error: 'Mật khẩu mới tối thiểu 8 ký tự' };
  const { data: user } = await db().from('admin_users').select('password_hash').eq('id', s.userId).maybeSingle();
  if (!user || !verifyPassword(current, user.password_hash)) return { ok: false, error: 'Mật khẩu hiện tại không đúng' };
  await db().from('admin_users').update({ password_hash: hashPassword(next) }).eq('id', s.userId);
  // Đăng xuất các thiết bị khác của tài khoản này
  await db().from('admin_sessions').delete().eq('user_id', s.userId).neq('id', s.id);
  return { ok: true };
}

/** Đăng xuất 1 tài khoản khỏi mọi thiết bị */
export async function revokeSessions(userId: string) {
  const s = await requireAdmin();
  let q = db().from('admin_sessions').delete().eq('user_id', userId);
  if (userId === s.userId) q = q.neq('id', s.id);
  await q;
  revalidatePath('/admin/accounts');
  return { ok: true };
}
