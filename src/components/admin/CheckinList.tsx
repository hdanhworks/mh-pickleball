'use client';

import Link from 'next/link';
import { useMemo, useState, useTransition } from 'react';
import { toggleCheckin } from '@/app/admin/_actions/checkin';
import { fold, type Guest } from '@/lib/event';
import { Stat, btn, hhmm, input, useToast } from './ui';

type Filter = 'in' | 'out' | 'walkin' | 'all';

function Row({ g, onToast }: { g: Guest; onToast: (m: string) => void }) {
  const [at, setAt] = useState(g.checked_in_at);
  const [pending, start] = useTransition();

  const toggle = () => {
    const next = !at;
    if (!next && !confirm(`Huỷ check-in của "${g.display_name}"?`)) return;
    start(async () => {
      const prev = at;
      setAt(next ? new Date().toISOString() : null);
      const r = await toggleCheckin(g.id, next);
      if (!r.ok) { setAt(prev); onToast(r.error ?? 'Lỗi'); }
      else onToast(next ? `${g.display_name} đã check-in ✓` : 'Đã huỷ check-in');
    });
  };

  return (
    <li className="flex items-center justify-between gap-3 border border-neutral-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="font-semibold truncate">{g.display_name}</p>
        <p className="mt-0.5 text-xs text-neutral-500">
          {g.rsvp !== 'yes' ? <span className="text-amber-700">Chưa xác nhận RSVP</span>
            : g.has_partner ? <>🤝 {g.partner_name}</> : <>🎲 Cần ghép cặp</>}
          {at && g.checked_in_by && <> · bởi {g.checked_in_by}</>}
        </p>
      </div>
      <button onClick={toggle} disabled={pending}
        className={`shrink-0 border px-3 py-2 text-xs font-semibold ${at ? 'border-green-700 bg-green-700 text-white' : 'border-dashed border-neutral-400 bg-white hover:border-navy'}`}>
        {at ? `✓ Đã tới · ${hhmm(at)}` : 'Check-in'}
      </button>
    </li>
  );
}

export default function CheckinList({ guests }: { guests: Guest[] }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('out');
  const toast = useToast();

  const attending = guests.filter((g) => g.rsvp === 'yes');
  const arrived = guests.filter((g) => g.checked_in_at);
  const walkins = arrived.filter((g) => g.rsvp !== 'yes');

  const FILTERS: { key: Filter; label: string; test: (g: Guest) => boolean }[] = [
    { key: 'out', label: '⏳ Chưa tới', test: (g) => g.rsvp === 'yes' && !g.checked_in_at },
    { key: 'in', label: '✅ Đã tới', test: (g) => !!g.checked_in_at },
    { key: 'walkin', label: '🚶 Tới không báo trước', test: (g) => !!g.checked_in_at && g.rsvp !== 'yes' },
    { key: 'all', label: 'Tất cả khách mời', test: () => true },
  ];

  const searched = useMemo(() => {
    const k = fold(q);
    return k ? guests.filter((g) => fold(g.display_name).includes(k) || fold(g.partner_name ?? '').includes(k)) : guests;
  }, [guests, q]);
  const f = FILTERS.find((x) => x.key === filter)!;
  const list = searched.filter(f.test).sort((a, b) =>
    filter === 'in'
      ? new Date(b.checked_in_at!).getTime() - new Date(a.checked_in_at!).getTime()
      : a.display_name.localeCompare(b.display_name, 'vi'));

  return (
    <div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="✅ Đã tới" value={`${arrived.length - walkins.length} / ${attending.length}`} sub="trên số xác nhận tham gia" />
        <Stat label="⏳ Chưa tới" value={attending.filter((g) => !g.checked_in_at).length} />
        <Stat label="🚶 Không báo trước" value={walkins.length} sub="đã check-in, chưa RSVP" />
        <Stat label="👥 Có mặt" value={arrived.length} sub="tổng số người đã check-in" />
      </section>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔎 Tìm tên để check-in thủ công" className={`${input} sm:!w-80`} />
        <Link href="/admin/scan" className={`${btn} !px-3 !py-2 !bg-navy !text-white !border-navy`}>📷 Quét QR</Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map((x) => (
          <button key={x.key} onClick={() => setFilter(x.key)}
            className={`border px-2.5 py-1.5 text-xs font-medium ${filter === x.key ? 'border-navy bg-navy text-white' : 'border-neutral-300 bg-white hover:border-navy'}`}>
            {x.label} <span className={filter === x.key ? 'text-white/70' : 'text-neutral-400'}>{searched.filter(x.test).length}</span>
          </button>
        ))}
      </div>

      <ul className="mt-3 space-y-1.5">
        {list.map((g) => <Row key={`${g.id}-${g.checked_in_at}`} g={g} onToast={toast.show} />)}
        {!list.length && <li className="py-10 text-center text-sm text-neutral-500">Không có ai.</li>}
      </ul>
      {toast.node}
    </div>
  );
}
