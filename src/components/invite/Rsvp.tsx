'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState, useTransition } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { submitRsvp } from '@/app/i/[slug]/actions';
import { EVENT, type Rsvp as RsvpValue } from '@/lib/event';

export type PublicGuest = {
  slug: string;
  display_name: string;
  rsvp: RsvpValue;
  has_partner: boolean | null;
  partner_name: string | null;
  checked_in_at: string | null;
};

type Step = 'ask' | 'partner' | 'done';

/* ---------- Vé check-in: QR + tên khách, vẽ thành ảnh để lưu vào máy ---------- */
function Ticket({ url, name }: { url: string; name: string }) {
  const qrRef = useRef<HTMLCanvasElement>(null);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await document.fonts?.ready;
      const qr = qrRef.current;
      if (!qr || cancelled) return;
      const W = 720, H = 920;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#fbf8f3'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#24324f'; ctx.lineWidth = 6; ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.fillStyle = '#24324f'; ctx.textAlign = 'center';
      ctx.font = '700 44px Almendra, Alegreya, Georgia, serif';
      ctx.fillText("MH' PICKLEBALL OPEN 2027", W / 2, 96);
      ctx.font = '30px Almendra, Alegreya, Georgia, serif';
      ctx.fillStyle = '#444';
      ctx.fillText('Check-in pass', W / 2, 140);
      ctx.fillStyle = '#fff'; ctx.fillRect(110, 175, 500, 500);
      ctx.drawImage(qr, 130, 195, 460, 460);
      ctx.fillStyle = '#141414';
      ctx.font = '700 46px Almendra, Alegreya, Georgia, serif';
      ctx.fillText(name, W / 2, 750, W - 80);
      ctx.font = '30px Almendra, Alegreya, Georgia, serif';
      ctx.fillStyle = '#444';
      ctx.fillText(`${EVENT.date} · ${EVENT.time.from} – ${EVENT.time.to}`, W / 2, 805, W - 80);
      ctx.fillText(EVENT.location.name, W / 2, 848, W - 80);
      if (!cancelled) setSrc(c.toDataURL('image/png'));
    })();
    return () => { cancelled = true; };
  }, [url, name]);

  return (
    <>
      <QRCodeCanvas ref={qrRef} value={url} size={460} level="M" marginSize={0} style={{ display: 'none' }} />
      {src ? (
        <>
          <img src={src} alt="Check-in QR" className="inv-ticket" />
          <p className="note">Show this QR code at check-in. Press and hold the image to save it to Photos.</p>
          <a className="inv-textlink" href={src} download="mh-pickleball-checkin.png" style={{ display: 'inline-block' }}>
            Download QR
          </a>
        </>
      ) : (
        <div className="inv-ticket" style={{ aspectRatio: '720 / 920' }} />
      )}
    </>
  );
}

export default function Rsvp({ guest, initialCheckinUrl }: { guest: PublicGuest; initialCheckinUrl: string | null }) {
  const [saved, setSaved] = useState({
    rsvp: guest.rsvp, has_partner: guest.has_partner, partner_name: guest.partner_name ?? '',
  });
  const [checkinUrl, setCheckinUrl] = useState(initialCheckinUrl);
  const [step, setStep] = useState<Step>(guest.rsvp === 'pending' ? 'ask' : 'done');
  const [hasPartner, setHasPartner] = useState<boolean | null>(guest.has_partner);
  const [partnerName, setPartnerName] = useState(guest.partner_name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const boxRef = useRef<HTMLElement>(null);
  const locked = !!guest.checked_in_at;

  const scrollToBox = () => setTimeout(() => boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);

  const save = (attending: boolean) =>
    start(async () => {
      setError(null);
      if (attending && hasPartner && !partnerName.trim()) {
        setError("Please enter your partner's name.");
        return;
      }
      const res = await submitRsvp(guest.slug, {
        attending,
        hasPartner: attending ? !!hasPartner : null,
        partnerName: attending && hasPartner ? partnerName : '',
      });
      if (!res.ok) {
        setError(res.error ?? 'Something went wrong, please try again.');
        return;
      }
      setSaved({ rsvp: res.rsvp!, has_partner: res.has_partner ?? null, partner_name: res.partner_name ?? '' });
      setCheckinUrl(res.checkinUrl ?? null);
      setStep('done');
      scrollToBox();
    });

  const edit = () => {
    setHasPartner(saved.has_partner);
    setPartnerName(saved.partner_name);
    setError(null);
    setStep('ask');
    scrollToBox();
  };

  return (
    <section className="inv-rsvp" id="rsvp" ref={boxRef}>
      <h2 className={step === 'ask' && saved.rsvp === 'pending' ? 'inv-pulse' : ''}>RSVP</h2>

      {/* ---------- Bước 1: có tham gia không ---------- */}
      {step === 'ask' && (
        <>
          <p className="q">Will you be joining us?</p>
          <div className="inv-btns">
            <button className="inv-btn primary" disabled={busy} onClick={() => { setError(null); setStep('partner'); }}>
              Count me in!
            </button>
            <button className="inv-btn" disabled={busy} onClick={() => save(false)}>
              {busy ? 'Saving…' : "Sorry, I can't make it"}
            </button>
          </div>
          {saved.rsvp !== 'pending' && (
            <button className="inv-textlink" onClick={() => setStep('done')}>Cancel</button>
          )}
        </>
      )}

      {/* ---------- Bước 2: đã có partner chưa ---------- */}
      {step === 'partner' && (
        <>
          <p className="q">Yay! Do you already have a partner?</p>
          <div className="inv-btns" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <button className={`inv-btn ${hasPartner === true ? 'primary' : ''}`} onClick={() => setHasPartner(true)}>
              Yes, I do
            </button>
            <button className={`inv-btn ${hasPartner === false ? 'primary' : ''}`} onClick={() => setHasPartner(false)}>
              Not yet
            </button>
          </div>

          {hasPartner === true && (
            <input
              className="inv-input" autoFocus maxLength={60}
              placeholder="Your partner's name"
              value={partnerName} onChange={(e) => setPartnerName(e.target.value)}
            />
          )}
          {hasPartner === false && (
            <p className="note">No worries! We&apos;ll pair you up with someone on the day 🎾</p>
          )}

          {hasPartner !== null && (
            <div className="inv-btns">
              <button className="inv-btn primary" disabled={busy} onClick={() => save(true)}>
                {busy ? 'Saving…' : 'Confirm'}
              </button>
            </div>
          )}
          <button className="inv-textlink" onClick={() => setStep('ask')}>Back</button>
        </>
      )}

      {/* ---------- Đã trả lời ---------- */}
      {step === 'done' && saved.rsvp === 'yes' && (
        <>
          <p className="inv-done-title">See you on the court!</p>
          <p className="note">
            {saved.has_partner
              ? <>You&apos;re playing with <b>{saved.partner_name}</b>.</>
              : <>We&apos;ll find you a partner on the day.</>}
          </p>
          {checkinUrl && <Ticket url={checkinUrl} name={guest.display_name} />}
          {locked ? (
            <p className="note">✓ You&apos;ve checked in. Have fun!</p>
          ) : (
            <div><button className="inv-textlink" onClick={edit}>Edit my response</button></div>
          )}
        </>
      )}

      {step === 'done' && saved.rsvp === 'no' && (
        <>
          <p className="inv-done-title">We&apos;ll miss you!</p>
          <p className="note">
            We hope you can still make time to join us. If your plans change, you can update your answer anytime.
          </p>
          <div><button className="inv-textlink" onClick={edit}>Edit my response</button></div>
        </>
      )}

      {error && <p className="inv-error">{error}</p>}
    </section>
  );
}
