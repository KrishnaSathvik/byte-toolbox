title: ISO 8601 dates in JSON APIs: rules that prevent bugs
summary: UTC, offsets, date-only fields and daylight saving.
metaTitle: ISO 8601 Dates in JSON APIs: UTC, Offsets, Zones | ByteToolBox
description: Write dates in JSON that every client reads the same way. Covers UTC and offsets, date-only fields, future events, daylight saving and server clock drift.
topic: Time
tool: /timestamp
date: 2026-06-24
updated: 2026-12-25
related: unix-timestamp-to-date-developer-cheat-sheet, json-best-practices-api-development
---
JSON has no date type, so a date is a string that both sides have to agree on. For a moment in time, send ISO 8601 in UTC with a `Z`: `"2026-06-24T14:30:00Z"`. For a birthday, send only the date. For a future meeting, send the local time and the name of the time zone too.

## The parts

```text
2026-06-24T14:30:00.123-05:00
date       time     ms  offset from UTC
```

`Z` means an offset of zero, the same as `+00:00`. These two are the same instant.

```javascript
Date.parse('2026-06-24T14:30:00Z') === Date.parse('2026-06-24T09:30:00-05:00'); // true
```

If you write a spec, name [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339). It is the short, strict part of ISO 8601 that APIs really use. Full ISO 8601 also allows week dates and durations, which many parsers can't read.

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
