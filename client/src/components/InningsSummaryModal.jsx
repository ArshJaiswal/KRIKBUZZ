import React from 'react';
import { X, Sparkles } from 'lucide-react';

export function InningsSummaryModal({ summary, onClose }) {
  if (!summary) return null;

  return (
    <section
      className="rounded-2xl border border-amber-500/30 bg-kb-card p-4 sm:p-5 shadow-sm"
      aria-label={`Innings ${summary.innings} summary`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-kb-amber">
            <Sparkles className="h-3.5 w-3.5" />
            Innings {summary.innings} Summary
          </div>
          <h2 className="mt-1 font-score text-2xl sm:text-3xl font-bold text-kb-text tabular-nums leading-tight">
            {summary.team}: {summary.runs}/{summary.wickets} ({summary.overs})
          </h2>
          <p className="mt-0.5 text-xs text-kb-muted">{summary.summary}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-kb-muted hover:bg-kb-cardAlt hover:text-kb-text transition shrink-0"
          aria-label="Dismiss innings summary"
          title="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(summary.highlights || []).map((h, i) => (
          <li
            key={i}
            className="flex items-start gap-2 rounded-xl border border-kb-border bg-kb-cardAlt/70 px-3 py-2 text-xs text-kb-text"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-[11px] font-bold text-kb-amber mt-0.5">
              {i + 1}
            </span>
            <span className="leading-snug">{h}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
