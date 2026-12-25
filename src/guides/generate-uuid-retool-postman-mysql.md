title: How to generate a UUID in Retool, Postman and MySQL
summary: The exact line for each, plus Databricks, Snowflake and SQL Server.
metaTitle: Generate a UUID in Retool, Postman, MySQL, Databricks
description: The line that makes a UUID in Retool, Postman, MySQL, Databricks, Snowflake and SQL Server, with the traps in each, such as MySQL making version 1.
topic: UUID
tool: /uuid
date: 2026-12-25
updated: 2026-12-25
related: generate-uuid-v4-api-database-keys, uuid-vs-auto-increment-primary-keys
---
Most tools have a UUID maker built in, but each has its own name for it. Watch two things: whether you get the random kind (version 4), and whether you get a new value each time.

| Where | Write | Version |
|---|---|---|
| Retool | `{{ uuid.v4() }}` | 4 |
| Postman | `{{$guid}}` | 4 |
| MySQL | `UUID()` | 1, not random |
| PostgreSQL | `gen_random_uuid()` | 4 |
| Databricks | `uuid()` | 4 |
| Snowflake | `UUID_STRING()` | 4 |
| SQL Server | `NEWID()` | 4 |

Need a handful right now? Use the [UUID Generator](/uuid) and copy them.

## Retool

Retool loads the `uuid` library for you, so there is nothing to install. In a component or a query, put it in double braces.

```text
{{ uuid.v4() }}
```

In a JavaScript query, leave the braces out.

```javascript
const rows = [{ note: 'first' }, { note: 'second' }];
return rows.map((row) => ({ ...row, id: uuid.v4() }));
```

**The same ID for every row?** People have hit this with `{{ uuid.v4() }}` inside a loop in a transformer. The braces are worked out before the code runs, so each turn of the loop gets the same value. Move the code to a JavaScript query and call `uuid.v4()` with no braces.

In a SQL query, don't put quotes around the braces. Retool sends the value separately from the SQL.

```sql
INSERT INTO orders (id, note) VALUES ({{ uuid.v4() }}, {{ noteInput.value }});
```

If the database can make the ID itself, let it. Then a row added outside Retool gets one too.

## Postman

Use `{{$guid}}` anywhere in the URL, headers or body.

```json
{ "orderId": "{{$guid}}" }
```

`{{$randomUUID}}` does the same job. Each one you write makes a new value, even within one request. To use one ID in two places, make it in the pre-request script and save it.

```javascript
pm.variables.set('requestId', pm.variables.replaceIn('{{$guid}}'));
```

Then write `{{requestId}}` in both the header and the body. In a script, `'{{$guid}}'` alone stays as plain text, so `replaceIn` is needed. To use the ID in later requests too, save it with `pm.collectionVariables.set`.

## MySQL

`UUID()` gives version 1, which is built from the clock and the server's network address. It is unique, but not secret: the next one is easy to guess.

```sql
SELECT UUID();
-- 626774d7-0018-11f2-9177-02fc00000001
--               ^ version 1
```

As a key it works well. Store it in 16 bytes, and pass `1` so that the time comes first and new rows sort last.

```sql
CREATE TABLE orders (
  id BINARY(16) PRIMARY KEY DEFAULT (UUID_TO_BIN(UUID(), 1)),
  note VARCHAR(50)
);

INSERT INTO orders (note) VALUES ('first');
SELECT BIN_TO_UUID(id, 1) AS id, note FROM orders;
```

Use the same `1` in both functions. If you mix them, you get a UUID that looks fine and is wrong. This needs MySQL 8.0.13 or later. MariaDB is different: since 10.7 it has a `UUID` column type.

### Version 4 in MySQL

MySQL has no function for it. Making it in your application is the simplest way. If it has to be SQL, this function builds one from random bytes.

```sql
DELIMITER //
CREATE FUNCTION uuid_v4() RETURNS CHAR(36) NOT DETERMINISTIC NO SQL
BEGIN
  DECLARE h CHAR(32) DEFAULT LOWER(HEX(RANDOM_BYTES(16)));
  RETURN CONCAT_WS('-',
    SUBSTR(h, 1, 8),
    SUBSTR(h, 9, 4),
    CONCAT('4', SUBSTR(h, 14, 3)),
    CONCAT(SUBSTR('89ab', 1 + (CONV(SUBSTR(h, 17, 1), 16, 10) & 3), 1), SUBSTR(h, 18, 3)),
    SUBSTR(h, 21, 12));
END //
DELIMITER ;

SELECT uuid_v4();
```

Store it with `UUID_TO_BIN(uuid_v4())`, without the `1`. The swap only helps version 1. MySQL doesn't allow your own functions in a column's `DEFAULT`, so call it in the `INSERT`.

## Databricks and Snowflake

```sql
-- Databricks
SELECT uuid() AS id, * FROM new_orders;

-- Snowflake
SELECT UUID_STRING() AS id, * FROM new_orders;
```

Databricks marks `uuid()` as non-deterministic, which means that running the query again gives new IDs. A view with `uuid()` in it has different IDs every time someone reads it. Write the result to a table first, then join on it.

## SQL Server and Windows

`NEWID()` is random. `NEWSEQUENTIALID()` goes up in order, which keeps indexes compact, but it only works as a column default.

```sql
CREATE TABLE orders (
  id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWSEQUENTIALID(),
  note NVARCHAR(50)
);
```

It is built on the Windows function `UuidCreateSequential`, which uses the computer's network address. Microsoft warns that the next value can be guessed, so don't use it where an ID has to stay private. In C or C++, `UuidCreate` is the random one.

## A UUID is not an API key

A UUID names a thing. An API key proves who is asking, so it should be longer, stored only as a hash, and easy to replace. Make one from 32 random bytes instead.

```bash
openssl rand -hex 32
```

For JavaScript, Python, Go and Java, see [Generating UUID v4](/blog/generate-uuid-v4-api-database-keys).
