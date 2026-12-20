import { config } from './env.js';

const renderExternalUrl = (process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/$/, '');

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const normalized = origin.replace(/\/$/, '');
    if (
      config.corsOrigins.includes(normalized) ||
      (renderExternalUrl && normalized === renderExternalUrl) ||
      normalized.startsWith('http://localhost:') ||
      normalized.startsWith('http://127.0.0.1:') ||
      /^https:\/\/[a-z0-9-]+\.onrender\.com$/i.test(normalized)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
