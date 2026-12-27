import React from 'react';

/**
 * Sleek editorial Match Pulse runs-per-over bar chart.
 * Always displays runs & wicket count directly on every over (no hover needed).
 */
export function MatchPulseChart({ overPulse = [] }) {
  const maxRuns = Math.max(12, ...overPulse.map((o) => o.runs));

  return (
    <section
      className="rounded-2xl border border-kb-border bg-kb-card p-5 h-full flex flex-col justify-between"
      aria-label="Match pulse runs per over"
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
          Match pulse
        </h2>
        <span className="text-[11px] text-kb-muted tabular-nums">
          {overPulse.length} over{overPulse.length === 1 ? '' : 's'}
        </span>
      </div>

      {overPulse.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-kb-border text-xs text-kb-muted">
          Waiting for first over
        </div>
      ) : (
        <div className="flex h-40 items-end justify-start gap-3 pt-2 overflow-x-auto pb-1">
          {overPulse.map((ov, idx) => {
            const isLive = idx === overPulse.length - 1 && !ov.complete;
            const hasWicket = ov.wickets > 0;
            // Reserve space above bar for wicket pill + run total label
            const heightPx = Math.max(16, Math.round((ov.runs / maxRuns) * 86));

            let barColor = 'bg-emerald-500/85';
            if (isLive) barColor = 'bg-amber-400/95';
            else if (hasWicket) barColor = 'bg-red-500/80';

            return (
              <div
                key={ov.over}
                className="flex flex-1 min-w-[38px] max-w-[54px] flex-col items-center justify-end h-full"
                title={`Over ${ov.over}: ${ov.runs} run(s), ${ov.wickets} wicket(s)`}
              >
                {/* Always-visible wicket badge */}
                {hasWicket && (
                  <span className="mb-1 rounded-full bg-red-500/15 border border-red-500/30 px-1.5 py-0.5 text-[9px] font-bold text-red-600 dark:text-red-400 leading-none tabular-nums">
                    {ov.wickets > 1 ? `${ov.wickets}W` : 'W'}
                  </span>
                )}

                {/* Always-visible runs count */}
                <span className="mb-1 text-[11px] font-bold text-kb-text leading-none tabular-nums">
                  {ov.runs}
                </span>

                {/* Bar */}
                <div
                  className={`w-full rounded-t-[5px] transition-all duration-300 ${barColor}`}
                  style={{ height: `${heightPx}px` }}
                />

                {/* Over label */}
                <span className="mt-1.5 text-[10px] font-medium text-kb-muted tabular-nums leading-none whitespace-nowrap">
                  Ov {ov.over}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3 pt-2.5 border-t border-kb-border flex items-center justify-between text-[10px] text-kb-muted">
        <span>Runs &amp; wickets per over</span>
        <span className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/85" /> Clean
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-red-500/80" /> Wicket
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" /> Live
          </span>
        </span>
      </div>
    </section>
  );
}
