title: Generating UUID v4 for APIs and databases
summary: One line in each language, and how to store them.
metaTitle: Generate UUID v4 in JavaScript, Python, SQL, Go | ByteToolBox
description: One-line ways to generate a UUID v4 in JavaScript, Python, SQL, Go, Java and the shell, plus how the format works, collisions, and storing them well.
topic: UUID
tool: /uuid
date: 2026-06-24
updated: 2026-12-25
related: generate-uuid-retool-postman-mysql, uuid-vs-auto-increment-primary-keys
---
A version 4 UUID is a random 128-bit ID that any machine can make without asking another one. Most languages build it in, so you rarely need a package. For a quick batch of test data, use the [UUID Generator](/uuid).

## Generate one

```javascript
crypto.randomUUID();
```

This works in Node.js and in every current browser, on HTTPS pages and on localhost.

```python
import uuid
str(uuid.uuid4())
```

```sql
-- PostgreSQL 13 and later
SELECT gen_random_uuid();
```

```go
// github.com/google/uuid
id := uuid.NewString()
```

```java
UUID.randomUUID().toString();
```

```bash
uuidgen
```

In Retool, Postman, MySQL, Databricks or Snowflake, use [these one-liners](/blog/generate-uuid-retool-postman-mysql).

Never build one from `Math.random()`. It isn't made for unique IDs, and its next values can be predicted.

## Reading the format

```text
3f2b8c1e-9a47-4d06-b5e1-7c0d2f6a8b94
              ^    ^
              |    variant: 8, 9, a or b
              version: 4
```

Of the 128 bits, 6 are fixed to mark the version and variant. The other 122 are random. The format is defined in [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562), which replaced RFC 4122 in 2024.

To check a value is a v4 UUID:

```javascript
const isUuidV4 = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

isUuidV4('3f2b8c1e-9a47-4d06-b5e1-7c0d2f6a8b94'); // true
isUuidV4('3f2b8c1e-9a47-1d06-b5e1-7c0d2f6a8b94'); // false
```

## Will two ever be the same?

Not in any system you will build. You would need about 2.7 quintillion UUIDs before the chance of one duplicate reached 50 percent. At a million per second, that takes about 86,000 years.

Real duplicates come from bugs, such as a virtual machine copied with its random state, or a value saved as a constant by mistake. Keep the `PRIMARY KEY` or `UNIQUE` constraint, so the database catches those.

## Where they fit

- **Request IDs.** Make one when the request arrives, pass it along in a header and put it in every log line.
- **Public IDs.** `/invoices/3f2b8c1e-…` doesn't reveal how many invoices you have, and can't be counted through.
- **Records made offline.** A phone can create the ID before it has a connection.
- **Idempotency keys.** Send the same UUID when you retry a payment, so the server can tell it is a retry.

A UUID that is hard to guess is still not permission. Check that the user may see the invoice every time.

## Storing them

Use the database's own type. Text takes more than twice the space, and indexes grow with it.

| Database | Type | Size |
|---|---|---|
| PostgreSQL | `uuid` | 16 bytes |
| MySQL | `BINARY(16)` with `UUID_TO_BIN()` | 16 bytes |
| SQL Server | `uniqueidentifier` | 16 bytes |
| SQLite | `BLOB` | 16 bytes |
| Any, as text | `CHAR(36)` | 36 bytes |

If you do store text, choose lower case and stick to it. To a text column, `3F2B…` and `3f2b…` are two different IDs.

## Version 4 or version 7?

Version 4 is fully random. Version 7 starts with the time in milliseconds, so new IDs sort after old ones and database indexes stay compact. For the main key of a large table, choose 7. When the time a record was made should stay private, choose 4. PostgreSQL 18 has `uuidv7()` built in, and most languages have a library.

[UUID vs auto-increment](/blog/uuid-vs-auto-increment-primary-keys) compares both with plain integers.
