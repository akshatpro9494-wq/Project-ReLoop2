import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { buildHealthPayload } from './server/handlers/health.ts';
import { handleAiClassify } from './server/handlers/classify.ts';
import {
  handleStorageObjectDelete,
  handleStorageObjectRead,
  handleStorageUpload,
} from './server/handlers/storage.ts';
import { authorizeItemAssistant } from './server/security/aiAccess.ts';
import { createRequestId } from './server/security/rateLimit.ts';

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(compression());
  app.use(express.json({ limit: '8mb' }));

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // API routes
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(buildHealthPayload());
  });

  app.post('/api/ai/classify', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const denied = await authorizeItemAssistant(req.get('authorization'));
    if (denied) {
      res.status(denied.status).json({ ok: false, requestId: createRequestId(), message: denied.message });
      return;
    }
    const result = await handleAiClassify(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/storage/upload', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const result = await handleStorageUpload({
      authorization: req.get('authorization'),
      body: req.body,
    });
    res.status(result.status).json(result.body);
  });

  app.get('/api/storage/object', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    const result = await handleStorageObjectRead({
      authorization: req.get('authorization'),
      rawPath,
    });
    if ('bytes' in result && result.bytes) {
      res.status(200).type(result.contentType).send(result.bytes);
      return;
    }
    res.status(result.status).json({ ok: false, requestId: createRequestId(), message: result.message });
  });

  app.delete('/api/storage/object', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawPath = typeof req.query.path === 'string' ? req.query.path : '';
    const result = await handleStorageObjectDelete({
      authorization: req.get('authorization'),
      rawPath,
    });
    res.status(result.status).json(result.body);
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      requestId: createRequestId(),
      message: 'API endpoint not found.',
    });
  });

  const distDir = path.resolve(process.cwd(), process.env.RELOOP_FIXTURE_SERVER === '1' ? 'dist-fixture' : 'dist');
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd && !fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('Build ReLoop before starting the production server.');
  }

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req, res) => {
      if (path.extname(req.path)) {
        res.sendStatus(404);
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`ReLoop server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ReLoop server:', err);
  process.exit(1);
});
