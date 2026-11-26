/* eslint-disable @next/next/no-img-element */
import { EVENT } from '@/lib/event';
import Rsvp, { type PublicGuest } from './Rsvp';
import './invite.css';

export default function Invitation({ guest, checkinUrl }: { guest: PublicGuest; checkinUrl: string | null }) {
  const { location, time } = EVENT;
  const [hostPart, ...rest] = EVENT.celebration.split(' ');

  return (
    <main className="inv-page">
      <article className="inv">
        <p className="inv-greet">
          hey <strong>{guest.display_name}</strong>,
          <br />
          you&apos;re invited to
        </p>

        <img src="/logo.png" alt={EVENT.title} className="inv-logo" />

        <p className="inv-celebrate">
          in celebration of <strong>{hostPart} {rest.join(' ')}</strong>
        </p>

        <p className="inv-intro">
          {EVENT.intro.map((line) => <span key={line}>{line}</span>)}
        </p>

        <div className="inv-details">
          <div className="inv-label">Date</div>
          <div className="inv-value">{EVENT.date}</div>

          <div className="inv-label">Time</div>
          <div className="inv-value"><span><b>{time.from}</b> to <b>{time.to}</b></span></div>

          <div className="inv-label">Location</div>
          <div className="inv-value">
            <span>{location.name}</span>
            <span className="sub">{location.address}</span>
            <a className="inv-link" href={location.mapUrl} target="_blank" rel="noopener noreferrer">See Direction</a>
          </div>
        </div>

        <div className="inv-tl-head"><span>TIMELINE</span></div>
        <ul className="inv-tl">
          {EVENT.timeline.map((t) => (
            <li key={t.time} className={t.highlight ? 'hl' : ''}>
              <span className="t">{t.time}</span> | <span className="l">{t.label}</span>
            </li>
          ))}
        </ul>

        <Rsvp guest={guest} initialCheckinUrl={checkinUrl} />
      </article>
    </main>
  );
}
