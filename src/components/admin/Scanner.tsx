'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type QrScannerType from 'qr-scanner';
import { scanCheckin } from '@/app/admin/_actions/checkin';
import { input } from './ui';

type Result = Awaited<ReturnType<typeof scanCheckin>>;

function beep(ok: boolean) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = ok ? 880 : 220;
    g.gain.value = 0.15;
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + (ok ? 0.15 : 0.35));
  } catch { /* không có âm thanh cũng không sao */ }
  navigator.vibrate?.(ok ? 80 : [60, 60, 60]);
}

export default function Scanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScannerType | null>(null);
  const busyRef = useRef(false);
  const lastRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState('');

  const handle = async (code: string) => {
    const now = Date.now();
    if (busyRef.current) return;
    if (code === lastRef.current.code && now - lastRef.current.at < 4000) return; // tránh quét trùng
    lastRef.current = { code, at: now };
    busyRef.current = true;
    setBusy(true);
    scannerRef.current?.pause();
    try {
      const res = await scanCheckin(code);
      setResult(res);
      beep(res.status === 'ok' || res.status === 'walkin');
    } catch {
      setResult({ status: 'invalid' });
      beep(false);
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    setError(null);
    try {
      const QrScanner = (await import('qr-scanner')).default;
      if (!videoRef.current) return;
      if (!scannerRef.current) {
        scannerRef.current = new QrScanner(videoRef.current, (r) => handle(r.data), {
          preferredCamera: 'environment',
          highlightScanRegion: true,
          highlightCodeOutline: true,
          maxScansPerSecond: 8,
        });
      }
      await scannerRef.current.start();
      setRunning(true);
    } catch (e) {
      setError('Không mở được camera. Hãy cho phép trình duyệt dùng camera (trên iPhone: Cài đặt › Safari › Camera), và web phải chạy bằng https.');
      console.error(e);
    }
  };

  const next = () => {
    setResult(null);
    busyRef.current = false;
    if (running) scannerRef.current?.start();
  };

  useEffect(() => () => { scannerRef.current?.destroy(); scannerRef.current = null; }, []);

  // Tự quét tiếp sau 4 giây khi check-in thành công
  useEffect(() => {
    if (result && (result.status === 'ok')) {
      const t = setTimeout(next, 4000);
      return () => clearTimeout(t);
    }
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const tone = !result ? '' : result.status === 'ok' ? 'bg-green-700' : result.status === 'invalid' ? 'bg-red-700' : 'bg-amber-600';
  const title = result && {
    ok: 'Check-in thành công',
    walkin: 'Đã check-in · khách chưa xác nhận RSVP',
    already: 'Khách này đã check-in rồi',
    invalid: 'Mã QR không hợp lệ',
  }[result.status];

  return (
    <div className="mx-auto max-w-md">
      <div className="relative aspect-square w-full overflow-hidden bg-black">
        <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />
        {!running && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div>
              <p className="text-white/80 text-sm">Đưa mã QR trên điện thoại của khách vào khung hình</p>
              <button onClick={start} className="mt-4 bg-white px-6 py-3 font-semibold text-navy">📷 Bật camera</button>
            </div>
          </div>
        )}

        {result && (
          <div className={`absolute inset-0 grid place-items-center p-6 text-center text-white ${tone}`}>
            <div>
              <p className="text-5xl">{result.status === 'ok' ? '✅' : result.status === 'invalid' ? '⛔' : '⚠️'}</p>
              <p className="mt-3 font-semibold">{title}</p>
              {result.status !== 'invalid' && (
                <>
                  <p className="mt-2 font-almendra text-4xl font-bold leading-tight">{result.guest.display_name}</p>
                  <p className="mt-1 text-sm text-white/85">
                    {result.guest.has_partner ? `🤝 Partner: ${result.guest.partner_name}` : '🎲 Cần ghép cặp'}
                  </p>
                </>
              )}
              <button onClick={next} className="mt-6 bg-white px-6 py-3 font-semibold text-neutral-900">Quét tiếp</button>
            </div>
          </div>
        )}
        {busy && <div className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-sm text-white">Đang kiểm tra…</div>}
      </div>

      {error && <p className="mt-3 border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) { handle(manual.trim()); setManual(''); } }}>
        <input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Hoặc dán mã / link check-in" className={input} />
        <button className="shrink-0 bg-navy px-4 text-sm font-semibold text-white">Check-in</button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-neutral-500">
        Mẹo: có thể mở thẳng <b>Camera</b> của iPhone để quét — link trong QR sẽ mở trang check-in (cần đăng nhập admin trên Safari).
        Khách quên điện thoại? Tìm tên ở <Link href="/admin/checkin" className="underline">danh sách check-in</Link>.
      </p>
    </div>
  );
}
