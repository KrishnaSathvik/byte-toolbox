title: Unix timestamp to date and back: a cheat sheet
summary: Code to copy for ten languages, databases and shells.
metaTitle: Unix Timestamp to Date: Code in 7 Languages | ByteToolBox
description: Convert a Unix timestamp to a date and back in JavaScript, Python, SQL, Go, PHP, Bash and Excel. Covers seconds vs milliseconds, 1970 dates and time zones.
topic: Time
tool: /timestamp
date: 2026-06-24
updated: 2026-12-25
related: iso-8601-dates-json-api-formatting, json-best-practices-api-development
---
A Unix timestamp is the number of seconds since 1 January 1970, 00:00 UTC. To read one right now, paste it into the [Timestamp Converter](/timestamp). To do it in code, copy a line from the tables.

## Timestamp to date

Each line turns `1700000000` into 14 November 2023, 22:13:20 UTC.

| Language | Code |
|---|---|
| JavaScript | `new Date(1700000000 * 1000)` |
| Python | `datetime.fromtimestamp(1700000000, tz=timezone.utc)` |
| PostgreSQL | `to_timestamp(1700000000)` |
| MySQL | `FROM_UNIXTIME(1700000000)` |
| SQLite | `datetime(1700000000, 'unixepoch')` |
| Go | `time.Unix(1700000000, 0).UTC()` |
| PHP | `gmdate('c', 1700000000)` |
| Linux | `date -u -d @1700000000` |
| macOS | `date -u -r 1700000000` |
| Excel, Sheets | `=A1/86400+DATE(1970,1,1)`, formatted as a date |

MySQL shows the result in the session's time zone. The others are in UTC, or carry their zone with them.

## Date to timestamp

| Language | Code |
|---|---|
| JavaScript | `Math.floor(Date.parse('2023-11-14T22:13:20Z') / 1000)` |
| Python | `int(datetime(2023, 11, 14, 22, 13, 20, tzinfo=timezone.utc).timestamp())` |
| PostgreSQL | `extract(epoch FROM timestamptz '2023-11-14 22:13:20+00')` |
| MySQL | `UNIX_TIMESTAMP('2023-11-14 22:13:20')` |
| Go | `t.Unix()` |
| Linux | `date -u -d '2023-11-14 22:13:20' +%s` |
| Now, in a shell | `date +%s` |
| Now, in JavaScript | `Math.floor(Date.now() / 1000)` |

MySQL reads the text in the session's time zone. Run `SET time_zone = '+00:00'` first if yours is not UTC.

## Seconds or milliseconds?

Count the digits. This holds for dates from 2001 to 2286.

| Digits | Unit | Example | Where you meet it |
|---|---|---|---|
| 10 | seconds | `1700000000` | Unix tools, most APIs, JWT `exp` |
| 13 | milliseconds | `1700000000000` | JavaScript, Java, Elasticsearch |
| 16 | microseconds | `1700000000000000` | BigQuery, Jaeger |
| 19 | nanoseconds | `1700000000000000000` | Go `UnixNano()`, InfluxDB |

Nineteen digits don't fit in a JavaScript number. Read them as a string or a `BigInt`.

## Why is my date in 1970?

Seconds were read as milliseconds. JavaScript's `Date` wants milliseconds.

```javascript
new Date(1700000000).toISOString(); // "1970-01-20T16:13:20.000Z"
new Date(1700000000 * 1000).toISOString(); // "2023-11-14T22:13:20.000Z"
```

If the year is around 55,000 instead, it is the other way round: milliseconds were read as seconds.

If a field may hold either, decide once, where the data comes in.

```javascript
const toDate = (value) => new Date(Math.abs(value) < 1e11 ? value * 1000 : value);
toDate(1700000000).getUTCFullYear(); // 2023
toDate(1700000000000).getUTCFullYear(); // 2023
```

## Why is my date a few hours off?

A timestamp has no time zone. It names one instant, the same for everyone. The zone only comes in when you show it, so a result that is off by a few hours is the right instant shown in another zone. Name the zone you want.

```javascript
new Date(1700000000 * 1000).toLocaleString('en-US', { timeZone: 'America/New_York' });
// 11/14/2023, 5:13:20 PM
```

In Python, `datetime.fromtimestamp(ts)` without `tz` uses the zone of the machine it runs on. That is how code can pass on your laptop and fail on the server.

## Limits worth knowing

- **2038.** A signed 32-bit counter runs out at 03:14:07 UTC on 19 January 2038. Use 64 bits. MySQL's `TIMESTAMP` column type has this limit, and `DATETIME` does not.
- **Before 1970.** Negative timestamps are valid. `-86400` is 31 December 1969.
- **Leap seconds.** Unix time leaves them out, so every day has exactly 86,400 seconds.

## Timestamp or ISO string?

Use a number to sort, subtract or save space. Use an ISO 8601 string in JSON that people will read. [ISO 8601 dates in JSON APIs](/blog/iso-8601-dates-json-api-formatting) shows how to write those safely.
