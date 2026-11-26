'use client';

import { useMemo, useState, useTransition } from 'react';
import { createGuests, deleteGuest, updateGuest } from '@/app/admin/_actions/guests';
import { EVENT, fold, type Guest, type Rsvp } from '@/lib/event';
import { Stat, btn, btnPrimary, copyText, hhmm, input, useToast } from './ui';

type Filter = 'all' | 'yes' | 'match' | 'partner' | 'no' | 'pending';
type Sort = 'newest' | 'name-asc' | 'name-desc' | 'replied';

const FILTERS: { key: Filter; label: string; test: (g: Guest) => boolean }[] = [
  { key: 'all', label: 'Tất cả', test: () => true },
  { key: 'yes', label: '✅ Tham gia', test: (g) => g.rsvp === 'yes' },
  { key: 'partner', label: '🤝 Có partner', test: (g) => g.rsvp === 'yes' && !!g.has_partner },
  { key: 'match', label: '🎲 Cần ghép cặp', test: (g) => g.rsvp === 'yes' && !g.has_partner },
  { key: 'no', label: '❌ Không tham gia', test: (g) => g.rsvp === 'no' },
  { key: 'pending', label: '⏳ Chưa trả lời', test: (g) => g.rsvp === 'pending' },
];

const message = (g: Guest, url: string) =>
  `hey ${g.display_name}! You're invited to ${EVENT.title} 🎾\nPlease RSVP here: ${url}`;

/* ---------------- Thêm khách ---------------- */
function AddGuests({ onToast }: { onToast: (m: string) => void }) {
  const [names, setNames] = useState('');
  const [note, setNote] = useState('');
  const [pending, start] = useTransition();
  const list = names.split('\n').map((n) => n.trim()).filter(Boolean);

  return (
    <form
      className="border-2 border-navy bg-white p-4 sm:p-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createGuests({ names: list, note });
          if (res.ok) { setNames(''); setNote(''); onToast(`Đã thêm ${res.count} khách ✓`); }
          else onToast(res.error ?? 'Có lỗi');
        });
      }}
    >
      <h2 className="font-bold text-navy">Thêm khách mời</h2>
      <div className="mt-3 grid gap-3 md:grid-cols-[1.5fr_1fr]">
        <label className="block">
          <span className="text-xs text-neutral-500">Tên hiện sau chữ “hey …” — mỗi dòng 1 người để thêm nhiều</span>
          <textarea rows={4} value={names} onChange={(e) => setNames(e.target.value)} required
            placeholder={'daniel nguyen\nthảo vy\nminh khoa'} className={`${input} resize-y`} />
        </label>
        <div className="flex flex-col gap-3">
          <label className="block">
            <span className="text-xs text-neutral-500">Ghi chú (khách không thấy)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="vd: bạn đại học" className={input} />
          </label>
          <button disabled={pending || !list.length} className={`${btnPrimary} mt-auto`}>
            {pending ? 'Đang thêm…' : `Thêm ${list.length || ''} khách`}
          </button>
        </div>
      </div>
    </form>
  );
}

/* ---------------- Một khách ---------------- */
function Row({ g, siteUrl, onToast }: { g: Guest; siteUrl: string; onToast: (m: string) => void }) {
  const url = `${siteUrl}/i/${g.slug}`;
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    display_name: g.display_name, note: g.note ?? '', rsvp: g.rsvp,
    has_partner: g.has_partner, partner_name: g.partner_name ?? '',
  });
  const [pending, start] = useTransition();

  const rsvp = {
    pending: ['Chưa trả lời', 'bg-neutral-100 text-neutral-600'],
    yes: ['Tham gia', 'bg-green-100 text-green-800'],
    no: ['Không tham gia', 'bg-red-100 text-red-700'],
  }[g.rsvp];

  return (
    <li className="border border-neutral-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold">{g.display_name}</p>
          <p className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
            <span className={`px-1.5 py-0.5 ${g.opened_at ? 'bg-blue-100 text-blue-800' : 'bg-neutral-100 text-neutral-500'}`}>
              {g.opened_at ? `👀 Đã mở ${g.open_count} lần` : 'Chưa mở'}
            </span>
            <span className={`px-1.5 py-0.5 ${rsvp[1]}`}>{rsvp[0]}</span>
            {g.rsvp === 'yes' && (g.has_partner
              ? <span className="px-1.5 py-0.5 bg-amber-50 text-amber-800">🤝 với {g.partner_name}</span>
              : <span className="px-1.5 py-0.5 bg-purple-50 text-purple-800">🎲 Cần ghép cặp</span>)}
            {g.checked_in_at && <span className="px-1.5 py-0.5 bg-green-700 text-white">✓ Check-in {hhmm(g.checked_in_at)}</span>}
          </p>
          {g.note && <p className="mt-1 text-xs italic text-neutral-500">{g.note}</p>}
          <p className="mt-1.5 font-mono text-[11px] text-neutral-400 break-all">{url}</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button className={`${btn} !bg-navy !text-white !border-navy`} onClick={() => copyText(url).then(() => onToast('Đã copy link ✓'))}>Copy link</button>
          <button className={btn} onClick={() => copyText(message(g, url)).then(() => onToast('Đã copy lời mời ✓'))}>Copy lời mời</button>
          <a className={btn} href={`/i/${g.slug}?preview=1`} target="_blank" rel="noreferrer">Xem</a>
          <button className={btn} onClick={() => setEditing((v) => !v)}>{editing ? 'Đóng' : 'Sửa'}</button>
          <button className={`${btn} text-red-600`} disabled={pending}
            onClick={() => {
              if (!confirm(`Xoá "${g.display_name}"? Link thiệp và QR của khách sẽ không dùng được nữa.`)) return;
              start(async () => { const r = await deleteGuest(g.id); onToast(r.ok ? 'Đã xoá' : r.error ?? 'Lỗi'); });
            }}>Xoá</button>
        </div>
      </div>

      {editing && (
        <div className="mt-4 grid gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs text-neutral-500">Tên hiển thị</span>
            <input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} className={input} />
          </label>
          <label className="block">
            <span className="text-xs text-neutral-500">Ghi chú</span>
            <input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={input} />
          </label>
          <label className="block">
            <span className="text-xs text-neutral-500">RSVP</span>
            <select value={form.rsvp} onChange={(e) => setForm({ ...form, rsvp: e.target.value as Rsvp })} className={input}>
              <option value="pending">Chưa trả lời</option><option value="yes">Tham gia</option><option value="no">Không tham gia</option>
            </select>
          </label>
          {form.rsvp === 'yes' && (
            <div className="grid grid-cols-[auto_1fr] items-end gap-2">
              <label className="block">
                <span className="text-xs text-neutral-500">Partner</span>
                <select value={form.has_partner ? 'yes' : 'no'} onChange={(e) => setForm({ ...form, has_partner: e.target.value === 'yes' })} className={input}>
                  <option value="no">Cần ghép</option><option value="yes">Đã có</option>
                </select>
              </label>
              {form.has_partner && (
                <input value={form.partner_name} placeholder="Tên partner" onChange={(e) => setForm({ ...form, partner_name: e.target.value })} className={input} />
              )}
            </div>
          )}
          <div className="sm:col-span-2 flex justify-end">
            <button className={btnPrimary} disabled={pending}
              onClick={() => start(async () => {
                const r = await updateGuest(g.id, form);
                if (r.ok) { setEditing(false); onToast('Đã lưu ✓'); } else onToast(r.error ?? 'Lỗi');
              })}>
              {pending ? 'Đang lưu…' : 'Lưu thay đổi'}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

/* ---------------- Trang chính ---------------- */
export default function GuestManager({ guests, siteUrl }: { guests: Guest[]; siteUrl: string }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('newest');
  const toast = useToast();

  const searched = useMemo(() => {
    const k = fold(q);
    return k ? guests.filter((g) => fold(g.display_name).includes(k) || fold(g.note ?? '').includes(k) || fold(g.partner_name ?? '').includes(k)) : guests;
  }, [guests, q]);

  const list = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter)!;
    const vi = (a: string, b: string) => a.localeCompare(b, 'vi', { sensitivity: 'base' });
    const t = (s: string | null) => (s ? new Date(s).getTime() : 0);
    return searched.filter(f.test).sort((a, b) =>
      sort === 'name-asc' ? vi(a.display_name, b.display_name)
        : sort === 'name-desc' ? vi(b.display_name, a.display_name)
          : sort === 'replied' ? t(b.rsvp_at) - t(a.rsvp_at)
            : t(b.created_at) - t(a.created_at));
  }, [searched, filter, sort]);

  const yes = guests.filter((g) => g.rsvp === 'yes');
  return (
    <div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Tổng khách mời" value={guests.length} sub={`${guests.filter((g) => g.opened_at).length} đã mở thiệp`} />
        <Stat label="✅ Tham gia" value={yes.length} sub={`${yes.filter((g) => g.has_partner).length} có partner · ${yes.filter((g) => !g.has_partner).length} cần ghép`} />
        <Stat label="❌ Không tham gia" value={guests.filter((g) => g.rsvp === 'no').length} />
        <Stat label="⏳ Chưa trả lời" value={guests.filter((g) => g.rsvp === 'pending').length} />
      </section>

      <div className="mt-5"><AddGuests onToast={toast.show} /></div>

      <section className="mt-7">
        <div className="flex flex-wrap items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔎 Tìm tên / ghi chú / partner" className={`${input} sm:!w-72`} />
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={`${input} !w-auto`}>
            <option value="newest">Mới thêm gần đây</option>
            <option value="replied">Trả lời gần đây</option>
            <option value="name-asc">Tên A → Z</option>
            <option value="name-desc">Tên Z → A</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const active = filter === f.key;
            return (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`border px-2.5 py-1.5 text-xs font-medium ${active ? 'border-navy bg-navy text-white' : 'border-neutral-300 bg-white hover:border-navy'}`}>
                {f.label} <span className={active ? 'text-white/70' : 'text-neutral-400'}>{searched.filter(f.test).length}</span>
              </button>
            );
          })}
        </div>
        <ul className="mt-3 space-y-2">
          {list.map((g) => (
            <Row key={`${g.id}-${g.display_name}-${g.rsvp}-${g.has_partner}-${g.partner_name}-${g.note}-${g.checked_in_at}`} g={g} siteUrl={siteUrl} onToast={toast.show} />
          ))}
          {!list.length && <li className="py-10 text-center text-sm text-neutral-500">Không có khách nào.</li>}
        </ul>
      </section>
      {toast.node}
    </div>
  );
}
