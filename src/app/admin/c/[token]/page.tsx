import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { checkInByToken } from '@/lib/checkin';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Check-in' };

/**
 * Trang mở khi admin quét QR bằng CAMERA iPhone (không cần mở trang Quét QR).
 * Khách tự mở link này sẽ bị chuyển sang trang đăng nhập admin.
 */
export default async function CheckinLinkPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const s = await requireAdmin(`/admin/c/${token}`);
  const res = await checkInByToken(token, s.username);

  const tone = res.status === 'ok' ? 'bg-green-700' : res.status === 'invalid' ? 'bg-red-700' : 'bg-amber-600';
  const title = { ok: 'Check-in thành công', walkin: 'Đã check-in (khách chưa xác nhận RSVP)', already: 'Khách đã check-in trước đó', invalid: 'Mã QR không hợp lệ' }[res.status];

  return (
    <main className={`min-h-dvh grid place-items-center p-6 text-white ${tone}`}>
      <div className="w-full max-w-sm text-center">
        <p className="text-6xl">{res.status === 'ok' ? '✅' : res.status === 'invalid' ? '⛔' : '⚠️'}</p>
        <p className="mt-4 text-lg font-semibold">{title}</p>
        {res.status !== 'invalid' && (
          <>
            <p className="mt-3 font-almendra text-4xl font-bold">{res.guest.display_name}</p>
            <p className="mt-2 text-white/85">
              {res.guest.has_partner ? `🤝 Partner: ${res.guest.partner_name}` : '🎲 Cần ghép cặp'}
            </p>
          </>
        )}
        <div className="mt-8 grid gap-2">
          <Link href="/admin/scan" className="bg-white text-neutral-900 py-3 font-semibold">📷 Quét khách tiếp theo</Link>
          <Link href="/admin/checkin" className="border border-white/60 py-3 font-semibold">Danh sách check-in</Link>
        </div>
      </div>
    </main>
  );
}
