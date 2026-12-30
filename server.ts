import { mkdir } from 'node:fs/promises';
import { localMarkets } from './server/markets';
import { isCurrent } from './src/listings';
import { sources } from './server/collector';
import express from 'express';
import path from 'node:path';
import os from 'node:os';
import compression from 'compression';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { runWorker } from './server/worker';
import { nextCheck } from './server/schedule';
import { districts, readCache, resolveDistrict } from './server/districts';

dotenv.config({ path: ['.env.local', '.env'], quiet: true });
const isDev = process.env.NODE_ENV === 'development';
const port = Number(process.env.PORT) || 3000;
const local = process.argv.includes('--local');
const file = local ? path.resolve('.local/listings.json') : process.env.DB_FILE || path.join(os.tmpdir(), 'dxb-database.json');
const feeds = sources(process.env.LISTING_SOURCES, districts);
if (local) feeds.push(...localMarkets);

const preview = local && process.argv.includes('--cloud-preview') && !!process.env.CODEX_PREVIEW_HOST;
const auto = process.env.ENABLE_AUTO_REFRESH ?? process.env.ENABLE_DAILY_REFRESH;
const scheduled = local || (auto === undefined ? !isDev : auto === 'true');

async function runRefresh(onlyDue: boolean) {
  if (local) await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const result = await runWorker(file, feeds, onlyDue);
  console.log('Refresh:', result);
  if (!onlyDue && result === 'busy') throw new Error('Another refresh is in progress');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({
    strictTransportSecurity: { maxAge: 31536000, includeSubDomains: false },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: isDev ? false : {
      directives: {
        imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org'],
        baseUri: ["'none'"],
        connectSrc: ["'self'"],
        formAction: ["'none'"],
        frameSrc: ["'none'"],
        styleSrc: ["'self'"],
        // Leaflet sets per-element coordinates and dynamic marker positions.
        styleSrcAttr: ["'unsafe-inline'"],
        fontSrc: ["'self'"],
        upgradeInsecureRequests: null,
      },
    },
  }));
  app.use((req, res, next) => {
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    if (!isDev && !['GET', 'HEAD'].includes(req.method)) {
      res.set('Allow', 'GET, HEAD').status(405).json({ error: 'Method not allowed' });
      return;
    }
    next();
  });
  app.use(compression());

  // No generation or disk I/O on the public request path.
  let cache = await readCache(file, feeds);
  let running = false;
  // The managed preview has a read-only web process. Its separately scheduled
  // worker has the network configuration required to check providers.
  async function sync() {
    if (running) return;
    running = true;
    try {
      cache = await readCache(file, feeds);
      if (scheduled && !preview && Date.now() >= nextCheck(cache.attempt, feeds.length)) {
        await runRefresh(true);
        cache = await readCache(file, feeds);
      }
    } catch (error) {
      console.error('Listing sync failed', (error as Error).message);
      cache = await readCache(file, feeds);
    } finally {
      running = false;
    }
  }
  void sync();
  setInterval(sync, 60_000).unref();

  function scheduleInfo() {
    const { attempt } = cache;
    const next = nextCheck(attempt, feeds.length, !preview);
    return {
      mode: preview ? 'external' : scheduled ? 'automatic' : 'manual',
      intervalHours: scheduled ? 12 : null,
      nextDue: scheduled && next ? new Date(next).toISOString() : null,
      lastAttempt: attempt ? new Date(attempt.finishedAt).toISOString() : null,
      succeeded: attempt?.succeeded ?? null,
      total: feeds.length,
    };
  }

  app.get('/api/listings', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({
      listings: cache.listings.filter(item => isCurrent(item)), refresh: scheduleInfo(),
    });
  });
  app.get('/api/health', (_req, res) => {
    const snapshot = cache.listings;
    const latest = Math.max(0, ...snapshot.map(item => item.checkedAt));
    const active = snapshot.filter(item => isCurrent(item));
    const rentals = active.filter(item => item.kind === 'apartment');
    res.set('Cache-Control', 'no-store').json({
      refresh: scheduleInfo(), ok: true, aiEnabled: false, districts: districts.size,
      activeListings: active.length,
      jobs: active.filter(item => item.kind === 'job').length,
      cars: active.filter(item => item.kind === 'car').length,
      districtRentals: rentals.length,
      districtsWithRentals: new Set(rentals.map(item => item.district)).size,
      lastListingCheck: latest ? new Date(latest).toISOString() : null,
    });
  });
  app.get('/api/districts/:districtId/data', (req, res) => {
    const result = resolveDistrict(req.params.districtId, cache.listings);
    if (!result) return res.status(404).json({ error: 'Unknown district' });
    res.set('Cache-Control', 'no-store');
    res.set('X-Data-Source', result.source);
    res.json(result.data);
  });
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Unknown endpoint' }));

  if (isDev) {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const client = path.resolve('dist/client');
    app.use('/assets', express.static(path.join(client, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(client, { index: false, redirect: false, dotfiles: 'ignore' }));
    app.get('/', (_req, res) => res.sendFile(path.join(client, 'index.html')));
    app.use((_req, res) => res.status(404).type('text').send('Not found'));
  }
  const onError: express.ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status === 400 ? 400 : 500;
    if (status === 500) console.error('Request failed', error.name);
    res.status(status).json({ error: status === 400 ? 'Bad request' : 'Internal server error' });
  };
  app.use(onError);
  // Only opt into external binding for the owner's authenticated Cloud preview.
  const host = isDev || (local && !preview) ? '127.0.0.1' : '0.0.0.0';
  const server = app.listen(port, host, () => console.log(`Listening on port ${port}`));
  process.once('SIGTERM', () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 9000).unref();
  });
}

(process.argv.includes('--refresh') ? runRefresh(process.argv.includes('--due')) : startServer()).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
