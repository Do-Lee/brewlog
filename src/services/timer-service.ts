/**
 * Timer math. Remaining time is always derived from a deadline timestamp, so
 * background throttling or a slow tick never accumulates drift.
 */

export function deadlineFrom(
  remainingMs: number,
  now: number = Date.now(),
): number {
  return now + Math.max(0, remainingMs);
}

export function remainingMs(
  deadline: number,
  now: number = Date.now(),
): number {
  return Math.max(0, deadline - now);
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
