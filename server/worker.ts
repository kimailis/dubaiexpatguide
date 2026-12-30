import { lock } from 'proper-lockfile';
import type { Source } from './collector';
import { readCache, refresh } from './districts';
import { nextCheck } from './schedule';

// Check again under the same filesystem lease for CLI, timer and wake-up runs.
// The lock heartbeat also lets a replacement process recover from a crashed worker.
export async function runWorker(file: string, feeds: Source[], onlyDue: boolean, collect?: Parameters<typeof refresh>[2]) {
  let release;
  try {
    release = await lock(file, { realpath: false, stale: 120_000, update: 20_000 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ELOCKED') return 'busy';
    throw error;
  }
  try {
    if (onlyDue && nextCheck((await readCache(file, feeds)).attempt, feeds.length) > Date.now()) return 'current';
    const count = await refresh(file, feeds, collect);
    if (count !== feeds.length) throw new Error(`Incomplete refresh: ${count}/${feeds.length} sources`);
    return 'updated';
  } finally {
    await release();
  }
}
