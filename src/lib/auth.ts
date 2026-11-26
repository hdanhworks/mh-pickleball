import 'server-only';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from './db';

/* ============================================================
 *  Cấu hình phiên đăng nhập (đổi bằng biến môi trường)
 * ============================================================ */
const num = (v: string | undefined, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export const SESSION = {
  maxHours: num(process.env.SESSION_MAX_HOURS, 12),
  idleMinutes: num(process.env.SESSION_IDLE_MINUTES, 120),
  maxDevices: num(process.env.SESSION_MAX_DEVICES, 3),
  maxAttempts: num(process.env.LOGIN_MAX_ATTEMPTS, 5),
  lockMinutes: num(process.env.LOGIN_LOCK_MINUTES, 15),
};

const COOKIE = 'mh_admin';
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

function safeEqual(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/* ---------------- Mật khẩu (scrypt + salt) ---------------- */
export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(pw, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(pw: string, stored: string) {
  const [algo, salt, hash] = stored.split('$');
  if (algo !== 'scrypt' || !salt || !hash) return false;
  return safeEqual(scryptSync(pw, salt, 64).toString('hex'), hash);
}

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  return { ip, ua: (h.get('user-agent') ?? '').slice(0, 200) };
}

/* ---------------- Chống dò mật khẩu ---------------- */
export async function loginStatus(ip: string) {
  const since = new Date(Date.now() - SESSION.lockMinutes * 60_000).toISOString();
  const { data } = await db()
    .from('admin_login_attempts')
    .select('success, created_at')
    .eq('ip', ip)
    .gte('created_at', since)
    .order('created_at', { ascending: false })
    .limit(SESSION.maxAttempts);

  let fails = 0;
  for (const a of data ?? []) {
    if (a.success) break;
    fails++;
  }
  const locked = fails >= SESSION.maxAttempts;
  let retryMinutes = 0;
  if (locked && data?.length) {
    const unlockAt = new Date(data[0].created_at).getTime() + SESSION.lockMinutes * 60_000;
    retryMinutes = Math.max(1, Math.ceil((unlockAt - Date.now()) / 60_000));
  }
  return { locked, remaining: Math.max(0, SESSION.maxAttempts - fails), retryMinutes };
}

export async function recordAttempt(ip: string, username: string, success: boolean) {
  await db().from('admin_login_attempts').insert({ ip, username: username.slice(0, 60), success });
}

/**
 * Kiểm tra tài khoản. Nếu CHƯA có tài khoản nào, đăng nhập bằng
 * ADMIN_USERNAME / ADMIN_PASSWORD (biến môi trường) sẽ tạo tài khoản đầu tiên.
 */
export async function authenticate(
  username: string,
  password: string,
): Promise<{ user: { id: string; username: string } | null; dbError?: string }> {
  const u = username.trim().toLowerCase();
  if (!u || !password) return { user: null };

  const found = await db().from('admin_users').select('id, username, password_hash').eq('username', u).maybeSingle();
  if (found.error) return { user: null, dbError: found.error.message };
  if (found.data) {
    return { user: verifyPassword(password, found.data.password_hash) ? { id: found.data.id, username: found.data.username } : null };
  }

  const counted = await db().from('admin_users').select('id', { count: 'exact', head: true });
  if (counted.error) return { user: null, dbError: counted.error.message };
  const envUser = (process.env.ADMIN_USERNAME ?? '').trim().toLowerCase();
  const envPass = process.env.ADMIN_PASSWORD ?? '';
  if (!counted.count && envUser && envPass && u === envUser && safeEqual(password, envPass)) {
    const created = await db()
      .from('admin_users')
      .insert({ username: u, password_hash: hashPassword(password) })
      .select('id, username')
      .single();
    if (created.error) return { user: null, dbError: created.error.message };
    return { user: created.data };
  }
  return { user: null };
}

/* ---------------- Phiên đăng nhập ---------------- */
export async function createSession(userId: string) {
  const { ip, ua } = await clientInfo();
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION.maxHours * 3_600_000);

  await db().from('admin_sessions').insert({
    user_id: userId, token_hash: sha256(token), expires_at: expires.toISOString(), ip, user_agent: ua,
  });
  await db().from('admin_users').update({ last_login_at: new Date().toISOString() }).eq('id', userId);

  // Giới hạn số thiết bị cho mỗi tài khoản: giữ N phiên mới nhất
  const { data: old } = await db()
    .from('admin_sessions')
    .select('id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(SESSION.maxDevices, SESSION.maxDevices + 100);
  if (old?.length) await db().from('admin_sessions').delete().in('id', old.map((s) => s.id));

  // Dọn dẹp
  await db().from('admin_sessions').delete().lt('expires_at', new Date().toISOString());
  await db().from('admin_login_attempts').delete().lt('created_at', new Date(Date.now() - 86_400_000).toISOString());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION.maxHours * 3600,
  });
}

export type AdminSession = { id: string; userId: string; username: string; expiresAt: string; idleMinutes: number };

export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const { data: s } = await db()
    .from('admin_sessions')
    .select('id, user_id, expires_at, last_seen_at')
    .eq('token_hash', sha256(token))
    .maybeSingle();
  if (!s) return null;

  const now = Date.now();
  const expired = new Date(s.expires_at).getTime() <= now;
  const idle = now - new Date(s.last_seen_at).getTime() > SESSION.idleMinutes * 60_000;
  if (expired || idle) {
    await db().from('admin_sessions').delete().eq('id', s.id);
    return null;
  }
  if (now - new Date(s.last_seen_at).getTime() > 60_000) {
    await db().from('admin_sessions').update({ last_seen_at: new Date(now).toISOString() }).eq('id', s.id);
  }
  const { data: user } = await db().from('admin_users').select('username').eq('id', s.user_id).maybeSingle();
  if (!user) return null;
  return {
    id: s.id, userId: s.user_id, username: user?.username ?? '?',
    expiresAt: s.expires_at, idleMinutes: SESSION.idleMinutes,
  };
}

export async function requireAdmin(next?: string): Promise<AdminSession> {
  const s = await getSession();
  if (!s) {
    const hadCookie = !!(await cookies()).get(COOKIE)?.value;
    const q = new URLSearchParams();
    if (hadCookie) q.set('expired', '1');
    if (next) q.set('next', next);
    redirect(`/admin/login${q.size ? `?${q}` : ''}`);
  }
  return s;
}

/** Đăng xuất thiết bị này, hoặc mọi thiết bị của tài khoản hiện tại */
export async function destroySession(all = false) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) {
    if (all) {
      const s = await getSession();
      if (s) await db().from('admin_sessions').delete().eq('user_id', s.userId);
    } else {
      await db().from('admin_sessions').delete().eq('token_hash', sha256(token));
    }
  }
  jar.delete(COOKIE);
}