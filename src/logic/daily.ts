/** The local calendar day, "YYYY-MM-DD". */
export function todayKeyLocal(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const MS_PER_DAY = 86_400_000;

/** Whole local days from one "YYYY-MM-DD" to a date; safe across DST. */
export function daysSince(epoch: string, d = new Date()): number {
  const [y, m, day] = epoch.split('-').map(Number) as [number, number, number];
  const from = Date.UTC(y, m - 1, day);
  const to = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor((to - from) / MS_PER_DAY);
}

/** The number of the puzzle for a day, counting the first as 1. */
export function puzzleNumberFor(first: string, day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return Math.max(1, daysSince(first, new Date(y, m - 1, d, 12)) + 1);
}

export function msUntilLocalReset(d = new Date()): number {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return next.getTime() - d.getTime();
}

// The storage key convention (see DESIGN.md).
export const finishedKeyFor = (game: string, day: string) =>
  `${game}:daily:${day}:finished`; // "won" | "lost"
export const stateKeyFor = (game: string, day: string) =>
  `${game}:daily:${day}:state`;
