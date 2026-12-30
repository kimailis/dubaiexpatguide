const hour = 3_600_000;
export const interval = 12 * hour;
// Dubai has no daylight saving time. 02:00 / 14:00 GST = 22:00 / 10:00 UTC.
const anchor = 10 * hour;
export type Attempt = { startedAt: number; finishedAt: number; succeeded: number; total: number };

export function validAttempt(value: Attempt | undefined, now: number): value is Attempt {
  return !!value && [value.startedAt, value.finishedAt, value.succeeded, value.total].every(Number.isSafeInteger)
    && value.startedAt > 0 && value.startedAt <= value.finishedAt && value.finishedAt <= now
    && value.total > 0 && value.succeeded >= 0 && value.succeeded <= value.total;
}

// Use the scheduled slot containing the START, even if the crawl is slow.
// An incomplete run retries sooner without moving the next regular slot.
export function nextCheck(attempt: Attempt | null, total: number, retry = true): number {
  if (!attempt || attempt.total !== total) return 0;
  const regular = anchor + (Math.floor((attempt.startedAt - anchor) / interval) + 1) * interval;
  return !retry || attempt.succeeded === total ? regular : Math.min(regular, attempt.finishedAt + hour);
}
