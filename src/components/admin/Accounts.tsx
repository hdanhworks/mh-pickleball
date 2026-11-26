'use client';

import { useState, useTransition } from 'react';
import { changePassword, createUser, deleteUser, revokeSessions } from '@/app/admin/_actions/accounts';
import { btn, btnPrimary, input, useToast } from './ui';

type User = { id: string; username: string; created_at: string; last_login_at: string | null; sessions: number };
type Limits = { maxHours: number; idleMinutes: number; maxDevices: number; maxAttempts: number; lockMinutes: number };

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Asia/Ho_Chi_Minh' }) : '—';

export default function Accounts({ me, users, limits }: { me: string; users: User[]; limits: Limits }) {
  const [busy, start] = useTransition();
  const [nu, setNu] = useState({ username: '', password: '' });
  const [pw, setPw] = useState({ current: '', next: '' });
  const toast = useToast();

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <section className="border-2 border-navy bg-white p-4 sm:p-5">
        <h2 className="font-bold text-navy">Tài khoản admin</h2>
        <ul className="mt-3 divide-y border border-neutral-200">
          {users.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <div>
                <p className="font-semibold">{u.username} {u.id === me && <span className="ml-1 text-[11px] font-normal text-green-700">(bạn)</span>}</p>
                <p className="text-[11px] text-neutral-500">Đăng nhập gần nhất: {fmt(u.last_login_at)} · {u.sessions} thiết bị đang đăng nhập</p>
              </div>
              <div className="flex gap-1.5">
                {u.sessions > 0 && (
                  <button className={btn} disabled={busy}
                    onClick={() => start(async () => { await revokeSessions(u.id); toast.show('Đã đăng xuất các thiết bị'); })}>
                    Đăng xuất thiết bị
                  </button>
                )}
                {u.id !== me && (
                  <button className={`${btn} text-red-600`} disabled={busy}
                    onClick={() => confirm(`Xoá tài khoản ${u.username}?`) && start(async () => {
                      const r = await deleteUser(u.id); toast.show(r.ok ? 'Đã xoá' : r.error ?? 'Lỗi');
                    })}>Xoá</button>
                )}
              </div>
            </li>
          ))}
        </ul>

        <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await createUser(nu.username, nu.password);
              if (r.ok) { setNu({ username: '', password: '' }); toast.show('Đã tạo tài khoản ✓'); } else toast.show(r.error ?? 'Lỗi');
            });
          }}>
          <input value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} placeholder="Tên đăng nhập mới" autoCapitalize="none" className={input} />
          <input value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} placeholder="Mật khẩu (≥ 8 ký tự)" type="password" autoComplete="new-password" className={input} />
          <button className={btnPrimary} disabled={busy}>Thêm</button>
        </form>
        <p className="mt-2 text-[11px] text-neutral-500">Tạo tài khoản riêng cho người phụ check-in hôm sự kiện, xong việc thì xoá.</p>
      </section>

      <div className="grid gap-6 content-start">
        <form className="border-2 border-navy bg-white p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await changePassword(pw.current, pw.next);
              if (r.ok) { setPw({ current: '', next: '' }); toast.show('Đã đổi mật khẩu · các thiết bị khác đã bị đăng xuất'); } else toast.show(r.error ?? 'Lỗi');
            });
          }}>
          <h2 className="font-bold text-navy">Đổi mật khẩu của bạn</h2>
          <input value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} type="password" placeholder="Mật khẩu hiện tại" autoComplete="current-password" className={`${input} mt-3`} />
          <input value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} type="password" placeholder="Mật khẩu mới (≥ 8 ký tự)" autoComplete="new-password" className={`${input} mt-2`} />
          <button className={`${btnPrimary} mt-3 w-full`} disabled={busy}>Đổi mật khẩu</button>
        </form>

        <section className="border border-neutral-200 bg-white p-4 text-sm">
          <h2 className="font-bold text-navy">Giới hạn phiên đăng nhập</h2>
          <ul className="mt-2 space-y-1 text-neutral-600">
            <li>• Phiên tối đa <b>{limits.maxHours} giờ</b> kể từ lúc đăng nhập</li>
            <li>• Tự đăng xuất sau <b>{limits.idleMinutes} phút</b> không thao tác</li>
            <li>• Tối đa <b>{limits.maxDevices} thiết bị</b> / tài khoản (máy mới đẩy máy cũ nhất ra)</li>
            <li>• Sai mật khẩu <b>{limits.maxAttempts} lần</b> liên tiếp → khoá <b>{limits.lockMinutes} phút</b></li>
          </ul>
          <p className="mt-2 text-[11px] text-neutral-400">Đổi bằng biến môi trường SESSION_* / LOGIN_* trên Vercel.</p>
        </section>
      </div>
      {toast.node}
    </div>
  );
}
