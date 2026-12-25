title: UUID vs auto-increment: choosing a primary key
summary: Size, speed and safety, and when to use both.
metaTitle: UUID vs Auto-increment Primary Keys Compared | ByteToolBox
description: Integers are smaller and faster, UUIDs can be made anywhere and reveal nothing. Compare size, inserts and safety, and see when UUID v7 or both is best.
topic: UUID
tool: /uuid
date: 2025-09-04
updated: 2026-12-25
related: generate-uuid-v4-api-database-keys, json-best-practices-api-development
---
Use an auto-increment `BIGINT` when one database creates every row. Use a UUID when rows are created in more than one place, or when the ID appears in public. If the table will be large and you want a UUID, use version 7. Many systems use both: an integer inside, and a UUID for the outside world.

## Side by side

| | `BIGINT` | UUID v4 | UUID v7 |
|---|---|---|---|
| Size | 8 bytes | 16 bytes | 16 bytes |
| Created by | The database | Anyone | Anyone |
| Insert order | In order | Random | Roughly in order |
| Reveals | How many rows, and growth | Nothing | When it was created |
| Can be guessed | Yes | No | Hard |
| Easy to read aloud | Yes | No | No |

## Why random keys slow down inserts

A primary key index is kept sorted. New integers go at the end, so the database writes to the same few pages, and those are already in memory.

Random v4 UUIDs land all over the index. Once the index is bigger than memory, each insert may need a different page read from disk, and pages split and stay half empty. It is worse in MySQL's InnoDB and in SQL Server's default setup, because the whole row is stored in primary key order, and every other index holds a copy of the key.

On a table of a few hundred thousand rows you are unlikely to notice. At hundreds of millions, you will.

Version 7 fixes most of this. It starts with a timestamp, so new keys land near the end, much like integers.

SQL Server is the exception. It sorts its `uniqueidentifier` type by the last bytes first, so version 7 values still land all over the index. Use `NEWSEQUENTIALID()` there, or keep an integer as the clustered key.

## Why integers cause trouble in public

- **They can be counted.** If your order is 1041 on Monday and 1108 on Friday, a competitor knows your week.
- **They invite guessing.** Changing `/invoices/1041` to `/invoices/1042` should fail your permission check. If someone forgot that check, integers make the hole easy to find.
- **They clash.** Merge two databases and both have a user number 5.

UUIDs make the second problem harder to exploit. They don't replace the permission check.

## When integers are the right choice

- One database, and only it creates rows
- Large join tables, where key size adds up
- Internal tables nobody outside sees
- Rows that people talk about, like ticket 5120

```sql
CREATE TABLE tickets (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title text NOT NULL
);
```

Use `BIGINT`, not `INT`. A 32-bit `INT` stops at 2,147,483,647, and changing it on a busy table is a bad week.

## When UUIDs are the right choice

- Phones or browsers create records offline
- Several services or regions create rows without talking to each other
- You will merge data from many databases
- The client needs the ID before the insert, for example to retry safely

```sql
-- PostgreSQL 18 and later. Before that, use gen_random_uuid() for v4,
-- or make a v7 in your application.
CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  total_cents bigint NOT NULL
);
```

Store it in the native type, never as text. [Generating UUID v4](/blog/generate-uuid-v4-api-database-keys) lists the type for each database.

## Using both

Keep the integer for joins, and show the UUID in URLs and APIs.

```sql
CREATE TABLE invoices (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  public_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  total_cents bigint NOT NULL
);
```

You pay for one more index, and the public ID has to be looked up once per request. In return, joins stay small and nothing leaks. Make sure the integer never slips into an API response.

## Changing later

Going from integers to UUIDs means changing every foreign key, so decide early. If you are already live, adding a `public_id` column gets you most of the benefit without touching the primary key. Add it with a default, fill in old rows in batches, then switch the URLs.

Need sample values to try it? The [UUID Generator](/uuid) makes up to 1,000 at a time.
