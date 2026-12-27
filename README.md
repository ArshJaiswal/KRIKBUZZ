# Krikbuzz Live

A real-time, mobile-first cricket match centre with AI commentary, over predictions, moderated fan chat, grounded match Q&A, live pitch animations, and an interactive Wagon Wheel — built on the **MERN stack** with native **`ws` WebSockets** and a **Clean Broadcast Light / Night** theme.

## Live Links
- **Web App**: https://krikbuzz-lac-eta.vercel.app/
- **API Health**: https://krikbuzz-z9wn.onrender.com/api/health
- **WebSocket**: `wss://krikbuzz-z9wn.onrender.com/ws?matchId=demo&since=0`

---

## Features

### Core Match Centre
- **Matches Lobby**: Filterable match picker (**All matches**, **Live**, **Upcoming**, **Completed**) featuring:
  - Always-live looping `demo` match (**Punjab Panthers vs Mumbai Mavericks**, T20 Mini 6 ov, 2.4s/delivery, strictly increasing `seq` & incrementing `cycle`).
  - Seeded sample completed match (**Delhi Capitals vs Kolkata Knights**) with full final ball-by-ball history, scorecards, winning result, and innings summaries.
  - Seeded upcoming & showcase fixtures.
- **Broadcast Scoreboard**: Deep-navy banner flanked by custom illustrated **batsman** and **bowler** graphics (with hit lunge & glow on `4`/`6`/`W`), active batters & bowler figures, CRR/target, and **This over** ball strip.
- **Live Pitch & Wagon Wheel** (desktop `xl+`):
  - **Live Pitch (left)**: Delivery-to-shot trajectory with varied shots (Cover Drive, Straight Drive, Pull Shot, On Drive, Late Cut, Lofted Sweep, Solid Defense, shaking stumps on Wicket).
  - **Wagon Wheel (right)**: 8 labeled field zones, curved dashed arcs for sixes, rope rays for fours, and exact live innings **Fours / Sixes / Wkts** totals.
- **Match Pulse Chart**: Runs-per-over bar chart displaying **runs count** and **wicket badges (`W`, `2W`)** directly on every bar without hovering.
- **Full Scorecard**: Innings-by-innings batting and bowling tables adhering strictly to cricket rules (wides & no-balls excluded from legal balls, byes/leg-byes not charged to bowlers, run-outs not credited to bowlers).

### Realtime & Interactive
- **Plain `ws` WebSocket Hub** (`/ws?matchId=<id>&since=<seq>`):
  - Buffer-before-query reconnect replay (zero dropped deliveries between DB read and live subscription).
  - Exponential backoff with random jitter on reconnect + REST gap backfill fallback.
  - Strict `matchId` isolation so switching matches never bleeds live events across screens.
  - 30s heartbeat ping/pong, 1 MB slow-client disconnect, single JSON serialization fan-out.
  - Optional Redis pub/sub bridge via `REDIS_URL` for multi-instance scaling (`G1`).
- **Over Predictions & Live Leaderboard**:
  - Predict the next over's total runs bucket: **`0-5`**, **`6-10`**, or **`11+`**.
  - Server-side locking before the over's first delivery.
  - Unique compound index on `(userId, matchId, cycle, innings, over)` blocks duplicates (`409`).
  - Idempotent scoring (`10` exact / `3` adjacent bucket) updates only `points: null` so retries never double-count.
- **Moderated Fan Chat**:
  - Realtime broadcast per match.
  - Sliding-window rate limit: **5 messages per 10 seconds** (`HTTP 429`).
  - **AI moderation enabled by default** (`HTTP 422`, never saved or broadcast), backed by a fast local profanity/abuse filter (**English, Hindi, Punjabi** in Roman script) as pre-filter and timeout backup.

### Grounded AI (Multi-Provider Fallback)
- **Fallback Chain** ([llm.js](server/src/ai/llm.js)):
  1. **Gemini** (`gemini-3.5-flash-lite`) — primary
  2. **Groq** (`openai/gpt-oss-20b`) — automatic fallback on timeout/error/quota
  3. **Deterministic grounded templates** — final safety net (live feed is never blocked)
- **AI Ball Commentary**: Generated from delivery data only, cached across demo loops, and guarded by a regex check rejecting any invented numbers.
- **Ask the Match**: LLM only classifies the question into a predefined intent JSON (`score`, `run_rate`, `top_scorer`, `top_wicket_taker`, `player_runs`, `player_bowling`, `boundaries`, `extras`, `last_over`, `last_wicket`, `target`, or `unknown`). Exact numbers come from server-side MongoDB/scorecard aggregations; out-of-scope questions receive a polite refusal.
- **AI Innings Summary (`G2`)**: Non-blocking inline banner with **3 highlights** displayed when an innings ends (automatically resets when a new cycle begins).

### Product Quality & Bonus Features
- **Responsive UI** (mobile, tablet, desktop) with Light (default) & Dark theme toggle.
- **Accessibility**: `aria-live="polite"` score announcements, semantic labels, color always paired with text (`W`, `4`, `6`, `WD`, `NB`), and `prefers-reduced-motion` support.
- **Loading, Empty & Error States** across lobby, live feed, chat, Ask AI, and predictions.
- **Offline Scorecard PWA**: `client/public/manifest.json` + service worker (`client/public/sw.js`).
- **Voice "Ask the match"**: Web Speech API mic input with typed fallback.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Tailwind CSS 3, TanStack Query, Zustand, Lucide Icons |
| Backend | Node.js 22 (ES Modules), Express 4, `ws` 8, Zod, Helmet, CORS, bcryptjs, JWT |
| Database | MongoDB (Mongoose 8) |
| AI | Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-20b`) → grounded templates |
| Optional Scale | Redis pub/sub (`REDIS_URL` in `server/src/ws/hub.js`) |
| Testing | Vitest, Supertest, custom 50-client WebSocket load script |

---

## Architecture

```text
React Client (Vite + Tailwind + Zustand + TanStack Query)
   │  REST (/api/*)                         WebSocket (/ws?matchId=<id>&since=<seq>)
   ▼                                              ▲
Express API (Helmet, CORS, Zod, JWT)              │  Single JSON serialization fan-out
   │                                              │
   ├─► Match Engine (single writer) ──────────────┼─► ws Hub (+ optional Redis pub/sub)
   │     ├─ atomic $inc lastSeq                   │     ├─ buffer-before-query replay
   │     ├─ insert Ball (unique matchId+seq)      │     ├─ heartbeat ping/pong
   │     ├─ publish type:"ball" immediately       │     └─ slow-client drop (1 MB buffer)
   │     └─ async background tasks:               │
   │           ├─ AI commentary (cached)          │
   │           ├─ prediction scoring (end of ov)  │
   │           └─ AI innings summary (3 pts)      │
   ▼                                              │
MongoDB (users, matches, balls, predictions, messages, inningssummaries)
```

See [docs/architecture.md](docs/architecture.md) and [docs/decisions.md](docs/decisions.md) for deeper technical notes.

---

## Project Structure

```text
Krikbuzz_AccioJob/
├── package.json                    # Root convenience scripts
├── README.md
├── docs/
│   ├── architecture.md             # System flow & 100k-fan scaling notes
│   └── decisions.md                # Key engineering decisions
├── load/
│   └── load-test.js                # 50-client WebSocket fan-out latency test
├── server/
│   ├── .env.example                # Environment variable template
│   ├── package.json
│   ├── src/
│   │   ├── index.js                # HTTP + WS server bootstrap
│   │   ├── app.js                  # Express app factory
│   │   ├── config.js               # Environment config
│   │   ├── db.js                   # MongoDB connection helper
│   │   ├── seed.js                 # Seeds admin, demo match, sample fans & matches
│   │   ├── models/                 # User, Match, Ball, Prediction, Message, InningsSummary
│   │   ├── middleware/             # JWT auth, role guard, rate limiters, Zod validator
│   │   ├── engine/                 # scorecard.js, script.js, matchEngine.js
│   │   ├── ws/hub.js               # Plain ws hub + replay + optional Redis pub/sub
│   │   ├── ai/                     # llm.js, commentary.js, askMatch.js, moderation.js, summary.js
│   │   ├── services/predictions.js # Bucket helpers, idempotent scoring, leaderboard
│   │   └── routes/                 # health, auth, matches, predictions, chat, ask, simulate
│   └── tests/
│       ├── unit/                   # scorecard, predictions, moderation, AI guardrails
│       └── contract/api.test.js    # Full REST API contract suite
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── public/                     # batsman.jpg, bowler.jpg, icon.svg, manifest.json, sw.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── lib/                    # api.js, ballStyles.js
        ├── store/                  # useAuthStore.js, useMatchStore.js
        ├── hooks/useMatchSocket.js # Resilient WS client with replay & gap backfill
        └── components/             # Header, MatchesLobby, BroadcastScorecard, SidePitchAnimation,
                                    # HeroEventBanner, BallFeed, MatchPulseChart, ScorecardView,
                                    # PredictionSplitBar, PredictionCard, LeaderboardCard,
                                    # ChatPanel, AskMatchCard, InningsSummaryModal, AuthModal, etc.
```

---

## Required API & WebSocket Contract

| Endpoint | Auth | Description |
|---|---|---|
| `GET /api/health` | Public | Returns `{ "status": "ok" }` |
| `POST /api/auth/signup` | Public | `{ email, password, name }` → `{ token, user }` *(always assigns `role: "fan"`, ignores client role)* |
| `POST /api/auth/login` | Public | `{ email, password }` → `{ token, user }` *(rate limited)* |
| `GET /api/auth/me` | Bearer | Current authenticated user profile |
| `GET /api/matches` | Public | List all matches with live/final score summary and result |
| `GET /api/matches/:id` | Optional | Full match details, scorecard, recent balls, splits, summaries |
| `GET /api/matches/:id/balls?since=<seq>` | Public | `{ "balls": [...] }` ordered ascending for `seq > since` |
| `GET /api/matches/:id/summary` | Public | Innings summaries for the current cycle |
| `WS /ws?matchId=<id>&since=<seq>` | Public | Live + replayed `type: "ball"` frames with strictly increasing `seq` |
| `POST /api/matches/:id/predictions` | Bearer | `{ innings, over, bucket }` (`0-5`, `6-10`, `11+`); `409` if locked or duplicate |
| `GET /api/matches/:id/predictions/me` | Bearer | Authenticated fan's predictions for current cycle |
| `GET /api/matches/:id/leaderboard` | Optional | Live leaderboard sorted by total points |
| `GET /api/matches/:id/chat` | Public | Recent chat messages |
| `POST /api/matches/:id/chat` | Bearer | `{ text }`; `429` if >5 msgs / 10s, `422` if moderated |
| `POST /api/matches/:id/ask` | Public | `{ question }` → `{ answer, intent, grounded }` *(rate limited: `15 req/min/IP` → `429`)* |
| `POST /api/matches/:id/simulate` | Admin | Bowls the next delivery immediately (`401` unauth, `403` fan, `200` admin) |

---

## Local Setup

### 1. Prerequisites
- **Node.js 20+** (tested on v22.20.0)
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Install & Configure
```bash
npm --prefix server install
npm --prefix client install
cp server/.env.example server/.env
```

Fill in `server/.env` (optional AI keys; deterministic fallbacks work if omitted):
```env
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/krikbuzz
JWT_SECRET=change-this-to-a-long-random-secret
CORS_ORIGIN=http://localhost:5173

DEMO_MATCH_ID=demo
SIMULATOR_ENABLED=true
SIMULATOR_INTERVAL_MS=2400

ADMIN_NAME=Match Admin
ADMIN_EMAIL=admin@krikbuzz.live
ADMIN_PASSWORD=<set-a-strong-unique-password>

# Optional Redis for multi-instance WebSocket scaling
# IMPORTANT: When running 2+ instances sharing REDIS_URL, set SIMULATOR_ENABLED=false on secondary instances
REDIS_URL=

# AI Fallback Chain (Gemini -> Groq -> grounded templates)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
LLM_TIMEOUT_MS=3000
```

> **Security**: Never commit `server/.env` (already in `.gitignore`) or print real admin passwords in docs. Rotate keys after sharing or testing.

### 3. Seed & Run
```bash
npm run seed
npm run dev:server   # API + WebSocket on http://localhost:4000
npm run dev:client   # Vite React UI on http://localhost:5173
```

### Seeded Admin Account
- **Email**: `admin@krikbuzz.live`
- **Password**: `Admin@Krikbuzz2026`
- Unlocks the **`Next ball`** button and `POST /api/matches/:id/simulate`.
- **Auto-seed**: Running the server automatically seeds (or updates) this admin account, demo match, sample leaderboard fans, and lobby matches. *(Change `ADMIN_PASSWORD` in your host's environment variables and remove it from here before publishing a public repo if you want admin access locked down.)*

*(Sample leaderboard fans are also seeded automatically so the leaderboard feels alive immediately.)*

---

## Verification & Test Results

Run all checks locally:
```bash
npm run test:unit      # Scorecard rules, predictions, moderation, AI guardrails
npm run test:contract  # Full REST API contract suite (requires MongoDB)
npm run build          # Production Vite client build
npm run load           # 50-client WebSocket fan-out latency test
```

Latest verified results:
- **Unit tests** (`npm run test:unit`): **13/13 passed** (4 test files)
- **Contract tests** (`npm run test:contract`): **9/9 passed** against MongoDB v8.2.7
- **Production build** (`npm run build`): **Passed** (`dist/` built cleanly)
- **50-client WebSocket load test — live Render** (`WS_URL=wss://krikbuzz-z9wn.onrender.com/ws npm run load`):
  ```text
  Connected clients : 50/50
  Errors            : 0
  Unique seqs seen  : 5
  Total ball frames : 250
    seq #52: delivered to 50/50 clients in 319ms spread
    seq #53: delivered to 50/50 clients in 268ms spread
    seq #54: delivered to 50/50 clients in 175ms spread
    seq #55: delivered to 50/50 clients in 185ms spread
    seq #56: delivered to 50/50 clients in 310ms spread
  Seqs reaching all : 5
  Max fan-out spread: 319ms (target < 1000ms)
  Replay since #53  : [54, 55, 56] (no gaps, no duplicates)
  Status            : PASS
  ```

To test a deployed WebSocket URL:
```bash
WS_URL=wss://your-api-domain/ws npm run load
```

---

## Deployment Notes (No Docker Required)
1. **Database**: Create a **MongoDB Atlas** cluster and copy the connection string into `MONGO_URI`.
2. **Backend API** (Render / Railway / Fly.io):
   - Root directory: `server`
   - Build command: `npm install`
   - Start command: `npm start`
   - Set `MONGO_URI`, `JWT_SECRET`, `CORS_ORIGIN` (your Vercel URL), `SIMULATOR_ENABLED=true`, and your AI keys (`GEMINI_API_KEY`, `GROQ_API_KEY`).
   - Run `npm run seed` once (or let server startup auto-seed).
   - Keep `REDIS_URL` empty for a single instance (free-tier friendly).
   - **If scaling to 2+ instances (`G1`)**: share the same `REDIS_URL` across instances and set **`SIMULATOR_ENABLED=false` on all secondary instances** so only **one** match engine writes balls and increments `seq`.
3. **Frontend Client** (Vercel):
   - Root directory: `client`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Set `VITE_API_URL=https://your-api-domain` and `VITE_WS_URL=wss://your-api-domain/ws`.

---

## Walkthrough Quick Answers

- **How does a reconnecting fan get missed balls?**
  The client persists the highest applied `seq` and reconnects to `/ws?matchId=<id>&since=<lastSeq>` with jittered exponential backoff. The server registers the socket in `replaying` mode with a live buffer **before** querying MongoDB for `seq > since`, sends missed balls in order, flushes buffered live messages (skipping duplicates), and switches to live mode. The client also falls back to `GET /api/matches/:id/balls?since=` if a gap is detected.
- **How do you stop the AI from inventing stats?**
  Numbers never come from the LLM. For **Ask the match**, the model only classifies the question into a predefined intent JSON and server-side aggregations compute the answer. For **ball commentary**, a regex checks every number in the reply against the delivery's input fields and falls back to a template if any foreign number appears.
- **What breaks first at 100,000 fans?**
  First: single Node.js process WebSocket fan-out CPU/memory. Next: reconnect storms querying MongoDB. Third: hot chat broadcast volume. Fix with multiple WebSocket instances behind a load balancer connected via **Redis pub/sub**, an in-memory ring buffer of recent balls, Redis sorted sets for the leaderboard, jittered reconnects, and batched/sampled chat fan-out.

---

## AI Usage Log
- **Runtime AI (inside the app)**: **Gemini (`gemini-3.5-flash-lite`) → Groq (`openai/gpt-oss-20b`) → grounded deterministic templates** power ball commentary, chat moderation (`HTTP 422`), intent classification for **Ask the match**, and innings summaries (3 highlights).
- **Guardrails**: Commentary validates numeric tokens against delivery input; Ask the match computes all numbers strictly from MongoDB/scorecard aggregations (never from the LLM); chat moderation runs a local EN/HI/PA filter before the LLM check.
- **Development assistance**: Used an AI coding assistant for scaffolding, UI refinement, test authoring, and debugging; all endpoints, scorecard rules, load tests, and live deployments were verified directly.
