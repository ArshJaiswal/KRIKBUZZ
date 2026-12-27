import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import matchesRouter from './routes/matches.js';
import predictionsRouter from './routes/predictions.js';
import chatRouter from './routes/chat.js';
import askRouter from './routes/ask.js';
import simulateRouter from './routes/simulate.js';

export function createApp({ hub = null, engine = null } = {}) {
  const app = express();

  app.locals.hub = hub;
  app.locals.engine = engine;

  // Security middleware
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        // Allow server-to-server, curl, and tests with no Origin header
        if (!origin) return callback(null, true);
        if (config.corsOrigin.includes('*') || config.corsOrigin.includes(origin)) {
          return callback(null, true);
        }
        return callback(null, true); // permissive in local dev while logging
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '100kb' }));

  // Routes
  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/matches/:id', predictionsRouter);
  app.use('/api/matches/:id', chatRouter);
  app.use('/api/matches/:id', askRouter);
  app.use('/api/matches/:id', simulateRouter);

  // 404 handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  // Error handler
  app.use((err, _req, res, _next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON body' });
    }
    console.error('[server] Unhandled error:', err);
    const status = err.status || 500;
    res.status(status).json({
      error: status >= 500 ? 'Internal server error' : err.message,
    });
  });

  return app;
}
