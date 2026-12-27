import React from 'react';
import { getBallBadgeClasses } from '../lib/ballStyles.js';

/**
 * Custom illustrated cricket batsman on the left side facing RIGHT toward the pitch.
 */
function BatsmanGraphic({ flashEvent }) {
  const isHit = Boolean(flashEvent);
  const labelColor =
    flashEvent?.type === 'six'
      ? 'text-violet-300'
      : flashEvent?.type === 'four'
        ? 'text-sky-300'
        : flashEvent?.type === 'wicket'
          ? 'text-red-400'
          : 'text-amber-400/90';

  const glowStyle =
    flashEvent?.type === 'six'
      ? { filter: 'drop-shadow(0 0 12px rgba(167,139,250,0.6))' }
      : flashEvent?.type === 'four'
        ? { filter: 'drop-shadow(0 0 12px rgba(56,189,248,0.55))' }
        : flashEvent?.type === 'wicket'
          ? { filter: 'drop-shadow(0 0 12px rgba(248,113,113,0.6))' }
          : undefined;

  return (
    <div className="hidden md:flex flex-col items-center justify-center shrink-0 w-24 select-none">
      <div
        key={isHit ? `bat-${flashEvent.seq}` : 'bat-idle'}
        className={`relative h-20 w-20 ${isHit ? 'anim-bat-hit-lunge' : 'anim-bat-ready'}`}
        style={glowStyle}
      >
        <img
          src="/batsman.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain mix-blend-lighten pointer-events-none"
        />
      </div>
      <span className={`mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] ${labelColor}`}>
        {flashEvent?.type === 'six'
          ? 'SIX!'
          : flashEvent?.type === 'four'
            ? 'FOUR!'
            : flashEvent?.type === 'wicket'
              ? 'OUT!'
              : 'Batting'}
      </span>
    </div>
  );
}

/**
 * Custom illustrated fast bowler on the right side facing LEFT toward the batsman.
 */
function BowlerGraphic() {
  return (
    <div className="hidden md:flex flex-col items-center justify-center shrink-0 w-24 select-none">
      <div className="relative h-20 w-20 anim-bowl-stride">
        <img
          src="/bowler.jpg"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain mix-blend-lighten pointer-events-none"
        />
      </div>
      <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-emerald-400/90">
        Bowling
      </span>
    </div>
  );
}

/**
 * Compact deep-navy Broadcast Scoreboard Card (ESPNcricinfo / Cricbuzz pro style).
 * Flanked by custom batsman (left) and bowler (right) illustrations on tablet/desktop.
 */
export function BroadcastScorecard({ match, scorecard, flashEvent }) {
  const runs = scorecard?.runs ?? 0;
  const wickets = scorecard?.wickets ?? 0;
  const overs = scorecard?.overs ?? '0.0';
  const rr = scorecard?.runRate ?? 0;
  const target = scorecard?.target;
  const thisOver = scorecard?.thisOverBalls ?? [];
  const activeBatters = (scorecard?.batters || []).filter((b) => !b.out).slice(-2);
  const activeBowler =
    scorecard?.bowlers?.length > 0
      ? scorecard.bowlers[scorecard.bowlers.length - 1]
      : null;

  const flashClass =
    flashEvent?.type === 'six'
      ? 'flash-six'
      : flashEvent?.type === 'four'
        ? 'flash-four'
        : flashEvent?.type === 'wicket'
          ? 'flash-wicket'
          : '';

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-[#1E2E47] bg-[#0F1D32] text-white shadow-sm transition ${flashClass}`}
      aria-label="Live match scoreboard"
    >
      {/* Top bar: venue & format */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-2.5 text-[11px] text-slate-300">
        <span className="truncate font-medium">
          {match?.title || 'Punjab Panthers vs Mumbai Mavericks'}
        </span>
        <span className="shrink-0 ml-3 text-slate-400">
          {match?.format || 'T20 Mini'} · Innings {scorecard?.innings || 1}
        </span>
      </div>

      {/* Main score readout flanked by Batsman (left) and Bowler (right) */}
      <div className="relative px-4 py-4 flex items-center justify-between gap-3">
        <BatsmanGraphic flashEvent={flashEvent} />

        {/* Center: Team + Score */}
        <div className="flex-1 flex flex-wrap items-center justify-between gap-4 min-w-0 md:border-x md:border-white/10 md:px-5 py-1">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-emerald-400">
              {match?.status === 'completed' ? 'Final Result' : 'Batting'}
            </div>
            <h1 className="mt-0.5 text-xl sm:text-2xl font-bold tracking-tight text-white truncate">
              {scorecard?.battingTeam || 'Punjab Panthers'}
            </h1>
            <p className="mt-1 text-xs text-slate-300 tabular-nums">
              {match?.result
                ? match.result
                : target
                  ? `Target ${target} · Need ${Math.max(0, target - runs)} runs`
                  : `${scorecard?.bowlingTeam || 'Mumbai Mavericks'} bowling`}
            </p>
          </div>

          <div className="text-right tabular-nums">
            <div className="font-score text-5xl sm:text-6xl font-extrabold leading-none tracking-tight text-white">
              {runs}/{wickets}
            </div>
            <div className="mt-1.5 flex items-center justify-end gap-2.5 text-xs text-slate-300">
              <span>({overs} ov)</span>
              <span className="h-1 w-1 rounded-full bg-slate-500" aria-hidden="true" />
              <span>CRR {rr.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <BowlerGraphic />
      </div>

      {/* Active crease strip */}
      {(activeBatters.length > 0 || activeBowler) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-white/10 bg-white/[0.03] px-5 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-200 tabular-nums">
            {activeBatters.map((bat) => (
              <span key={bat.name} className="whitespace-nowrap">
                <span className="font-semibold text-white">{bat.name}*</span>{' '}
                <span className="font-bold text-emerald-400">{bat.runs}</span>
                <span className="text-slate-400">({bat.balls})</span>
              </span>
            ))}
          </div>
          {activeBowler && (
            <div className="sm:text-right text-slate-200 tabular-nums whitespace-nowrap">
              <span className="text-slate-400 mr-1.5">Bowl:</span>
              <span className="font-semibold text-white">{activeBowler.name}</span>{' '}
              <span className="font-bold text-amber-400">
                {activeBowler.wickets}/{activeBowler.runs}
              </span>
              <span className="text-slate-400"> ({activeBowler.overs})</span>
            </div>
          )}
        </div>
      )}

      {/* This over balls strip */}
      <div className="flex items-center gap-3 border-t border-white/10 bg-black/20 px-5 py-2.5 overflow-x-auto">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
          This over
        </span>
        <div className="flex items-center gap-2">
          {Array.from({ length: Math.max(6, thisOver.length) }, (_, i) => {
            const b = thisOver[i] || null;
            return (
              <span
                key={i}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums ${
                  b
                    ? getBallBadgeClasses(b)
                    : 'border-dashed border-white/20 text-transparent'
                }`}
              >
                {b ? b.label : ''}
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
