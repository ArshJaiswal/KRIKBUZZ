import React from 'react';
import { getBallBadgeClasses } from '../lib/ballStyles.js';

/**
 * Compact sticky mobile score header + "This over" horizontal strip
 * matching pages 2–7 of Krikbuzz_screen_designs.pdf.
 */
export function ThisOverStrip({ scorecard, flashEvent }) {
  const runs = scorecard?.runs ?? 0;
  const wickets = scorecard?.wickets ?? 0;
  const overs = scorecard?.overs ?? '0.0';
  const rr = scorecard?.runRate ?? 0;
  const thisOver = scorecard?.thisOverBalls ?? [];
  const slots = Array.from({ length: Math.max(6, thisOver.length) }, (_, i) => thisOver[i] || null);

  const flashClass =
    flashEvent?.type === 'six'
      ? 'flash-six'
      : flashEvent?.type === 'four'
      ? 'flash-four'
      : flashEvent?.type === 'wicket'
      ? 'flash-wicket'
      : '';

  return (
    <div className="lg:hidden space-y-2.5">
      {/* Compact score card */}
      <div className={`rounded-2xl border border-kb-border bg-kb-card px-4 py-3.5 ${flashClass}`}>
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-kb-primary">
              <span className="h-2 w-2 rounded-full bg-kb-primary pulse-dot" />
              LIVE
            </div>
            <div className="mt-0.5 truncate text-base font-bold text-kb-text">
              {scorecard?.battingTeam || 'Punjab Panthers'}
            </div>
          </div>
          <div className="font-score text-5xl font-extrabold leading-none text-kb-text tabular-nums">
            {runs}/{wickets}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs font-medium text-kb-muted tabular-nums">
          <span>{overs} overs</span>
          <span>Run rate {rr.toFixed(2)}</span>
        </div>
      </div>

      {/* This over strip */}
      <div className="flex items-center gap-3 rounded-xl border border-kb-border bg-kb-card px-3.5 py-2.5 overflow-x-auto">
        <span className="shrink-0 text-xs font-semibold text-kb-muted">This over</span>
        <div className="flex items-center gap-2">
          {slots.map((ball, i) => (
            <div
              key={i}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                ball
                  ? `border ${getBallBadgeClasses(ball)}`
                  : 'border border-dashed border-kb-muted/40'
              }`}
            >
              {ball ? ball.label : ''}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
