title: ISO 8601 date format: cheat sheet and rules for JSON APIs
summary: Every form with an example, and the mistakes that cause bugs.
metaTitle: ISO 8601 Date and Time Format: Cheat Sheet | ByteToolBox
description: The ISO 8601 format with examples: dates, times, UTC and offsets, week dates, durations and intervals. Plus what each language can read, and rules for APIs.
topic: Time
tool: /timestamp
date: 2026-06-24
updated: 2026-12-25
related: unix-timestamp-to-date-developer-cheat-sheet, json-best-practices-api-development
---
ISO 8601 is the international standard for writing dates and times as text. It goes from the largest unit to the smallest: `2026-12-25T14:30:00Z` is 25 December 2026 at 14:30 UTC. Because of that order, sorting the text also sorts by time, as long as every value is in UTC and has the same form.

## The format

```text
2026-12-25T14:30:00.123-05:00
date       time     ms  offset from UTC
```

- Months, days, hours, minutes and seconds always have two digits. Write `09`, not `9`.
- `T` separates the date from the time.
- Hours run from `00` to `23`. There is no AM or PM.
- `Z` means UTC, the same as `+00:00`.

## Cheat sheet

| Example | Meaning |
|---|---|
| `2026-12-25` | A date: 25 December 2026 |
| `2026-12` | A month |
| `2026-12-25T14:30:00Z` | Date and time in UTC |
| `2026-12-25T09:30:00-05:00` | The same instant, written in New York |
| `2026-12-25T14:30:00.123Z` | With milliseconds |
| `2026-12-25T14:30:00` | No zone: local time somewhere. Avoid it |
| `20261225T143000Z` | Basic form, without separators. Good for file names |
| `2026-W52` | Week 52 of 2026 |
| `2026-W52-5` | Friday of that week, 25 December |
| `2026-359` | Day 359 of the year, 25 December |
| `PT1H30M` | A duration: 1 hour 30 minutes |
| `2026-12-25T14:00Z/PT1H` | An interval: one hour from 14:00 UTC |
| `R5/2026-12-25T14:00Z/P1D` | Repeats 5 times, a day apart |

### Durations

A duration starts with `P`. A `T` comes before hours, minutes and seconds.

| Example | Meaning |
|---|---|
| `P3D` | 3 days |
| `P2W` | 2 weeks |
| `P1M` | 1 month |
| `PT1M` | 1 minute |
| `P1Y2M10DT2H30M` | 1 year, 2 months, 10 days, 2 hours, 30 minutes |

The `T` is easy to forget, and `P1M` and `PT1M` are very different. Also, `P1D` and `PT24H` are not always equal, because a day is 23 or 25 hours long when the clocks change.

### Week numbers

Weeks start on Monday, and week 1 is the one with the year's first Thursday. So the first days of January can belong to the last week of the year before: 1 January 2027 is `2026-W53-5`. When you print a week number, print the week's own year next to it.

### Midnight

Write `00:00:00`. The standard also has `24:00:00` for the end of a day, but support is mixed. JavaScript accepts it as the start of the next day, and Python 3.13 refuses it.

## What your language can read

Every parser covers only part of the standard. We gave the same strings to JavaScript's `Date` and Python's `datetime.fromisoformat`.

| Input | JavaScript | Python 3.13 |
|---|---|---|
| `2026-12-25T14:30:00Z` | Yes | Yes |
| `20261225T143000Z` | No | Yes |
| `2026-W52-5` | No | Yes |
| `2026-359` | No | No |
| `2026-12` | Yes, as the first day | No |

Before Python 3.11, `fromisoformat` refused the first three as well.

If you write a spec, name [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) instead. It is the short, strict part of ISO 8601 that APIs really use: full date, full time, and always a `Z` or an offset.

## Write one

```javascript
new Date(Date.UTC(2026, 11, 25, 14, 30)).toISOString(); // "2026-12-25T14:30:00.000Z"
```

```python
from datetime import datetime, timezone

datetime.now(timezone.utc).isoformat(timespec="seconds")
# '2026-12-25T14:30:00+00:00'
```

```bash
date -u +%Y-%m-%dT%H:%M:%SZ
```

`toISOString` always gives UTC. In Python, pass a time zone, because `datetime.now()` alone has none and `isoformat()` then leaves the offset off.

The rest of this guide is about using these strings in an API without surprises.

## Always include the Z or an offset

Without one, the reader has to guess, and JavaScript guesses in two different ways.

```javascript
new Date('2026-06-24'); // midnight UTC
new Date('2026-06-24T00:00:00'); // midnight on the computer's own clock
```

A date alone is read as UTC. Add a time and no zone, and it is read as local. This is behind the bug where a date shows up a day early for people in America.

```javascript
new Date('2026-06-24').toLocaleDateString('en-US', { timeZone: 'America/New_York' }); // "6/23/2026"
```

## Keep dates and moments apart

| You mean | Send | Example |
|---|---|---|
| When something happened | UTC instant | `"2026-06-24T14:30:00Z"` |
| A day on the calendar | Date only | `"1990-05-15"` |
| A future event at a local time | Local time and zone name | see below |

Never turn a birthday into `"1990-05-15T00:00:00Z"`. Someone west of London will see 14 May.

## Future events need the zone name

"9:00 every Monday in New York" is not a fixed offset. New York is at `-05:00` in winter and `-04:00` in summer, and governments change these rules. If you store only UTC, the meeting can move by an hour.

```json
{
  "startsAt": "2027-03-15T09:00:00",
  "timeZone": "America/New_York"
}
```

Work out the UTC time from these when you need it, and work it out again when time zone rules change. An offset such as `-05:00` can't do this job, because it doesn't say when the clocks change.

## Store UTC, show local

```javascript
const createdAt = '2026-06-24T18:30:00Z';

new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Chicago',
}).format(new Date(createdAt));
// Jun 24, 2026, 1:30 PM
```

In PostgreSQL, use `timestamptz`. It converts to UTC when you save. A plain `timestamp` column throws the offset away without a warning.

## Choose a precision and keep it

JavaScript writes milliseconds, Python writes microseconds and Go can write nanoseconds. Strings that differ only in this don't compare as equal and don't sort properly.

```javascript
'2026-06-24T14:30:00Z' < '2026-06-24T14:30:00.500Z'; // false
```

The second one is later, but `.` sorts before `Z`. Send the same number of digits every time, or compare real dates instead of strings.

## Don't trust clocks across servers

Two servers never agree exactly on the time. NTP usually keeps them within milliseconds, but one with a broken setup can be minutes off. So an event with a later timestamp may have happened first.

- Set `createdAt` on the server or in the database, never from the phone's clock.
- To decide which change came last, use a version number that goes up by one.
- To put events in order, use a sequence from the database or the queue, and keep the timestamp for people to read.
- To measure how long something took, use `performance.now()`. The normal clock can jump backwards when it is corrected.

## Checklist

1. Every moment ends in `Z` or an offset.
2. Calendar days have no time at all.
3. Future local events carry a zone name such as `Europe/Berlin`.
4. The docs say how many decimals you send.
5. If there is also a Unix field, its name says the unit, like `createdAtMs`.

To check a value from a log, paste it into the [Timestamp Converter](/timestamp). It shows the instant in UTC, in your own time and in any zone you pick.
