import React from 'react';
import { getBallBadgeClasses } from '../lib/ballStyles.js';

/**
 * Refined stadium over-progress ring scoreboard.
 * Subtle radial spotlight, hairline track, and tinted glass ball nodes.
 */
export function OverRingCard({ scorecard, flashEvent }) {
  const runs = scorecard?.runs ?? 0;
  const wickets = scorecard?.wickets ?? 0;
  const overs = scorecard?.overs ?? '0.0';
  const rr = scorecard?.runRate ?? 0;
  const thisOver = scorecard?.thisOverBalls ?? [];
  const target = scorecard?.target;

  const cx = 136;
  const cy = 136;
  const r = 108;
  const legalShown = thisOver.slice(-6);

  const slots = Array.from({ length: 6 }, (_, i) => {
    const angle = ((-90 + i * 60) * Math.PI) / 180;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    const ball = legalShown[i] || null;
    const isNext = !ball && i === legalShown.length;
    return { i, x, y, ball, isNext };
  });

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
      className={`relative overflow-hidden rounded-2xl border border-kb-border bg-kb-card p-6 h-full flex flex-col justify-between transition ${flashClass}`}
      aria-label="Live score and current over ring"
    >
      {/* Subtle stadium floodlight backdrop */}
      <div
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-100"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(245, 158, 11, 0.055) 0%, transparent 62%)',
        }}
        aria-hidden="true"
      />

      {/* Top meta row */}
      <div className="relative flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
        <span>Innings {scorecard?.innings || 1}</span>
        <span className="tabular-nums">Cycle {scorecard?.cycle || 1}</span>
      </div>

      {/* Ring */}
      <div className="relative mx-auto my-2 h-[292px] w-[292px]">
        <svg viewBox="0 0 272 272" className="h-full w-full" aria-hidden="true">
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="var(--kb-border)"
            strokeWidth="1.5"
          />
          <circle
            cx={cx}
            cy={cy}
            r={r - 12}
            fill="none"
            stroke="var(--kb-border)"
            strokeWidth="1"
            strokeDasharray="2 6"
            opacity="0.6"
          />
        </svg>

        {/* Center score readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
          <div className="font-score text-[66px] font-bold leading-none tracking-[-0.02em] text-kb-text tabular-nums">
            {runs}
            <span className="text-kb-muted font-semibold mx-0.5">/</span>
            {wickets}
          </div>
          <div className="mt-2.5 flex items-center gap-2 text-xs font-medium text-kb-muted tabular-nums whitespace-nowrap">
            <span>{overs} ov</span>
            <span className="h-1 w-1 rounded-full bg-kb-muted/50" aria-hidden="true" />
            <span>RR {rr.toFixed(2)}</span>
          </div>
          {target && (
            <div className="mt-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-kb-amber tabular-nums whitespace-nowrap">
              Target {target}
            </div>
          )}
        </div>

        {/* 6 Ball nodes */}
        {slots.map(({ i, x, y, ball, isNext }) => {
          const leftPct = (x / 272) * 100;
          const topPct = (y / 272) * 100;
          return (
            <div
              key={i}
              style={{ left: `${leftPct}%`, top: `${topPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-full backdrop-blur-md font-semibold leading-none whitespace-nowrap tabular-nums transition-all ${
                ball && String(ball.label).length > 1 ? 'text-[11px]' : 'text-sm'
              } ${
                ball
                  ? `border ${getBallBadgeClasses(ball)}`
                  : isNext
                  ? 'border border-dashed border-kb-amber/70 bg-kb-card/95 pulse-dot'
                  : 'border border-dashed border-kb-muted/25 bg-kb-bg/60'
              }`}
              title={ball ? `Ball ${ball.label}${ball.commentary ? `: ${ball.commentary}` : ''}` : 'Upcoming ball'}
            >
              {ball ? ball.label : ''}
            </div>
          );
        })}
      </div>

      {/* Bottom team & equation */}
      <div className="relative flex items-center justify-between gap-2 border-t border-kb-border pt-3 text-xs">
        <span className="font-semibold text-kb-text truncate">{scorecard?.battingTeam || '—'}</span>
        <span className="text-kb-muted shrink-0 tabular-nums whitespace-nowrap">
          {target ? `Need ${Math.max(0, target - runs)}` : '1st innings'}
        </span>
      </div>
    </section>
  );
}
