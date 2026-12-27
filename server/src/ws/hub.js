import { WebSocketServer, WebSocket } from 'ws';
import { createClient } from 'redis';
import { Ball } from '../models/Ball.js';
import { config } from '../config.js';

const MAX_BUFFERED_BYTES = 1 * 1024 * 1024; // 1 MB slow-client threshold
const HEARTBEAT_INTERVAL_MS = 30_000;
const REDIS_CHANNEL = 'krikbuzz:match:events';

/**
 * Plain WebSocket hub built on `ws`.
 * Endpoint: /ws?matchId=<id>&since=<seq>
 *
 * Reconnect replay guarantees:
 * 1. Register socket in `replaying` state with a live buffer BEFORE querying DB.
 * 2. Read all balls with seq > since ordered ascending.
 * 3. Send replayed balls in order and track highest sent seq.
 * 4. Flush buffered live messages, skipping any ball whose seq <= lastSentSeq.
 * 5. Switch socket to `live` mode.
 */
export class MatchWebSocketHub {
  constructor() {
    this.wss = null;
    this.rooms = new Map(); // matchId -> Set<ClientState>
    this.heartbeatTimer = null;
    this.redisPub = null;
    this.redisSub = null;
    this.redisEnabled = false;
  }

  async initRedis() {
    if (!config.redisUrl) return;
    try {
      this.redisPub = createClient({ url: config.redisUrl });
      this.redisSub = this.redisPub.duplicate();

      this.redisPub.on('error', (err) => console.warn('[ws/redis pub]', err.message));
      this.redisSub.on('error', (err) => console.warn('[ws/redis sub]', err.message));

      await Promise.all([this.redisPub.connect(), this.redisSub.connect()]);
      await this.redisSub.subscribe(REDIS_CHANNEL, (raw) => {
        try {
          const { matchId, payload, originInstance } = JSON.parse(raw);
          if (originInstance === config.instanceId) return; // already fanned out locally
          this.fanOutLocal(matchId, payload);
        } catch (err) {
          console.warn('[ws/redis] Invalid pub/sub message:', err.message);
        }
      });
      this.redisEnabled = true;
      console.log(`[ws] Redis pub/sub connected (${config.instanceId})`);
    } catch (err) {
      console.warn('[ws] Redis unavailable, continuing single-instance:', err.message);
      this.redisEnabled = false;
    }
  }

  attach(server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws, req) => {
      this.handleConnection(ws, req).catch((err) => {
        console.error('[ws] Connection setup error:', err.message);
        try {
          ws.close(1011, 'Internal server error');
        } catch {
          // ignore
        }
      });
    });

    // Heartbeat to detect dropped connections
    this.heartbeatTimer = setInterval(() => {
      if (!this.wss) return;
      for (const ws of this.wss.clients) {
        if (ws.isAlive === false) {
          ws.terminate();
          continue;
        }
        ws.isAlive = false;
        try {
          ws.ping();
        } catch {
          ws.terminate();
        }
      }
    }, HEARTBEAT_INTERVAL_MS);

    return this.wss;
  }

  async handleConnection(ws, req) {
    const url = new URL(req.url || '/ws', 'http://localhost');
    const matchId = url.searchParams.get('matchId') || config.demoMatchId;
    const sinceParam = url.searchParams.get('since');
    const hasSince = sinceParam !== null && sinceParam !== '' && Number.isFinite(Number(sinceParam));
    const sinceSeq = hasSince ? Math.max(0, Math.floor(Number(sinceParam))) : null;

    ws.isAlive = true;
    ws.on('pong', () => {
      ws.isAlive = true;
    });

    const client = {
      ws,
      matchId,
      replaying: hasSince,
      buffer: [],
      lastSentSeq: sinceSeq ?? 0,
    };

    // Step 1: Register socket first so no live ball can slip through the DB query window
    if (!this.rooms.has(matchId)) {
      this.rooms.set(matchId, new Set());
    }
    this.rooms.get(matchId).add(client);

    ws.on('close', () => {
      this.removeClient(client);
    });
    ws.on('error', () => {
      this.removeClient(client);
    });

    // Acknowledge connection
    this.safeSend(
      client,
      JSON.stringify({
        type: 'connected',
        matchId,
        since: sinceSeq,
        instanceId: config.instanceId,
      })
    );

    if (hasSince) {
      // Step 2: Query DB for missed balls with seq > since
      const missedBalls = await Ball.find({
        matchId,
        seq: { $gt: sinceSeq },
      })
        .sort({ seq: 1 })
        .limit(500)
        .lean();

      // Step 3: Send missed balls in order
      for (const b of missedBalls) {
        if (ws.readyState !== WebSocket.OPEN) break;
        const msg = JSON.stringify({
          type: 'ball',
          seq: b.seq,
          matchId: b.matchId,
          cycle: b.cycle,
          ball: b,
          replayed: true,
        });
        this.safeSend(client, msg);
        if (b.seq > client.lastSentSeq) {
          client.lastSentSeq = b.seq;
        }
      }

      // Step 4: Flush buffered live messages, skipping duplicates
      while (client.buffer.length > 0 && ws.readyState === WebSocket.OPEN) {
        const entry = client.buffer.shift();
        if (entry.type === 'ball' && typeof entry.seq === 'number' && entry.seq <= client.lastSentSeq) {
          continue;
        }
        this.safeSend(client, entry.raw);
        if (entry.type === 'ball' && typeof entry.seq === 'number' && entry.seq > client.lastSentSeq) {
          client.lastSentSeq = entry.seq;
        }
      }

      // Step 5: Switch to live mode
      client.replaying = false;
      this.safeSend(
        client,
        JSON.stringify({
          type: 'replay_complete',
          matchId,
          lastSeq: client.lastSentSeq,
        })
      );
    }
  }

  removeClient(client) {
    const room = this.rooms.get(client.matchId);
    if (!room) return;
    room.delete(client);
    if (room.size === 0) {
      this.rooms.delete(client.matchId);
    }
  }

  safeSend(client, raw) {
    const { ws } = client;
    if (ws.readyState !== WebSocket.OPEN) return;
    if (ws.bufferedAmount > MAX_BUFFERED_BYTES) {
      console.warn(`[ws] Dropping slow client on match "${client.matchId}"`);
      this.removeClient(client);
      ws.terminate();
      return;
    }
    try {
      ws.send(raw);
    } catch {
      this.removeClient(client);
    }
  }

  /**
   * Publish an event to all fans of a match (local + Redis pub/sub if enabled).
   */
  publish(matchId, payload) {
    // Fan out locally immediately for sub-second latency
    this.fanOutLocal(matchId, payload);

    if (this.redisEnabled && this.redisPub) {
      this.redisPub
        .publish(
          REDIS_CHANNEL,
          JSON.stringify({ matchId, payload, originInstance: config.instanceId })
        )
        .catch((err) => console.warn('[ws/redis] publish error:', err.message));
    }
  }

  /**
   * Serialize once and send to every connected client in the room.
   */
  fanOutLocal(matchId, payload) {
    const room = this.rooms.get(matchId);
    if (!room || room.size === 0) return;

    const raw = JSON.stringify(payload);
    for (const client of room) {
      if (client.replaying) {
        client.buffer.push({ type: payload.type, seq: payload.seq, raw });
        // Prevent unbounded buffer during a huge replay
        if (client.buffer.length > 200) {
          client.buffer.shift();
        }
        continue;
      }
      if (payload.type === 'ball' && typeof payload.seq === 'number') {
        client.lastSentSeq = Math.max(client.lastSentSeq, payload.seq);
      }
      this.safeSend(client, raw);
    }
  }

  getClientCount(matchId) {
    if (matchId) return this.rooms.get(matchId)?.size || 0;
    let total = 0;
    for (const room of this.rooms.values()) total += room.size;
    return total;
  }

  async close() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.wss) {
      await new Promise((resolve) => this.wss.close(resolve));
      this.wss = null;
    }
    if (this.redisSub) {
      await this.redisSub.quit().catch(() => {});
      this.redisSub = null;
    }
    if (this.redisPub) {
      await this.redisPub.quit().catch(() => {});
      this.redisPub = null;
    }
  }
}
