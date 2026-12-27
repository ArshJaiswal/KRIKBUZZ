import { create } from 'zustand';

const MAX_FEED_BALLS = 60;

export const useMatchStore = create((set, get) => ({
  matchId: 'demo',
  match: null,
  scorecard: null,
  balls: [], // newest first
  lastSeq: 0,
  openOver: 1,
  innings: 1,
  splits: { over: 1, innings: 1, total: 0, counts: { '0-5': 0, '6-10': 0, '11+': 0 }, percentages: { '0-5': 0, '6-10': 0, '11+': 0 } },
  leaderboard: [],
  userEntry: null,
  chatMessages: [],
  myPredictions: [],
  summaries: [],
  latestSummary: null,
  connectionState: 'connecting', // 'connected' | 'connecting' | 'reconnecting' | 'offline'
  flashEvent: null, // { type: 'six' | 'four' | 'wicket', seq }
  lastScoredBanner: null,
  announcement: '',

  setMatchId: (matchId) =>
    set({
      matchId,
      match: null,
      scorecard: null,
      balls: [],
      lastSeq: 0,
      chatMessages: [],
      summaries: [],
      latestSummary: null,
      flashEvent: null,
    }),

  hydrateSnapshot: (data) => {
    const recent = Array.isArray(data.recentBalls) ? data.recentBalls : [];
    const maxSeq = Math.max(
      data.match?.lastSeq || 0,
      recent.reduce((m, b) => Math.max(m, b.seq || 0), 0)
    );
    set({
      match: data.match || null,
      scorecard: data.scorecard || null,
      balls: recent,
      lastSeq: maxSeq,
      openOver: data.match?.openOver || 1,
      innings: data.match?.innings || 1,
      splits: data.splits || get().splits,
      summaries: data.summaries || [],
    });
  },

  setConnectionState: (connectionState) => set({ connectionState }),

  applyBallEvent: (payload) => {
    const { ball, seq, scorecard, openOver, innings, matchId } = payload;
    if (!ball || typeof seq !== 'number') return { gap: false };

    const state = get();
    if (matchId && state.matchId && matchId !== state.matchId) {
      return { gap: false };
    }
    // Duplicate suppression
    if (state.balls.some((b) => b.seq === seq)) {
      if (scorecard) set({ scorecard });
      return { gap: false };
    }

    const gap = state.lastSeq > 0 && seq > state.lastSeq + 1;
    const prevCycle = state.scorecard?.cycle;
    const newCycle = payload.cycle ?? ball.cycle ?? scorecard?.cycle;
    const isCycleReset = prevCycle && newCycle && newCycle > prevCycle;

    const nextBalls = isCycleReset
      ? [ball]
      : [ball, ...state.balls].slice(0, MAX_FEED_BALLS);
    const nextSeq = Math.max(state.lastSeq, seq);

    let flashEvent = null;
    if (ball.wicket) {
      flashEvent = { type: 'wicket', seq };
    } else if (ball.runsBat === 6) {
      flashEvent = { type: 'six', seq };
    } else if (ball.runsBat === 4) {
      flashEvent = { type: 'four', seq };
    }

    const ann = scorecard
      ? `${scorecard.battingTeam} ${scorecard.runs} for ${scorecard.wickets} in ${scorecard.overs} overs. ${ball.label}.`
      : `Delivery ${ball.label}`;

    set({
      balls: nextBalls,
      lastSeq: nextSeq,
      ...(isCycleReset ? { summaries: [], latestSummary: null, myPredictions: [] } : {}),
      ...(scorecard ? { scorecard } : {}),
      ...(openOver !== undefined ? { openOver } : {}),
      ...(innings !== undefined ? { innings } : {}),
      ...(flashEvent ? { flashEvent } : {}),
      announcement: ann,
    });

    if (flashEvent) {
      setTimeout(() => {
        if (get().flashEvent?.seq === seq) {
          set({ flashEvent: null });
        }
      }, 900);
    }

    return { gap, prevSeq: state.lastSeq };
  },

  applyCommentary: (seq, commentary) => {
    set((state) => ({
      balls: state.balls.map((b) => (b.seq === seq ? { ...b, commentary } : b)),
    }));
  },

  setLeaderboard: (leaderboard, userEntry) =>
    set((state) => ({
      leaderboard,
      userEntry: userEntry !== undefined ? userEntry : state.userEntry,
    })),

  setSplits: (splits) => set({ splits }),

  setLastScoredBanner: (banner) => {
    set({ lastScoredBanner: banner });
    if (banner) {
      setTimeout(() => {
        if (get().lastScoredBanner === banner) {
          set({ lastScoredBanner: null });
        }
      }, 6000);
    }
  },

  setChatMessages: (messages) => set({ chatMessages: messages }),

  addChatMessage: (message) => {
    set((state) => {
      if (state.chatMessages.some((m) => m.id === message.id)) return state;
      return { chatMessages: [...state.chatMessages, message].slice(-100) };
    });
  },

  setMyPredictions: (predictions) => set({ myPredictions: predictions }),

  upsertMyPrediction: (pred) => {
    set((state) => ({
      myPredictions: [pred, ...state.myPredictions.filter((p) => p.id !== pred.id)],
    }));
  },

  addInningsSummary: (summary) => {
    set((state) => {
      const exists = state.summaries.some(
        (s) => s.innings === summary.innings && s.cycle === summary.cycle
      );
      return {
        summaries: exists ? state.summaries : [...state.summaries, summary],
        latestSummary: summary,
      };
    });
  },

  clearLatestSummary: () => set({ latestSummary: null }),
}));
