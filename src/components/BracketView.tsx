'use client';

import { roundName } from '@/lib/bracket';
import { teamName, type Match, type Team } from '@/lib/event';

type Props = {
  matches: Match[];
  teams: Team[];
  onPick?: (matchId: string, teamId: string | null) => void; // không truyền = chỉ xem
  busy?: boolean;
  theme?: 'admin' | 'guest';
};

export default function BracketView({ matches, teams, onPick, busy, theme = 'admin' }: Props) {
  if (!matches.length) return null;
  const byId = new Map(teams.map((t) => [t.id, t]));
  const R = Math.max(...matches.map((m) => m.round));
  const rounds = Array.from({ length: R }, (_, i) => matches.filter((m) => m.round === i + 1).sort((a, b) => a.slot - b.slot));
  const final = rounds[R - 1]?.[0];
  const champ = final?.winner ? byId.get(final.winner) : null;
  const guest = theme === 'guest';

  const Side = ({ m, id }: { m: Match; id: string | null }) => {
    const t = id ? byId.get(id) : null;
    const won = !!id && m.winner === id;
    const lost = !!m.winner && !!id && m.winner !== id;
    const canPick = !!onPick && !m.is_bye && !!m.team_a && !!m.team_b && !!id && !busy;
    return (
      <button
        type="button"
        disabled={!canPick}
        onClick={() => canPick && onPick!(m.id, won ? null : id)}
        className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-[13px] leading-tight transition ${
          won ? 'bg-navy text-white font-semibold' : lost ? 'text-neutral-400 line-through' : ''
        } ${canPick ? 'hover:bg-sky/25 cursor-pointer' : 'cursor-default'}`}
        title={canPick ? (won ? 'Bấm để huỷ kết quả' : 'Bấm để chọn đội thắng') : undefined}
      >
        <span className="min-w-0 break-words">{t ? teamName(t) : <span className="italic text-neutral-400">{m.is_bye ? '— đặc cách —' : 'Chờ đội thắng'}</span>}</span>
        {won && <span>🏆</span>}
      </button>
    );
  };

  return (
    <div className={guest ? 'font-almendra' : ''}>
      {champ && (
        <div className={`mb-4 border-2 border-navy p-4 text-center ${guest ? 'bg-white' : 'bg-sky/15'}`}>
          <p className="text-xs uppercase tracking-[0.3em] text-neutral-500">Vô địch</p>
          <p className="mt-1 text-2xl font-bold text-navy">🏆 {teamName(champ)}</p>
        </div>
      )}
      <div className="-mx-4 overflow-x-auto px-4 pb-2">
        <div className="flex min-w-max gap-4">
          {rounds.map((list, i) => (
            <div key={i} className="flex w-56 flex-col">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-navy">{roundName(i + 1, R)}</p>
              <div className="flex flex-1 flex-col justify-around gap-3">
                {list.map((m) => (
                  <div key={m.id} className={`divide-y border bg-white ${m.is_bye ? 'border-dashed border-neutral-300 opacity-70' : 'border-neutral-300'}`}>
                    <Side m={m} id={m.team_a} />
                    <Side m={m} id={m.team_b} />
                    {m.is_bye && <p className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-neutral-400">Đặc cách vào vòng sau</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
