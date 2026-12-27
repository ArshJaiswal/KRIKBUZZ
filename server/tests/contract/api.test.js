import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../../src/db.js';
import { createApp } from '../../src/app.js';
import { MatchWebSocketHub } from '../../src/ws/hub.js';
import { MatchEngine } from '../../src/engine/matchEngine.js';
import { User } from '../../src/models/User.js';
import { Match } from '../../src/models/Match.js';
import { Ball } from '../../src/models/Ball.js';
import { Prediction } from '../../src/models/Prediction.js';
import { Message } from '../../src/models/Message.js';
import { resetRateLimits } from '../../src/middleware/rateLimit.js';

const TEST_MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/krikbuzz_test';

let app;
let hub;
let engine;
let fanToken;
let adminToken;
let dbAvailable = false;

describe('API Contract Tests', () => {
  beforeAll(async () => {
    try {
      await connectDB(TEST_MONGO_URI);
      dbAvailable = true;
    } catch {
      console.warn('[contract test] MongoDB not reachable, skipping DB-backed contract tests.');
      return;
    }

    await Promise.all([
      User.deleteMany({}),
      Match.deleteMany({}),
      Ball.deleteMany({}),
      Prediction.deleteMany({}),
      Message.deleteMany({}),
    ]);
    resetRateLimits();

    await Match.create({
      _id: 'demo',
      title: 'Test Match',
      status: 'live',
      cycle: 1,
      innings: 1,
      lastSeq: 0,
      scriptIndex: 0,
      currentOver: 0,
      openOver: 1,
      teams: [
        { name: 'Punjab Panthers', shortName: 'PP' },
        { name: 'Mumbai Mavericks', shortName: 'MM' },
      ],
      battingTeam: 'Punjab Panthers',
      bowlingTeam: 'Mumbai Mavericks',
    });

    const hash = await bcrypt.hash('AdminSecret123', 10);
    await User.create({
      name: 'Admin User',
      email: 'admin@test.live',
      passwordHash: hash,
      role: 'admin',
    });

    hub = new MatchWebSocketHub();
    engine = new MatchEngine(hub);
    app = createApp({ hub, engine });
  });

  afterAll(async () => {
    if (engine) engine.stop();
    if (hub) await hub.close();
    if (dbAvailable) {
      await Promise.all([
        User.deleteMany({}),
        Match.deleteMany({}),
        Ball.deleteMany({}),
        Prediction.deleteMany({}),
        Message.deleteMany({}),
      ]);
      await disconnectDB();
    }
  });

  it('GET /api/health returns { status: "ok" }', async () => {
    if (!dbAvailable) return;
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST /api/auth/signup creates a fan and ignores client-supplied role', async () => {
    if (!dbAvailable) return;
    const res = await request(app).post('/api/auth/signup').send({
      name: 'Test Fan',
      email: 'fan@test.live',
      password: 'Password123',
      role: 'admin', // MUST be ignored
    });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('fan');
    fanToken = res.body.token;
  });

  it('POST /api/auth/login returns token for admin', async () => {
    if (!dbAvailable) return;
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin@test.live',
      password: 'AdminSecret123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.role).toBe('admin');
    adminToken = res.body.token;
  });

  it('POST /api/matches/demo/simulate rejects unauth (401) and fan (403), allows admin (200)', async () => {
    if (!dbAvailable) return;
    const unauth = await request(app).post('/api/matches/demo/simulate');
    expect(unauth.status).toBe(401);

    const asFan = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${fanToken}`);
    expect(asFan.status).toBe(403);

    const asAdmin = await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.seq).toBe(1);
  });

  it('GET /api/matches and /api/matches/demo/balls?since= work properly', async () => {
    if (!dbAvailable) return;
    const matches = await request(app).get('/api/matches');
    expect(matches.status).toBe(200);
    expect(matches.body.matches.length).toBeGreaterThanOrEqual(1);

    await request(app)
      .post('/api/matches/demo/simulate')
      .set('Authorization', `Bearer ${adminToken}`);

    const since0 = await request(app).get('/api/matches/demo/balls?since=0');
    expect(since0.status).toBe(200);
    expect(since0.body.balls.length).toBe(2);

    const since1 = await request(app).get('/api/matches/demo/balls?since=1');
    expect(since1.status).toBe(200);
    expect(since1.body.balls.length).toBe(1);
    expect(since1.body.balls[0].seq).toBe(2);
  });

  it('POST /api/matches/demo/predictions enforces open over and blocks duplicates with 409', async () => {
    if (!dbAvailable) return;
    // After 2 balls of over 1, openOver is 2 (over 1 is locked)
    const locked = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 1, bucket: '6-10' });
    expect(locked.status).toBe(409);

    const ok = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 2, bucket: '6-10' });
    expect(ok.status).toBe(201);

    const dup = await request(app)
      .post('/api/matches/demo/predictions')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ innings: 1, over: 2, bucket: '11+' });
    expect(dup.status).toBe(409);
  });

  it('POST /api/matches/demo/chat blocks abuse (422) and rate limits >5 msgs/10s (429)', async () => {
    if (!dbAvailable) return;
    resetRateLimits();

    const abusive = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'you are a fucking idiot' });
    expect(abusive.status).toBe(422);

    // Count remaining requests in window (abusive consumed 1 slot in limiter)
    for (let i = 0; i < 4; i++) {
      const ok = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${fanToken}`)
        .send({ text: `Great shot ${i}!` });
      expect(ok.status).toBe(201);
    }

    const limited = await request(app)
      .post('/api/matches/demo/chat')
      .set('Authorization', `Bearer ${fanToken}`)
      .send({ text: 'Too fast!' });
    expect(limited.status).toBe(429);
  });

  it('POST /api/matches/demo/ask returns grounded answers and refuses out-of-scope questions', async () => {
    if (!dbAvailable) return;
    const score = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'What is the score?' });
    expect(score.status).toBe(200);
    expect(score.body.answer).toBeTruthy();

    const refuse = await request(app)
      .post('/api/matches/demo/ask')
      .send({ question: 'What is the weather tomorrow?' });
    expect(refuse.status).toBe(200);
    expect(refuse.body.intent).toBe('unknown');
    expect(refuse.body.answer.toLowerCase()).toContain('only answer');
  });

  it('GET /api/matches/demo/leaderboard returns array', async () => {
    if (!dbAvailable) return;
    const res = await request(app).get('/api/matches/demo/leaderboard');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.leaderboard)).toBe(true);
  });
});
