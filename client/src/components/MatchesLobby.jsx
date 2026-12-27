import React, { useState } from 'react';
import { ArrowRight, MapPin, Radio, CheckCircle2, Clock } from 'lucide-react';

const FILTERS = [
  { id: 'all', label: 'All matches' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

export function MatchesLobby({ matches = [], loading, error, onSelectMatch, onRetry }) {
  const [filter, setFilter] = useState('all');

  const filtered = matches.filter((m) =>
    filter === 'all' ? true : m.status === filter
  );

  return (
    <main className="mx-auto max-w-[960px] px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-kb-border pb-5">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-kb-primary">
            Match Centre
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-kb-text">
            Choose a match
          </h1>
          <p className="mt-1 text-sm text-kb-muted">
            Live commentary, predictions, fan chat, and AI match stats.
          </p>
        </div>

        {/* Filter pills aligned flush right */}
        <div className="flex items-center gap-1 rounded-xl border border-kb-border bg-kb-card p-1 shrink-0 self-start sm:self-end overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                filter === f.id
                  ? 'bg-[#0F1D32] dark:bg-kb-primary text-white dark:text-[#022C22]'
                  : 'text-kb-muted hover:text-kb-text'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl border border-kb-border bg-kb-card" />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-kb-card p-6 text-center">
          <p className="text-sm font-semibold text-red-600 mb-2">Failed to load matches</p>
          <p className="text-xs text-kb-muted mb-4">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="rounded-lg bg-[#0F1D32] px-4 py-2 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-kb-border bg-kb-card p-10 text-center text-sm text-kb-muted">
          No matches found in this filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((m) => {
            const isDemo = m.id === 'demo';
            const isLive = m.status === 'live';
            const teamA = m.teams?.[0] || { name: 'Team A', shortName: 'TA', color: '#0A6B41' };
            const teamB = m.teams?.[1] || { name: 'Team B', shortName: 'TB', color: '#0284C7' };
            const sc = m.scorecard;

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMatch(m.id)}
                className={`group text-left rounded-2xl border bg-kb-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md flex flex-col justify-between gap-4 ${
                  isDemo ? 'border-kb-primary/40 ring-1 ring-kb-primary/15 md:col-span-2' : 'border-kb-border'
                }`}
              >
                {/* Top meta */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted">
                    {m.format || 'T20'} {isDemo ? '· Featured' : ''}
                  </span>
                  {isLive ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/25 bg-red-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
                      <Radio className="h-3 w-3 pulse-dot" />
                      Live
                    </span>
                  ) : m.status === 'completed' ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-kb-border bg-kb-cardAlt px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kb-muted">
                      <CheckCircle2 className="h-3 w-3" />
                      Completed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-kb-amber">
                      <Clock className="h-3 w-3" />
                      Upcoming
                    </span>
                  )}
                </div>

                {/* Teams + Score */}
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: teamA.color || '#0F1D32' }}
                      >
                        {teamA.shortName}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-kb-text truncate">
                        {teamA.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
                        style={{ backgroundColor: teamB.color || '#0284C7' }}
                      >
                        {teamB.shortName}
                      </span>
                      <span className="text-sm sm:text-base font-bold text-kb-text truncate">
                        {teamB.name}
                      </span>
                    </div>
                  </div>

                  {sc && m.lastSeq > 0 ? (
                    <div className="text-right shrink-0 tabular-nums">
                      <div className="font-score text-3xl sm:text-4xl font-extrabold text-kb-text leading-none">
                        {sc.runs}/{sc.wickets}
                      </div>
                      <div className="mt-1 text-xs text-kb-muted">
                        {sc.overs} ov · RR {sc.runRate}
                      </div>
                    </div>
                  ) : (
                    <div className="text-right shrink-0 text-xs font-medium text-kb-muted">
                      {m.status === 'completed' ? 'Finalised' : 'Starting soon'}
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-kb-border pt-3 text-xs">
                  <span className="inline-flex items-center gap-1 text-kb-muted truncate">
                    {m.result ? (
                      <span className="font-semibold text-kb-primary truncate">{m.result}</span>
                    ) : (
                      <>
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{m.venue || 'Stadium'}</span>
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-kb-primary shrink-0 group-hover:translate-x-0.5 transition-transform">
                    {m.status === 'completed' ? 'View Result' : 'Open Match'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </main>
  );
}
