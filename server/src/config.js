import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/krikbuzz',
  jwtSecret: process.env.JWT_SECRET || 'krikbuzz-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  demoMatchId: process.env.DEMO_MATCH_ID || 'demo',
  simulatorEnabled: process.env.SIMULATOR_ENABLED !== 'false',
  simulatorIntervalMs: Number(process.env.SIMULATOR_INTERVAL_MS || 2400),
  redisUrl: process.env.REDIS_URL || '',
  instanceId: process.env.INSTANCE_ID || `api-${process.pid}`,
  admin: {
    name: process.env.ADMIN_NAME || 'Match Admin',
    email: process.env.ADMIN_EMAIL || 'admin@krikbuzz.live',
    password: process.env.ADMIN_PASSWORD || '',
  },
  llm: {
    provider: (process.env.LLM_PROVIDER || '').toLowerCase(),
    apiKey: process.env.LLM_API_KEY || '',
    model: process.env.LLM_MODEL || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    groqApiKey: process.env.GROQ_API_KEY || '',
    groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
    timeoutMs: Number(process.env.LLM_TIMEOUT_MS || 3000),
  },
};
