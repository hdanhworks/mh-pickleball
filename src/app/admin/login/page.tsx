/* eslint-disable @next/next/no-img-element */
import { redirect } from 'next/navigation';
import { SESSION, getSession } from '@/lib/auth';
import { login } from '../_actions/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Đăng nhập · Admin' };

type Search = { db?: string; error?: string; left?: string; locked?: string; expired?: string; all?: string; next?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  if (await getSession()) redirect(sp.next?.startsWith('/admin') ? sp.next : '/admin');
  const locked = Number(sp.locked) > 0 ? Number(sp.locked) : 0;

  let notice: { tone: 'error' | 'info'; text: string } | null = null;
  if (sp.db) notice = { tone: 'error', text: `Không kết nối được database: ${sp.db}. Kiểm tra SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY và đã chạy schema.sql chưa.` };
  else if (locked) notice = { tone: 'error', text: `Sai quá ${SESSION.maxAttempts} lần. Thử lại sau khoảng ${locked} phút.` };
  else if (sp.error) notice = { tone: 'error', text: `Sai tên đăng nhập hoặc mật khẩu. Còn ${sp.left ?? '?'} lần thử.` };
  else if (sp.expired) notice = { tone: 'info', text: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.' };
  else if (sp.all) notice = { tone: 'info', text: 'Đã đăng xuất khỏi tất cả thiết bị.' };

  const input = 'mt-1.5 w-full border-2 border-navy bg-white px-3 py-2.5 text-base outline-none focus:bg-sky/10 disabled:opacity-40';
  return (
    <main className="min-h-dvh grid place-items-center bg-cream p-6">
      <form action={login} className="w-full max-w-sm bg-white border-2 border-navy p-7 shadow-[6px_6px_0_#24324f]">
        <img src="/logo.png" alt="" className="mx-auto w-40 h-auto" />
        <h1 className="mt-4 text-center text-xl font-bold text-navy">Admin · Pickleball Open</h1>

        {notice && (
          <p className={`mt-4 border px-3 py-2 text-sm ${notice.tone === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-neutral-200 bg-neutral-50 text-neutral-700'}`}>
            {notice.text}
          </p>
        )}

        <input type="hidden" name="next" value={sp.next ?? ''} />
        <label className="mt-5 block text-sm font-medium" htmlFor="username">Tên đăng nhập</label>
        <input id="username" name="username" required autoFocus autoCapitalize="none" autoComplete="username" disabled={!!locked} className={input} />
        <label className="mt-4 block text-sm font-medium" htmlFor="password">Mật khẩu</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" disabled={!!locked} className={input} />
        <button disabled={!!locked} className="mt-6 w-full bg-navy text-white py-3 font-semibold hover:opacity-90 disabled:opacity-40">
          Đăng nhập
        </button>
        <p className="mt-4 text-[11px] text-neutral-400 leading-relaxed">
          Phiên tối đa {SESSION.maxHours} giờ · tự đăng xuất sau {SESSION.idleMinutes} phút không thao tác · tối đa {SESSION.maxDevices} thiết bị/tài khoản.
        </p>
      </form>
    </main>
  );
}
