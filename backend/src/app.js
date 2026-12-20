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
    res.json({
      success: true,
      data: {
        name: 'Connect+ API',
        docs: '/api/v1/health',
        integrated_app: '/app/',
      },
    });
  });

  app.use('/api/v1', apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
