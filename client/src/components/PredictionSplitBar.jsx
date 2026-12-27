import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { apiFetch } from '../lib/api.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { useMatchStore } from '../store/useMatchStore.js';

/**
 * Refined segmented "Fans call over N" bar with one-click prediction voting.
 */
export function PredictionSplitBar({ splits, openOver, matchId = 'demo', innings = 1, cycle = 1 }) {
  const { token, openAuthModal } = useAuthStore();
  const { myPredictions, upsertMyPrediction, setSplits, lastScoredBanner } = useMatchStore();
  const [submitting, setSubmitting] = useState(null);
  const [error, setError] = useState('');

  const total = splits?.total || 0;
  const pct = splits?.percentages || { '0-5': 0, '6-10': 0, '11+': 0 };

  const existing = myPredictions.find(
    (p) => p.innings === innings && p.over === openOver && (p.cycle === cycle || !p.cycle)
  );

  const w0 = total > 0 ? Math.max(22, pct['0-5']) : 30;
  const w1 = total > 0 ? Math.max(28, pct['6-10']) : 40;
  const w2 = total > 0 ? Math.max(22, pct['11+']) : 30;
  const sum = w0 + w1 + w2;

  async function handlePredict(bucket) {
    setError('');
    if (existing || submitting) return;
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
      setError(err.message || 'Could not lock prediction');
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="kb-surface rounded-2xl border border-kb-border bg-kb-card px-4 py-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted whitespace-nowrap">
          Predict over {openOver}
        </span>
        {existing ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-kb-primary whitespace-nowrap">
            <Lock className="h-3 w-3" />
            Locked {existing.bucket}
          </span>
        ) : (
          <span className="text-[11px] text-kb-muted tabular-nums whitespace-nowrap">
            {total > 0 ? `${total} vote${total === 1 ? '' : 's'}` : '10 pts exact'}
          </span>
        )}
      </div>

      <div className="flex h-9 w-full gap-1.5">
        <button
          type="button"
          onClick={() => handlePredict('0-5')}
          disabled={Boolean(existing) || Boolean(submitting)}
          style={{ width: `${(w0 / sum) * 100}%` }}
          title="Predict 0–5 runs"
          className={`flex items-center justify-center rounded-lg border px-2 text-[11px] font-semibold whitespace-nowrap tabular-nums transition ${
            existing?.bucket === '0-5'
              ? 'border-kb-amber/60 bg-kb-amber/15 text-kb-amber'
              : 'border-kb-border bg-kb-cardAlt text-kb-text hover:border-white/25'
          } disabled:cursor-default`}
        >
          {submitting === '0-5' ? '...' : `0–5${total > 0 ? ` · ${pct['0-5']}%` : ''}`}
        </button>

        <button
          type="button"
          onClick={() => handlePredict('6-10')}
          disabled={Boolean(existing) || Boolean(submitting)}
          style={{ width: `${(w1 / sum) * 100}%` }}
          title="Predict 6–10 runs"
          className={`flex items-center justify-center rounded-lg border px-2 text-[11px] font-semibold whitespace-nowrap tabular-nums transition ${
            existing?.bucket === '6-10'
              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
              : 'border-emerald-500/25 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20'
          } disabled:cursor-default`}
        >
          {submitting === '6-10' ? '...' : `6–10${total > 0 ? ` · ${pct['6-10']}%` : ''}`}
        </button>

        <button
          type="button"
          onClick={() => handlePredict('11+')}
          disabled={Boolean(existing) || Boolean(submitting)}
          style={{ width: `${(w2 / sum) * 100}%` }}
          title="Predict 11+ runs"
          className={`flex items-center justify-center rounded-lg border px-2 text-[11px] font-semibold whitespace-nowrap tabular-nums transition ${
            existing?.bucket === '11+'
              ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
              : 'border-amber-500/25 bg-amber-500/12 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
          } disabled:cursor-default`}
        >
          {submitting === '11+' ? '...' : `11+${total > 0 ? ` · ${pct['11+']}%` : ''}`}
        </button>
      </div>

      {lastScoredBanner && (
        <div className="mt-2 text-[11px] font-medium text-kb-primary truncate">
          {lastScoredBanner}
        </div>
      )}
      {error && (
        <div className="mt-2 text-[11px] text-kb-wicket truncate" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
