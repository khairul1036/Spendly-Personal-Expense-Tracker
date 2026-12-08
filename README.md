# Spendly

Personal expense tracker built with React, Vite, Tailwind CSS, Express, and MongoDB. It uses Bangladeshi taka and the Asia/Dhaka time zone.

## Run locally

Use Node.js 22.12 or newer and a running MongoDB instance. For an existing local MongoDB service on port 27017, run the last two commands below. To start MongoDB with Docker instead, run all three.

```sh
docker compose up -d mongo
npm install
npm run dev
```

Open [Spendly](http://localhost:5173) and create an account. The development API listens on port 4000 and Vite proxies API calls. The app defaults to `mongodb://127.0.0.1:27017/spendly`. To configure another database or a development session secret, copy [backend/.env.example](backend/.env.example) to `backend/.env`. The development server generates a fresh session secret on startup when none is configured.

To preview the built app and its service worker locally, run `npm run build` and `npm start`, then open [Spendly on port 4000](http://localhost:4000). If you set `APP_ORIGIN` in your environment file, use `http://localhost:4000` for this preview.

## Monthly accounting

- All money values are stored and added as whole paisa. Only paid expenses reduce the available balance.
- A newly active fixed template creates a bill for the current month. Template edits, pauses, resumes, and removals take effect next month. Existing monthly bills keep their scheduled amounts and payment settings. A due day beyond the end of a month uses its last day.
- The backend checks for due auto deductions at startup and every minute. It catches up after downtime and records one bill per template per month. Manual payments count toward the bill’s original month.
- Carry forward applies the previous month’s positive remaining balance, starting with the month the setting changes. Earlier months retain their own carry-forward setting.
- The installed app displays an offline fallback when the connection drops. Private finance data stays out of the service worker cache.

## Production

### Vercel

`vercel.json` builds the Vite frontend and serves Express through the root `api` function. Link the repository root and set `MONGODB_URI`, `JWT_SECRET`, and `CRON_SECRET` in the Vercel production environment. Enable Vercel's system environment variables. Set `APP_ORIGIN` to the HTTPS frontend origin when using a specific production domain. The browser uses relative `/api` URLs, so frontend and API share an origin and session cookie.

The scheduled route checks recurring expenses daily starting at midnight in Asia/Dhaka. The existing ledger requests also process fixed expenses that are due when a user opens the app.

### Standalone Express

Build with `npm ci` and then `npm run build`. Set `NODE_ENV=production`, `APP_ORIGIN` to your HTTPS origin, `MONGODB_URI` to your authenticated database connection, and `JWT_SECRET` to a randomly generated secret of at least 32 characters. Set `TRUST_PROXY` to the number of trusted proxy hops if applicable. Run `npm start` behind HTTPS. Express serves the frontend and API from the same origin. Keep the backend running to process recurring expenses.

## Checks

`npm test` runs the backend tests. Integration checks use a uniquely named database on the local MongoDB instance and remove that database after the run. Set `TEST_MONGODB_URI` to use a different test server. `npm run build` verifies the production frontend.

চালাতে প্রজেক্ট ফোল্ডারে npm.cmd run dev দিয়ে localhost:5173 খুলুন।

