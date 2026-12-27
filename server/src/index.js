import http from 'http';
import { config } from './config.js';
import { connectDB, disconnectDB } from './db.js';
import { seedDatabase } from './seed.js';
import { createApp } from './app.js';
import { MatchWebSocketHub } from './ws/hub.js';
import { MatchEngine } from './engine/matchEngine.js';

async function main() {
  await connectDB();
  console.log(`[db] Connected to MongoDB: ${config.mongoUri}`);

  await seedDatabase();

  const hub = new MatchWebSocketHub();
  await hub.initRedis();

  const engine = new MatchEngine(hub);
  const app = createApp({ hub, engine });
  const server = http.createServer(app);

  hub.attach(server);

  server.listen(config.port, () => {
    console.log(`[server] Krikbuzz Live API listening on http://localhost:${config.port}`);
    console.log(`[ws] WebSocket hub ready at ws://localhost:${config.port}/ws?matchId=demo&since=0`);
    engine.start();
  });

  const shutdown = async () => {
    console.log('\n[server] Shutting down gracefully...');
    engine.stop();
    await hub.close();
    server.close();
    await disconnectDB();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
