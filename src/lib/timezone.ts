/**
 * Timezone helpers for the Timestamp Converter.
 *
 * JavaScript's Date only parses offset-less strings in the browser's local zone.
 * These helpers re-interpret such wall-clock times in an arbitrary IANA zone.
 */

/** True when the date string carries its own zone/offset (Z, ±hh:mm, ±hhmm, UTC, GMT). */
export function hasExplicitOffset(input: string): boolean {
  const s = input.trim();
  return /\dZ$/i.test(s) || /:\d{2}(?:\.\d+)?\s*[+-]\d{2}:?\d{2}$/.test(s) || /\b(UTC|GMT)\b/i.test(s);
}

/** Offset of `timeZone` from UTC at instant `utcMs`, in milliseconds (e.g. +9h for Asia/Tokyo). */
export function getTimeZoneOffsetMs(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'));
  const wholeSecondMs = utcMs - (((utcMs % 1000) + 1000) % 1000);
  return asUtc - wholeSecondMs;
}

/** Convert a wall-clock time (fields as if UTC) in `timeZone` to a UTC instant. */
export function zonedWallClockToUtc(wallAsUtcMs: number, timeZone: string): number {
  let guess = wallAsUtcMs - getTimeZoneOffsetMs(wallAsUtcMs, timeZone);
  // Re-check once so DST transitions resolve to the correct offset.
  const corrected = wallAsUtcMs - getTimeZoneOffsetMs(guess, timeZone);
  if (corrected !== guess) guess = corrected;
  return guess;
}

const ISO_WALL_TIME = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d+))?)?)?$/;

/**
 * Parse a date string. Strings with an explicit offset are absolute; strings without one
 * are read as wall-clock time in `timeZone` ('local' = the browser's zone).
 * Returns epoch milliseconds, or NaN when unparseable.
 */
export function parseDateInZone(input: string, timeZone: string): number {
  const trimmed = input.trim();
  if (hasExplicitOffset(trimmed)) return new Date(trimmed).getTime();

  const iso = ISO_WALL_TIME.exec(trimmed);
  if (iso) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = iso.slice(1, 7).map((part) => (part ? Number(part) : 0));
    const millis = Number((iso[7] ?? '').slice(0, 3).padEnd(3, '0'));
    const wall = new Date(Date.UTC(year, month - 1, day, hour, minute, second, millis));
    // Date.UTC rolls 30 February into March. Treat that as a typo.
    if (wall.getUTCMonth() !== month - 1 || wall.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59) return NaN;
    if (timeZone === 'local') return new Date(year, month - 1, day, hour, minute, second, millis).getTime();
    return zonedWallClockToUtc(wall.getTime(), timeZone);
  }

  // Anything else ("Jan 5, 2024 3:00 PM") goes through the browser's own parser.
  const local = new Date(trimmed);
  if (isNaN(local.getTime())) return NaN;
  if (timeZone === 'local') return local.getTime();

  const wallAsUtc = Date.UTC(
    local.getFullYear(),
    local.getMonth(),
    local.getDate(),
    local.getHours(),
    local.getMinutes(),
    local.getSeconds(),
    local.getMilliseconds()
  );
  return zonedWallClockToUtc(wallAsUtc, timeZone);
}

export type EpochUnit = 'auto' | 's' | 'ms';

/** Reads "1700000000" or "1700000000000" as epoch milliseconds. Undefined when the text is not a plain number. */
export function parseEpoch(input: string, unit: EpochUnit): { ms: number; unit: 's' | 'ms' } | undefined {
  const trimmed = input.trim().replace(/[,_](?=\d{3})/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(trimmed)) return undefined;
  const value = Number(trimmed);
  const actual = unit === 'auto' ? (Math.abs(value) < 1e10 ? 's' : 'ms') : unit;
  return { ms: Math.trunc(actual === 's' ? Math.round(value * 1000) : value), unit: actual };
}
