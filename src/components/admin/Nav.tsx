'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { logout, logoutAll } from '@/app/admin/_actions/auth';
import type { AdminSession } from '@/lib/auth';

const TABS = [
  { href: '/admin', label: '✉️ Khách mời' },
  { href: '/admin/checkin', label: '✅ Check-in' },
  { href: '/admin/scan', label: '📷 Quét QR' },
  { href: '/admin/tournament', label: '🏆 Giải đấu' },
  { href: '/admin/accounts', label: '👤 Tài khoản' },
];

export default function Nav({ session }: { session: AdminSession }) {
  const path = usePathname();
  const router = useRouter();
  const [refreshing, start] = useTransition();
  const expires = new Date(session.expiresAt).toLocaleString('vi-VN', {
    hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
  });

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-neutral-200">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-3 pt-3">
          <p className="font-almendra text-lg font-bold text-navy leading-tight">MH&apos; Pickleball Open · Admin</p>
          <div className="flex items-center gap-2">
            <button onClick={() => start(() => router.refresh())} disabled={refreshing}
              className="border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:border-navy" title="Tải dữ liệu mới nhất">
              <span className={`inline-block ${refreshing ? 'animate-spin' : ''}`}>↻</span> Làm mới
            </button>
            <form action={logout}><button className="border border-neutral-300 px-2.5 py-1.5 text-xs font-medium hover:border-navy">Đăng xuất</button></form>
          </div>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 text-[11px] text-neutral-500">
          <span>👤 <b className="text-neutral-700">{session.username}</b> · phiên hết hạn {expires}</span>
          <form action={logoutAll} onSubmit={(e) => { if (!confirm('Đăng xuất tài khoản này khỏi TẤT CẢ thiết bị?')) e.preventDefault(); }}>
            <button className="underline underline-offset-2 hover:text-red-600">Đăng xuất mọi thiết bị</button>
          </form>
        </div>
        <nav className="-mx-4 mt-2 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {TABS.map((t) => {
            const active = t.href === '/admin' ? path === '/admin' : path.startsWith(t.href);
            return (
              <Link key={t.href} href={t.href}
                className={`shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium ${active ? 'border-navy text-navy' : 'border-transparent text-neutral-500 hover:text-navy'}`}>
                {t.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
