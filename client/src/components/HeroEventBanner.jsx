import React from 'react';
import { getBallHeadline } from '../lib/ballStyles.js';

/**
 * Editorial latest-delivery banner with subtle tinted surface.
 */
export function HeroEventBanner({ ball, flashEvent }) {
  if (!ball) {
    return (
      <div className="rounded-2xl border border-kb-border bg-kb-card px-5 py-4 min-h-[82px] flex items-center gap-4">
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-kb-muted">
          Live
        </div>
        <p className="text-sm text-kb-muted">Waiting for the next delivery...</p>
      </div>
    );
  }

  let borderClass = 'border-kb-border';
  let tintStyle = {};
  let labelColor = 'text-kb-text';
  let word = getBallHeadline(ball).toUpperCase();

  if (ball.wicket) {
    borderClass = 'border-red-500/30';
    tintStyle = { backgroundImage: 'linear-gradient(120deg, rgba(239,68,68,0.10), transparent 55%)' };
    labelColor = 'text-red-500 dark:text-red-400';
    word = 'WICKET';
  } else if (ball.runsBat === 6) {
    borderClass = 'border-violet-500/30';
    tintStyle = { backgroundImage: 'linear-gradient(120deg, rgba(139,92,246,0.12), transparent 55%)' };
    labelColor = 'text-violet-600 dark:text-violet-300';
    word = 'SIX';
  } else if (ball.runsBat === 4) {
    borderClass = 'border-sky-500/30';
    tintStyle = { backgroundImage: 'linear-gradient(120deg, rgba(56,189,248,0.10), transparent 55%)' };
    labelColor = 'text-sky-600 dark:text-sky-300';
    word = 'FOUR';
  } else if (ball.extraType) {
    borderClass = 'border-amber-500/30';
    tintStyle = { backgroundImage: 'linear-gradient(120deg, rgba(245,158,11,0.09), transparent 55%)' };
    labelColor = 'text-kb-amber';
  } else if (ball.runsBat === 0) {
    word = 'DOT';
    labelColor = 'text-kb-muted';
  } else {
    word = String(ball.runsBat);
    labelColor = 'text-emerald-600 dark:text-emerald-400';
  }

  const flashClass =
    flashEvent?.seq === ball.seq
      ? flashEvent.type === 'six'
        ? 'flash-six'
        : flashEvent.type === 'four'
        ? 'flash-four'
        : flashEvent.type === 'wicket'
        ? 'flash-wicket'
        : ''
      : '';

  return (
    <div
      style={tintStyle}
      className={`kb-surface rounded-2xl border ${borderClass} bg-kb-card px-5 py-3.5 min-h-[82px] flex items-center gap-4 transition ${flashClass}`}
    >
      <div
        className={`font-score text-4xl font-bold leading-none tracking-[0.01em] shrink-0 min-w-[78px] text-center ${labelColor}`}
      >
        {word}
      </div>
      <div className="min-w-0 flex-1 border-l border-kb-border pl-4">
        <div className="text-[13px] font-medium text-kb-text leading-snug line-clamp-2">
          {ball.commentary || `${ball.bowler} to ${ball.batter}, ${getBallHeadline(ball)}.`}
        </div>
        <div className="mt-1 text-[11px] text-kb-muted truncate">
          {ball.batter} <span className="opacity-50 mx-1">vs</span> {ball.bowler}
        </div>
      </div>
    </div>
  );
}
