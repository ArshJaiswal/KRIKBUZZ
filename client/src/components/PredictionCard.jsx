import React, { useState } from 'react';
import { Lock, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useMatchStore } from '../store/useMatchStore.js';

const BUCKETS = ['0-5', '6-10', '11+'];

export function PredictionCard({ matchId, innings, openOver, scorecard }) {
  const { token, openAuthModal } = useAuthStore();
  const { myPredictions, upsertMyPrediction, setSplits, lastScoredBanner } = useMatchStore();
  const [submitting, setSubmitting] = useState(null);
  const [error, setError] = useState('');

  const cycle = scorecard?.cycle || 1;
  const existing = myPredictions.find(
    (p) => p.innings === innings && p.over === openOver && (p.cycle === cycle || !p.cycle)
  );

  // Estimate balls remaining before this over locks
  const legalInCurrentOver = (scorecard?.legalBalls || 0) % 6;
  const ballsLeftToLock = Math.max(1, 6 - legalInCurrentOver);

  async function handlePredict(bucket) {
    setError('');
    if (!token) {
      openAuthModal();
      return;
    }
    setSubmitting(bucket);
    try {
      const res = await apiFetch(`/api/matches/${matchId}/predictions`, {
        method: 'POST',
        token,
        body: { innings, over: openOver, bucket },
      });
      if (res.prediction) upsertMyPrediction(res.prediction);
      if (res.splits) setSplits(res.splits);
    } catch (err) {
      setError(err.message || 'Could not submit prediction');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <section className="rounded-2xl border border-kb-border bg-kb-card p-4" aria-label="Over prediction">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-kb-text">Predict over {openOver}</h2>
          <p className="text-xs text-kb-muted">
            Locks when the over starts · {ballsLeftToLock} ball{ballsLeftToLock === 1 ? '' : 's'} left
          </p>
        </div>
        {existing ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-kb-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-kb-primary">
            <Lock className="h-3 w-3" />
            Locked
          </span>
        ) : (
          <span className="text-xs font-semibold text-kb-primary">Open</span>
        )}
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {BUCKETS.map((bucket) => {
          const isSelected = existing?.bucket === bucket;
          const isBusy = submitting === bucket;
          return (
            <button
              key={bucket}
              type="button"
              disabled={Boolean(existing) || Boolean(submitting)}
              onClick={() => handlePredict(bucket)}
              className={`rounded-xl border px-3 py-2.5 text-sm font-bold tabular-nums transition ${
                isSelected
                  ? 'border-kb-amber bg-kb-amber text-kb-amberFg'
                  : 'border-kb-border bg-kb-cardAlt/60 text-kb-text hover:border-kb-amber hover:text-kb-amber disabled:opacity-60'
              }`}
            >
              {isBusy ? '...' : bucket}
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-[11px] text-kb-muted">
        Right bucket 10 pts · adjacent bucket 3 pts
      </p>

      {existing && (
        <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-kb-primary">
          <CheckCircle2 className="h-3.5 w-3.5" />
          You locked <span className="font-bold">{existing.bucket}</span> for over {openOver}.
        </div>
      )}

      {lastScoredBanner && (
        <div className="mt-2 rounded-lg bg-kb-primary/15 px-2.5 py-1.5 text-[11px] font-semibold text-kb-primary">
          {lastScoredBanner}
        </div>
      )}

      {error && (
        <div className="mt-2 rounded-lg bg-kb-wicket/15 px-2.5 py-1.5 text-xs text-kb-wicket" role="alert">
          {error}
        </div>
      )}
    </section>
  );
}
