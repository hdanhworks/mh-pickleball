'use client';

import { useCallback, useState } from 'react';

export const input = 'w-full border border-neutral-300 bg-white px-3 py-2 text-base sm:text-sm outline-none focus:border-navy';
export const btn = 'border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium hover:border-navy disabled:opacity-50';
export const btnPrimary = 'bg-navy text-white px-4 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-40';

export const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' });

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

export function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 2000);
  }, []);
  const node = msg ? (
    <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 bg-navy text-white px-4 py-2.5 text-sm shadow-lg max-w-[90vw]">{msg}</div>
  ) : null;
  return { show, node };
}

export function Stat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="border border-neutral-200 bg-white p-3.5">
      <p className="text-xs text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-navy">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-neutral-400">{sub}</p>}
    </div>
  );
}
