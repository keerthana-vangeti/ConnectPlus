import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { corsOptions } from './config/cors.js';
import apiRouter from './routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const eventsRoomDir = path.resolve(__dirname, '../../events-room-app');

export function createApp() {
  const app = express();

  app.use(cors(corsOptions));
  app.use(express.json({ limit: '10mb' }));

  // Integrated Events Room + Google Calendar + Connect+ bridge pages
  app.use('/app', express.static(eventsRoomDir));

  app.get('/', (_req, res) => {
    res.redirect('/app/');
  });

  // Optional: also serve React Vite build if frontend/dist exists
  app.use('/react', express.static(path.resolve(__dirname, '../../frontend/dist')));

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
