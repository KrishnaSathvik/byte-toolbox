import { describe, it, expect } from 'vitest';
import { hasExplicitOffset, parseDateInZone, getTimeZoneOffsetMs } from '../timezone';

describe('timezone helpers', () => {
  it('detects explicit offsets', () => {
    expect(hasExplicitOffset('2023-11-14T22:13:20Z')).toBe(true);
    expect(hasExplicitOffset('2023-11-15T07:13:20+09:00')).toBe(true);
    expect(hasExplicitOffset('Tue Nov 14 2023 22:13:20 GMT+0000')).toBe(true);
    expect(hasExplicitOffset('2023-11-15 07:13:20')).toBe(false);
    expect(hasExplicitOffset('2023-11-15')).toBe(false);
  });

  it('parses offset-less input in the selected zone', () => {
    expect(parseDateInZone('2023-11-15 07:13:20', 'Asia/Tokyo')).toBe(1700000000000);
    expect(parseDateInZone('2023-11-14T22:13:20', 'UTC')).toBe(1700000000000);
    expect(parseDateInZone('2023-11-14 17:13:20', 'America/New_York')).toBe(1700000000000);
    expect(parseDateInZone('2023-11-15', 'Asia/Tokyo')).toBe(Date.UTC(2023, 10, 14, 15));
  });

  it('keeps explicit offsets absolute regardless of the selected zone', () => {
    expect(parseDateInZone('2023-11-14T22:13:20Z', 'Asia/Tokyo')).toBe(1700000000000);
  });

  it('handles DST', () => {
    // Summer in New York is UTC-4
    expect(parseDateInZone('2024-07-01 12:00:00', 'America/New_York')).toBe(Date.UTC(2024, 6, 1, 16));
    expect(getTimeZoneOffsetMs(Date.UTC(2024, 0, 1), 'America/New_York')).toBe(-5 * 3600 * 1000);
  });

  it('returns NaN for junk', () => {
    expect(parseDateInZone('not a date', 'UTC')).toBeNaN();
  });
});
