import React from 'react';
import { getBallBadgeClasses, getBallHeadline, getBallOverDisplay } from '../lib/ballStyles.js';

export function BallFeed({ balls = [], maxItems = 14 }) {
  const visible = balls.slice(0, maxItems);

  return (
    <section className="rounded-2xl border border-kb-border bg-kb-card p-5 flex flex-col flex-1" aria-label="Ball by ball feed">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
          Ball by ball
        </h2>
        <span className="text-[10px] font-medium text-kb-muted">
          Live
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-kb-border py-8 text-center text-xs text-kb-muted">
          No deliveries yet — waiting for the first ball.
        </div>
      ) : (
        <ul className="divide-y divide-kb-border/60 max-h-[460px] overflow-y-auto pr-1 flex-1">
          {visible.map((ball) => (
            <li
              key={ball.seq}
              className="flex items-start gap-3 py-2.5 first:pt-0.5 transition-colors"
            >
              <span
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums ${getBallBadgeClasses(
                  ball
                )}`}
                aria-label={getBallHeadline(ball)}
              >
                {ball.label}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-kb-text tabular-nums">
                    {getBallOverDisplay(ball)}
                  </span>
                  <span className="text-[11px] font-medium text-kb-muted">
                    {getBallHeadline(ball)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-kb-muted leading-relaxed">
                  {ball.commentary || `${ball.bowler} to ${ball.batter}, ${getBallHeadline(ball)}.`}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
