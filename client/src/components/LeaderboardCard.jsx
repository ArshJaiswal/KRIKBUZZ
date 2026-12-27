import React from 'react';
import { Trophy } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

export function LeaderboardCard({ leaderboard = [], userEntry = null, expanded = false }) {
  const { user } = useAuthStore();
  const rows = expanded ? leaderboard : leaderboard.slice(0, 9);
  const currentUserInRows = user && rows.some((r) => r.userId === user.id);

  return (
    <section
      className="rounded-2xl border border-kb-border bg-kb-card p-5 h-full flex flex-col"
      aria-label="Leaderboard"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-kb-muted whitespace-nowrap">
          <Trophy className="h-3.5 w-3.5 text-kb-amber" />
          Leaderboard
        </h2>
        <span className="text-[10px] font-medium text-kb-muted whitespace-nowrap">Points</span>
      </div>

      {rows.length === 0 ? (
        <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-kb-border py-8 text-center text-xs text-kb-muted">
          No scores yet — predict an over to climb the board!
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between gap-2">
          <ul className="divide-y divide-kb-border/50">
            {rows.map((entry) => {
              const isTop = entry.rank === 1;
              const isMe = user && entry.userId === user.id;
              return (
                <li
                  key={entry.userId}
                  className={`flex items-center justify-between gap-3 py-2 text-[13px] ${
                    isMe
                      ? 'text-kb-primary font-semibold'
                      : isTop
                      ? 'text-kb-text font-semibold'
                      : 'text-kb-text/90'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 text-center text-[11px] font-semibold tabular-nums shrink-0 ${
                        isTop
                          ? 'rounded-full bg-amber-500/15 text-kb-amber py-0.5'
                          : 'text-kb-muted'
                      }`}
                    >
                      {entry.rank}
                    </span>
                    <span className="truncate whitespace-nowrap">
                      {isMe ? `${entry.name} (You)` : entry.name}
                    </span>
                  </div>
                  <span
                    className={`font-semibold tabular-nums shrink-0 whitespace-nowrap text-xs ${
                      isTop ? 'text-kb-amber' : isMe ? 'text-kb-primary' : 'text-kb-muted'
                    }`}
                  >
                    {entry.points} <span className="opacity-70 font-normal">pts</span>
                  </span>
                </li>
              );
            })}
          </ul>

          {!currentUserInRows && userEntry && (
            <div className="pt-2 border-t border-dashed border-kb-border">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-kb-primary/15 px-2.5 py-1.5 text-[13px] font-semibold text-kb-primary">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-4 text-xs font-bold tabular-nums shrink-0">
                    {userEntry.rank}
                  </span>
                  <span className="truncate whitespace-nowrap">You</span>
                </div>
                <span className="font-bold tabular-nums shrink-0 whitespace-nowrap">
                  {userEntry.points} pts
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
