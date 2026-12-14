/**
 * Timezone helpers for the Timestamp Converter.
 *
 * JavaScript's Date only parses offset-less strings in the browser's local zone.
 * These helpers re-interpret such wall-clock times in an arbitrary IANA zone.
 */

/** True when the date string carries its own zone/offset (Z, ±hh:mm, ±hhmm, UTC, GMT). */
export function hasExplicitOffset(input: string): boolean {
  const s = input.trim();
  return /\dZ$/i.test(s) || /[+-]\d{2}:?\d{2}$/.test(s) || /\b(UTC|GMT)\b/i.test(s);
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

/**
 * Parse a date string. Strings with an explicit offset are absolute; strings without one
 * are read as wall-clock time in `timeZone` ('local' = the browser's zone).
 * Returns epoch milliseconds, or NaN when unparseable.
 */
export function parseDateInZone(input: string, timeZone: string): number {
  const trimmed = input.trim();
  if (hasExplicitOffset(trimmed)) return new Date(trimmed).getTime();

  // A bare ISO date ("2024-01-01") is parsed by JS as UTC; force local wall-clock parsing.
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00` : trimmed;
  const local = new Date(normalized);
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
