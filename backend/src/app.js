import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { corsOptions } from './config/cors.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp({ serveFiles = true, persistentStore = null } = {}) {
  const app = express();

  app.use(cors(corsOptions));
  app.use(serveFiles ? express.json({ limit: '10mb' }) : readJsonBody);

  // Integrated Events Room + Google Calendar + Connect+ bridge pages
  if (serveFiles) {
    const directory = path.dirname(fileURLToPath(import.meta.url));
    app.use('/app', express.static(path.resolve(directory, '../../events-room-app')));
    app.use('/react', express.static(path.resolve(directory, '../../frontend/dist')));
  }

  app.get('/', (_req, res) => {
    res.redirect('/app/');
  });

  if (persistentStore) app.use('/api/v1', persistentStore);
  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

function readJsonBody(req, res, next) {
  if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return next();
  const chunks = [];
  let size = 0;
  let finished = false;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size <= 10 * 1024 * 1024) chunks.push(chunk);
    else if (!finished) {
      finished = true;
      res.status(413).json({ success: false, error: { message: 'Request too large.' } });
    }
  });
  req.on('end', () => {
    if (finished) return;
    try {
      const body = Buffer.concat(chunks).toString('utf8');
      req.body = body ? JSON.parse(body) : {};
      next();
    } catch {
      res.status(400).json({ success: false, error: { message: 'Invalid JSON.' } });
    }
  });
  req.on('error', next);
}
