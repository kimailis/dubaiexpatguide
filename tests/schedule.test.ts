import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createCollector } from '../server/collector';
import { readCache } from '../server/districts';
import { interval, nextCheck, validAttempt } from '../server/schedule';
import { runWorker } from '../server/worker';

const at = Date.parse;
const feeds = [{ board: 'careem', name: 'Careem' }];

test('Dubai slots are exactly 12 hours apart across slow runs, retries and year boundaries', () => {
  const startedAt = at('2026-12-31T10:00:45Z');
  const finishedAt = at('2026-12-31T10:33Z');
  const run = { startedAt, finishedAt, succeeded: 1, total: 1 };
  const next = nextCheck(run, 1);
  assert.equal(next, at('2026-12-31T22:00Z'));
  assert.equal(nextCheck({ ...run, startedAt: next, finishedAt: next + 20 * 60_000 }, 1), at('2027-01-01T10:00Z'));
  assert.equal(interval, 12 * 3600_000);
  assert.equal(nextCheck({ ...run, succeeded: 0 }, 1), finishedAt + 3600_000);
  assert.equal(nextCheck({ ...run, succeeded: 0, finishedAt: next - 5 }, 1), next);
  assert.equal(nextCheck(null, 1), 0);
  assert.equal(nextCheck(run, 2), 0);
  assert.equal(validAttempt(run, startedAt), false);
  assert.equal(validAttempt({ ...run, succeeded: 3 }, next), false);
});

test('the CLI and scheduler cannot collect concurrently', async t => {
  // Lease heartbeats use the filesystem clock, so exercise this with real time.
  const dir = await mkdtemp(join(tmpdir(), 'guide-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'offers.json');
  const results = await Promise.all([true, false].map(due =>
    runWorker(file, feeds, due, async () => {
      await new Promise(resolve => setTimeout(resolve, 200));
      return [];
    })));
  assert.deepEqual(results.sort(), ['busy', 'updated']);
});

test('empty snapshots survive restarts and downtime catches up once', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: at('2026-12-31T10:00Z') });
  const dir = await mkdtemp(join(tmpdir(), 'guide-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'offers.json');
  let requests = 0;
  const run = () => runWorker(file, feeds, true, async () => {
    requests++;
    return [];
  });
  assert.equal(await run(), 'updated');
  t.mock.timers.tick(interval - 1);
  assert.equal(await run(), 'current');
  t.mock.timers.tick(1);
  assert.equal(await run(), 'updated');
  t.mock.timers.tick(5 * interval + 40_000);
  assert.equal(await run(), 'updated');
  assert.equal(await run(), 'current');
  assert.equal(requests, 3);
});

test('total outage cannot mark cached rows as new or cause a retry storm', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'guide-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'offers.json');
  const job = { kind: 'job' as const, title: 'Test role', checkedAt: Date.now() - 1000,
    source: 'Careem', url: 'https://job-boards.greenhouse.io/careem/jobs/321' };
  await runWorker(file, feeds, false, async () => [job]);
  await assert.rejects(runWorker(file, feeds, false, async () => { throw new Error('offline'); }), /0\/1/);
  const { listings, attempt } = await readCache(file, feeds);
  assert.deepEqual(listings, [job]);
  assert.equal(attempt?.succeeded, 0);
  assert.equal(await runWorker(file, feeds, true, async () => []), 'current');
});

test('only a transient feed failure gets one delayed retry', async () => {
  const calls: string[] = [];
  const delays: number[] = [];
  const collect = createCollector(async url => {
    calls.push(url);
    if (url.includes('/careem/') && calls.length === 1) throw Object.assign(new Error('reset'), { code: 'ECONNRESET' });
    if (url.includes('/busy/')) throw new Error('HTTP 429');
    if (url.includes('/down/')) throw new Error('HTTP 502');
    return '{"jobs":[]}';
  }, async ms => { delays.push(ms); });
  assert.deepEqual(await collect(feeds[0]), []);
  await assert.rejects(collect({ board: 'busy', name: 'Busy' }), /429/);
  await assert.rejects(collect({ board: 'down', name: 'Down' }), /502/);
  assert.deepEqual(calls.map(url => url.split('/').at(-2)), ['careem', 'careem', 'busy', 'down', 'down']);
  assert.deepEqual(delays, [5000, 5000]);
});
