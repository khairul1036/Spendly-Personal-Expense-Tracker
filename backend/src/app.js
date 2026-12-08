import { timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { fail } from './domain.js';
import { authRoutes } from './modules/auth.js';
import ledger from './modules/ledger.js';
import { syncFixed } from './jobs/monthlyExpense.js';

export function createApp(config) {
  const app = express();
  const origins = new Set(config.origins || [config.origin]);
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);
  app.use(helmet({
    strictTransportSecurity: config.production ? undefined : false,
    contentSecurityPolicy: config.production ? undefined : { directives: { upgradeInsecureRequests: null } },
  }));
  app.use('/api', cors({
    origin: (origin, done) => done(null, origins.has(origin)), credentials: true,
    allowedHeaders: ['Content-Type', 'X-Spendly-Request'],
  }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('Origin');
    if (['POST', 'PATCH', 'DELETE'].includes(req.method)) {
      if (req.get('X-Spendly-Request') !== '1' || (origin && !origins.has(origin))) {
        fail(403, 'Request origin could not be verified');
      }
    }
    next();
  });
  if (config.cronSecret) {
    const expected = Buffer.from('Bearer ' + config.cronSecret);
    app.get('/api/cron/fixed-expenses', async (req, res) => {
      const header = Buffer.from(req.get('Authorization') || '');
      if (header.length !== expected.length || !timingSafeEqual(header, expected)) {
        fail(401, 'Invalid scheduler authorization');
      }
      await syncFixed();
      return res.sendStatus(204);
    });
  }
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 240, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { message: 'Too many requests. Please try again shortly.' } }));
  app.use('/api', express.json({ limit: '32kb' }), cookieParser());

  const { auth, settings, requireUser } = authRoutes(config);
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', auth);
  app.use('/api/user', requireUser, settings);
  app.use('/api', requireUser, ledger);
  app.use('/api', (_req, _res) => fail(404, 'API route not found'));

  if (config.frontend && existsSync(join(config.frontend, 'index.html'))) {
    app.use(express.static(config.frontend, {
      setHeaders(res, path) {
        if (/[\\/]assets[\\/]/.test(path)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
        if (path.endsWith('sw.js') || path.endsWith('index.html')) res.set('Cache-Control', 'no-cache');
      },
    }));
    app.get('/{*path}', (req, res) => {
      if (!req.accepts('html') || req.path.split('/').at(-1).includes('.')) return res.sendStatus(404);
      return res.sendFile(join(config.frontend, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } });
    });
  }

  app.use((error, _req, res, _next) => {
    if (error instanceof ZodError) {
      return res.status(400).json({ message: error.issues[0].message, fields: error.issues.map(({ path, message }) => ({ path, message })) });
    }
    if (error.code === 11000) return res.status(409).json({ message: 'A record with this name or email already exists' });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON' });
    const status = error.status || 500;
    if (status >= 500) console.error(error);
    return res.status(status).json({ message: status >= 500 ? 'Something went wrong. Please try again' : error.message });
  });

  return app;
}
