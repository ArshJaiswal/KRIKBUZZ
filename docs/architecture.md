# Krikbuzz Live — Architecture

```text
React Client (Vite + Tailwind + TanStack Query + Zustand)
   │  REST (/api/*)                         WebSocket (/ws?matchId=<id>&since=<seq>)
   ▼                                              ▲
Express API (Helmet, CORS, Zod, JWT)              │  Single JSON serialization fan-out
   │                                              │
   ├─► Match Engine (single writer) ──────────────┼─► ws Hub (+ optional Redis pub/sub)
   │     ├─ atomic $inc lastSeq                   │     ├─ buffer-before-query replay
   │     ├─ insert Ball (unique matchId+seq)      │     ├─ heartbeat ping/pong (30s)
   │     ├─ cycle wrap resets target + summaries  │     └─ slow-client drop (1 MB buffer)
   │     ├─ publish type:"ball" immediately       │
   │     └─ async background tasks:               │
   │           ├─ AI commentary (cached)          │
   │           ├─ prediction scoring (end of ov)  │
   │           └─ AI innings summary (3 pts)      │
   ▼                                              │
MongoDB (users, matches, balls, predictions, messages, inningssummaries)
```

## Client Structure
- **Matches Lobby** (`MatchesLobby.jsx`): Entry screen filtering matches across **All**, **Live**, **Upcoming**, and **Completed** via `GET /api/matches`.
- **Single-Focus Match Centre** (`App.jsx`): Centered deep-navy `BroadcastScorecard` flanked by sticky **Live Pitch** (`LeftPitchAnimation`) and **Wagon Wheel** (`RightWagonWheel`) panels on desktop (`xl+`), with underline tabs for **Commentary**, **Scorecard**, **Predict**, **Chat**, **Ask AI**, and **Leaders**.
- **Strict Match Isolation**: `useMatchSocket` only connects when a match is selected, ignores any frame whose `matchId` does not match the active match, and `useMatchStore.applyBallEvent` resets previous-cycle `balls`, `summaries`, `latestSummary`, and `myPredictions` whenever `cycle` increments.

## Key Flows

### 1. Reconnect Replay (`seq`)
1. Client tracks the highest applied `seq` and reconnects to `/ws?matchId=<id>&since=<lastSeq>` using exponential backoff with random jitter.
2. Server registers the socket in `replaying` mode with a live buffer **before** querying MongoDB.
3. Server queries `{ matchId, seq: { $gt: since } }` sorted ascending and sends every missed ball in order.
4. Server flushes the live buffer, skipping any ball with `seq <= lastSentSeq`.
5. Client suppresses duplicates and falls back to `GET /api/matches/:id/balls?since=` if a gap is detected.

### 2. Grounded AI & Multi-Provider Fallback
- **Provider Chain** (`server/src/ai/llm.js`):
  1. **Gemini** (`gemini-3.5-flash-lite`) — primary
  2. **Groq** (`openai/gpt-oss-20b`) — automatic fallback on timeout (3s) / error / quota
  3. **Deterministic templates** — final safety net so the live feed is never blocked
- **Commentary**: LLM receives only the single delivery JSON. A regex guardrail checks every numeric digit in the output against the ball's input numbers; if any foreign number appears, a grounded template line is used instead. Scripted deliveries are cached across loops.
- **Ask the Match**: Per-IP rate limited (`15 req/min` → `429`). LLM only classifies the question into a predefined intent JSON (`score`, `run_rate`, `top_scorer`, `top_wicket_taker`, `player_runs`, `player_bowling`, `boundaries`, `extras`, `last_over`, `last_wicket`, `target`, or `unknown`). Server-side MongoDB/scorecard aggregations compute exact numbers. Unknown intents receive a polite refusal.
- **Moderation**: **AI moderation is enabled by default** (`HTTP 422`, never saved or broadcast), with a fast local word filter (English, Hindi, Punjabi in Roman script) running first as pre-filter and fallback if AI providers time out.
- **Innings Summary (`G2`)**: Generated at the end of each innings with 3 grounded highlights and rendered as a non-blocking inline banner.

### 3. Verified Local Performance (50 Clients)
- Tested with `npm run load` (`load/load-test.js`) against `ws://localhost:4000/ws?matchId=demo`:
  - **Connected**: `50/50`, **Errors**: `0`
  - **Delivery**: `250/250` frames (`5` unique `seq`s across `50` clients)
  - **Fan-out spread**: **`3ms – 9ms`** (target `< 1000ms`)

### 4. Scaling to 100,000 Fans (Walkthrough)
What breaks first:
1. Single Node.js process WebSocket fan-out CPU/RAM.
2. Reconnect storms querying MongoDB after a network blip.
3. Hot chat broadcast volume.

Mitigations:
- Multiple WebSocket instances behind a load balancer connected via **Redis pub/sub** (`REDIS_URL` supported in `server/src/ws/hub.js`; no Docker required). Set **`SIMULATOR_ENABLED=false`** on secondary instances so only one writer produces deliveries.
- In-memory ring buffer of the last ~200 balls for zero-DB replays on short disconnects.
- Redis sorted sets (`ZADD`) for O(log N) leaderboard reads.
- Sampled/batched chat fan-out and jittered exponential client reconnects.
