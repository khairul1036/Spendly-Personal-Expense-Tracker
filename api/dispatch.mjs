import { createApp } from '../backend/src/app.js';
import { connectDatabase } from '../backend/src/database.js';

const { APP_ORIGIN, CRON_SECRET, JWT_SECRET, MONGODB_URI } = process.env;
const deploymentOrigins = [
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
].filter(Boolean).map((hostname) => 'https://' + hostname);
const origins = [...new Set([APP_ORIGIN, ...deploymentOrigins].filter(Boolean)
  .map((value) => new URL(value)).filter(({ protocol }) => protocol === 'https:').map(({ origin }) => origin))];

let app;

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/dispatch') {
    const path = url.searchParams.get('__spendlyPath');
    url.pathname = path && /^[\w-]+(?:\/[\w-]+)*$/.test(path) ? '/api/' + path : '/api/not-found';
  }
  url.searchParams.delete('__spendlyPath');
  req.url = url.pathname + url.search;

  try {
    if (!JWT_SECRET || JWT_SECRET.length < 32 || !MONGODB_URI || !origins.length) {
      throw new Error('Missing production configuration');
    }
    await connectDatabase(MONGODB_URI);
    app ??= createApp({
      production: true, origins, secret: JWT_SECRET, cronSecret: CRON_SECRET, trustProxy: 1,
    });
  } catch (error) {
    console.error('Spendly backend startup failed:', error.codeName || error.code || error.name);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = 503;
    res.end(JSON.stringify({ message: 'Spendly is temporarily unavailable' }));
    return;
  }
  return app(req, res);
}
