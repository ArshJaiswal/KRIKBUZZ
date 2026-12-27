/**
 * 50-client WebSocket load & reconnect-replay verification test for Krikbuzz Live.
 * Usage:
 *   npm run load
 *   WS_URL=wss://your-api-domain/ws npm run load
 */
import WebSocket from '../server/node_modules/ws/index.js';

const WS_BASE = process.env.WS_URL || 'ws://localhost:4000/ws';
const MATCH_ID = process.env.MATCH_ID || 'demo';
const CLIENT_COUNT = Number(process.env.CLIENTS || 50);
const DURATION_MS = Number(process.env.DURATION_MS || 12_000);

const clients = [];
const ballTimes = new Map(); // seq -> [timestamps]
const e2eLatencies = [];
const stats = {
  connected: 0,
  errors: 0,
  totalBalls: 0,
};

console.log(`[load] Opening ${CLIENT_COUNT} WebSocket clients to ${WS_BASE}?matchId=${MATCH_ID} ...`);

for (let i = 0; i < CLIENT_COUNT; i++) {
  const ws = new WebSocket(`${WS_BASE}?matchId=${MATCH_ID}`);
  clients.push(ws);

  ws.on('open', () => {
    stats.connected += 1;
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball') {
        stats.totalBalls += 1;
        const now = Date.now();
        if (!ballTimes.has(msg.seq)) ballTimes.set(msg.seq, []);
        ballTimes.get(msg.seq).push(now);

        if (msg.ball?.createdAt) {
          const pubTs = Date.parse(msg.ball.createdAt);
          if (Number.isFinite(pubTs) && now >= pubTs) {
            e2eLatencies.push(now - pubTs);
          }
        }
      }
    } catch {
      // ignore
    }
  });

  ws.on('error', () => {
    stats.errors += 1;
  });
}

async function runReplayTest(lastSeq) {
  return new Promise((resolve) => {
    const replaySince = Math.max(0, lastSeq - 3);
    const seen = [];
    const ws = new WebSocket(`${WS_BASE}?matchId=${MATCH_ID}&since=${replaySince}`);
    const timeout = setTimeout(() => {
      ws.close();
      resolve({ ok: false, reason: 'Replay timed out', seen });
    }, 5000);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'ball') {
          seen.push(msg.seq);
        }
        if (msg.type === 'replay_complete') {
          clearTimeout(timeout);
          ws.close();
          const unique = new Set(seen);
          const noDupes = unique.size === seen.length;
          let strictlyOrdered = true;
          for (let i = 1; i < seen.length; i++) {
            if (seen[i] !== seen[i - 1] + 1) strictlyOrdered = false;
          }
          resolve({
            ok: seen.length >= 1 && noDupes && strictlyOrdered && seen[0] === replaySince + 1,
            since: replaySince,
            seen,
            noDupes,
            strictlyOrdered,
          });
        }
      } catch {
        // ignore
      }
    });

    ws.on('error', () => {
      clearTimeout(timeout);
      resolve({ ok: false, reason: 'WebSocket error', seen });
    });
  });
}

setTimeout(async () => {
  console.log('\n[load] ===== FAN-OUT RESULTS =====');
  console.log(`Connected clients : ${stats.connected}/${CLIENT_COUNT}`);
  console.log(`Errors            : ${stats.errors}`);
  console.log(`Unique seqs seen  : ${ballTimes.size}`);
  console.log(`Total ball frames : ${stats.totalBalls}`);

  let maxSpreadMs = 0;
  let fullDeliverySeqs = 0;
  let highestSeq = 0;

  for (const [seq, times] of ballTimes.entries()) {
    if (seq > highestSeq) highestSeq = seq;
    if (times.length === CLIENT_COUNT) {
      fullDeliverySeqs += 1;
      const spread = Math.max(...times) - Math.min(...times);
      if (spread > maxSpreadMs) maxSpreadMs = spread;
      console.log(`  seq #${seq}: delivered to ${times.length}/${CLIENT_COUNT} clients in ${spread}ms spread`);
    }
  }

  const maxE2eMs = e2eLatencies.length > 0 ? Math.max(...e2eLatencies) : 0;
  const avgE2eMs =
    e2eLatencies.length > 0
      ? Math.round(e2eLatencies.reduce((a, b) => a + b, 0) / e2eLatencies.length)
      : 0;

  console.log(`Seqs reaching all : ${fullDeliverySeqs}`);
  console.log(`Max fan-out spread: ${maxSpreadMs}ms (target < 1000ms)`);
  if (e2eLatencies.length > 0) {
    console.log(`Publish->recv avg : ${avgE2eMs}ms | max: ${maxE2eMs}ms`);
  }

  for (const ws of clients) {
    try {
      ws.close();
    } catch {
      // ignore
    }
  }

  // Reconnect replay check (no gaps, no duplicates, strict order)
  const replay = highestSeq > 3 ? await runReplayTest(highestSeq) : { ok: false, reason: 'Not enough balls' };
  console.log('\n[load] ===== RECONNECT REPLAY =====');
  if (replay.ok) {
    console.log(`Replay since #${replay.since}: [${replay.seen.join(', ')}] (no gaps, no duplicates)`);
  } else {
    console.log(`Replay check issue:`, replay);
  }

  const pass =
    stats.connected === CLIENT_COUNT &&
    stats.errors === 0 &&
    fullDeliverySeqs >= 1 &&
    maxSpreadMs < 1000 &&
    replay.ok;
  console.log(`\nStatus            : ${pass ? 'PASS' : 'CHECK WARNINGS'}`);
  process.exit(pass ? 0 : 1);
}, DURATION_MS);
