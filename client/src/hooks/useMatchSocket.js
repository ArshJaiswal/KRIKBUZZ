import { useEffect, useRef } from 'react';
import { apiFetch, getWsUrl } from '../lib/api.js';
import { useMatchStore } from '../store/useMatchStore.js';

/**
 * Resilient WebSocket hook for live match updates.
 * - Sends last applied `seq` on reconnect via `?matchId=...&since=...`.
 * - Uses exponential backoff with random jitter.
 * - Suppresses duplicate `seq` messages.
 * - Detects sequence gaps and fetches missed balls via REST fallback.
 */
export function useMatchSocket(matchId) {
  const attemptRef = useRef(0);
  const timerRef = useRef(null);
  const wsRef = useRef(null);
  const unmountedRef = useRef(false);

  useEffect(() => {
    if (!matchId) return undefined;
    unmountedRef.current = false;

    async function backfillGap(sinceSeq) {
      try {
        const res = await apiFetch(`/api/matches/${matchId}/balls?since=${sinceSeq}`);
        const store = useMatchStore.getState();
        if (Array.isArray(res.balls)) {
          for (const b of res.balls) {
            store.applyBallEvent({ ball: b, seq: b.seq });
          }
        }
      } catch {
        // Ignore transient backfill errors; next WS message or reconnect will recover
      }
    }

    function connect() {
      if (unmountedRef.current) return;
      const store = useMatchStore.getState();
      const since = store.lastSeq > 0 ? store.lastSeq : undefined;
      const url = getWsUrl(matchId, since);

      store.setConnectionState(attemptRef.current === 0 ? 'connecting' : 'reconnecting');

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmountedRef.current) {
          ws.close();
          return;
        }
        attemptRef.current = 0;
        useMatchStore.getState().setConnectionState('connected');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          // Strict match isolation: ignore frames belonging to any other match
          if (msg.matchId && msg.matchId !== matchId) return;
          const s = useMatchStore.getState();
          if (s.matchId && s.matchId !== matchId) return;

          if (msg.type === 'ball') {
            const { gap, prevSeq } = s.applyBallEvent(msg);
            if (gap && prevSeq > 0) {
              backfillGap(prevSeq);
            }
          } else if (msg.type === 'commentary') {
            s.applyCommentary(msg.seq, msg.commentary);
          } else if (msg.type === 'leaderboard') {
            if (Array.isArray(msg.leaderboard)) {
              s.setLeaderboard(msg.leaderboard);
            }
            if (msg.splits) {
              s.setSplits(msg.splits);
            }
            if (msg.openOver !== undefined) {
              useMatchStore.setState({ openOver: msg.openOver });
            }
            if (msg.scoredOver) {
              s.setLastScoredBanner(
                `Over ${msg.scoredOver.over} scored: ${msg.scoredOver.actualRuns} runs (${msg.scoredOver.actualBucket})`
              );
            }
          } else if (msg.type === 'prediction_splits' && msg.splits) {
            s.setSplits(msg.splits);
          } else if (msg.type === 'chat' && msg.message) {
            s.addChatMessage(msg.message);
          } else if (msg.type === 'innings_summary' && msg.summary) {
            s.addInningsSummary(msg.summary);
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        const attempt = Math.min(attemptRef.current + 1, 6);
        attemptRef.current = attempt;
        useMatchStore.getState().setConnectionState('reconnecting');

        // Exponential backoff (500ms -> max 10s) + random jitter
        const base = Math.min(10_000, 500 * Math.pow(1.8, attempt - 1));
        const jitter = Math.random() * 400;
        timerRef.current = setTimeout(connect, base + jitter);
      };

      ws.onerror = () => {
        // onclose will trigger reconnection
      };
    }

    connect();

    return () => {
      unmountedRef.current = true;
      if (timerRef.current) clearTimeout(timerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [matchId]);
}
