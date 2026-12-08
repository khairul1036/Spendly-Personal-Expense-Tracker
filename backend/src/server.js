import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { startMonthlyJob } from './jobs/monthlyExpense.js';
import { Balance, Category, Expense, FixedExpense, User } from './models.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
const production = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT || 4000);
const secret = process.env.JWT_SECRET || (!production && randomBytes(48).toString('hex'));
const localPort = process.argv.includes('--dev') ? 5173 : port;
const origin = new URL(process.env.APP_ORIGIN || 'http://localhost:' + localPort);
const trustProxy = Number(process.env.TRUST_PROXY || 0);

if (!secret || secret.length < 32) throw new Error('Set JWT_SECRET to at least 32 characters');
if (production && (origin.protocol !== 'https:' || !process.env.MONGODB_URI)) {
  throw new Error('Production requires an HTTPS APP_ORIGIN and MONGODB_URI');
}
if (!Number.isSafeInteger(trustProxy) || trustProxy < 0) throw new Error('TRUST_PROXY must be a nonnegative integer');
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/spendly', { serverSelectionTimeoutMS: 5000 });
await Promise.all([Balance, Expense, FixedExpense, Category, User].map((model) => model.init()));
const app = createApp({
  production, secret, origin: origin.origin, trustProxy,
  frontend: fileURLToPath(new URL('../../frontend/dist/', import.meta.url)),
});
const server = app.listen(port, () => console.log('Spendly API listening on port ' + port));
const job = startMonthlyJob();
function stop() {
  clearInterval(job);
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
