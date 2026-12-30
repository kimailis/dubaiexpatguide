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
import { districts, refresh, readSnapshot, resolveDistrict } from './server/districts';

dotenv.config({ path: ['.env.local', '.env'], quiet: true });
const isDev = process.env.NODE_ENV === 'development';
const port = Number(process.env.PORT) || 3000;
const local = process.argv.includes('--local');
const file = local ? path.resolve('.local/listings.json') : process.env.DB_FILE || path.join(os.tmpdir(), 'dxb-database.json');
const feeds = sources(process.env.LISTING_SOURCES, districts);
if (local) feeds.push(...localMarkets);

async function runRefresh() {
  if (local) await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  const count = await refresh(file, feeds);
  if (count !== feeds.length) throw new Error('Incomplete feed refresh');
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet({
    strictTransportSecurity: { maxAge: 31536000, includeSubDomains: false },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: isDev ? false : {
      directives: {
        imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org', 'https://images.unsplash.com',
          'https://picsum.photos', 'https://fastly.picsum.photos'],
        baseUri: ["'none'"],
        connectSrc: ["'self'"],
        formAction: ["'none'"],
        frameSrc: ["'none'"],
        styleSrc: ["'self'"],
        // Leaflet sets per-element coordinates, and Motion animates element styles.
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
  let snapshot = await readSnapshot(file, feeds);
  const reload = setInterval(async () => { snapshot = await readSnapshot(file, feeds); }, 60_000);
  reload.unref();
  if (local) {
    // Never start a second crawl while the previous one is still running.
    // A restart with a recent snapshot should not re-fetch hundreds of pages.
    const interval = 12 * 3600_000;
    const latest = Math.max(0, ...snapshot.map(item => item.checkedAt));
    async function update() {
      let delay = interval;
      try {
        await runRefresh();
      } catch (error) {
        console.error('Local refresh incomplete', (error as Error).message);
        delay = 3600_000;
      } finally {
        snapshot = await readSnapshot(file, feeds);
        setTimeout(update, delay).unref();
      }
    }
    setTimeout(update, Math.max(0, latest + interval - Date.now())).unref();
  } else if (process.env.ENABLE_DAILY_REFRESH === 'true') {
    const { default: cron } = await import('node-cron');
    cron.schedule('0 3 * * *', () => runRefresh().catch(console.error),
      { timezone: 'Asia/Dubai', noOverlap: true });
  }

  app.get('/api/health', (_req, res) => {
    const latest = Math.max(0, ...snapshot.map(item => item.checkedAt));
    const active = snapshot.filter(item => isCurrent(item));
    const rentals = active.filter(item => item.kind === 'apartment');
    res.set('Cache-Control', 'no-store').json({
      ok: true, aiEnabled: false, districts: districts.size,
      activeListings: active.length,
      jobs: active.filter(item => item.kind === 'job').length,
      cars: active.filter(item => item.kind === 'car').length,
      districtRentals: rentals.length,
      districtsWithRentals: new Set(rentals.map(item => item.district)).size,
      lastListingCheck: latest ? new Date(latest).toISOString() : null,
    });
  });
  app.get('/api/districts/:districtId/data', (req, res) => {
    const result = resolveDistrict(req.params.districtId, snapshot);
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
  const preview = local && process.argv.includes('--cloud-preview') && !!process.env.CODEX_PREVIEW_HOST;
  const host = isDev || (local && !preview) ? '127.0.0.1' : '0.0.0.0';
  const server = app.listen(port, host, () => console.log(`Listening on port ${port}`));
  process.once('SIGTERM', () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 9000).unref();
  });
}

(process.argv.includes('--refresh') ? runRefresh() : startServer()).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
