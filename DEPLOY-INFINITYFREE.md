# Deploying to InfinityFree

InfinityFree is shared PHP hosting: FTP-only file access (no SSH, no Composer/npm on
the server, no Docker), one MySQL database per account, and no environment-variable
dashboard. That shapes every step below.

**Strategy: same origin.** Serve the built React app and the PHP API from the same
domain (`yoursite.infinityfreeapp.com/` for the app, `.../api/` for the backend)
instead of splitting them across two hosts. That sidesteps the cross-origin cookie
problem entirely — no `SameSite=None`, no CORS headers to get right, just a normal
session cookie.

## 0. What you'll have when you're done

```
yoursite.infinityfreeapp.com/          → built React app (static files)
yoursite.infinityfreeapp.com/api/...   → PHP backend (same endpoints as local dev)
InfinityFree MySQL                     → same schema as sql/01-schema.sql
```

## 1. Create the hosting account

1. Sign up / log in at infinityfree.com, create a hosting account, pick your free
   subdomain (e.g. `yoursite.infinityfreeapp.com`) or attach a domain you own.
2. In the control panel, open **MySQL Databases** → create a database. InfinityFree
   auto-names it `if0_XXXXXXX_something` and gives you a host like
   `sqlXXX.infinityfree.com` — you can't pick `instagym` as the name, that's fine.
   Note down: DB host, DB name, DB user, DB password.
3. Open **FTP Accounts** and note the FTP host (`ftp.infinityfree.com` or similar),
   username (`if0_XXXXXXX`), and password.
4. Under **SSL/TLS** (or **HTTPS**), enable the free AutoSSL certificate for your
   domain/subdomain — needed so `secure` cookies work. This can take a few minutes
   to a few hours to activate; you can continue the other steps while it provisions.

## 2. Import the database schema

InfinityFree's free tier doesn't allow remote MySQL connections from your laptop —
import through their web-based phpMyAdmin instead (linked from the MySQL Databases
page in the control panel).

**InfinityFree's database creation UI defaults to `latin1_swedish_ci`.** Before
importing anything, check (or set) the database's collation to
`utf8mb4_unicode_ci` — phpMyAdmin's **Operations** tab for the database has a
"Collation" dropdown for exactly this. Every table below relies on that default,
since a shared-hosting DB user typically can't run `CREATE DATABASE` or
`ALTER DATABASE` themselves.

**Fresh/empty database (recommended):** import `sql/full-import-infinityfree.sql`
— it's `schema.sql` and `seed.sql` merged into one file, with the `CREATE
DATABASE`/`USE` lines stripped (phpMyAdmin already runs against whichever
database you have selected). In phpMyAdmin: select your database → **Import**
tab → upload `sql/full-import-infinityfree.sql` → Go. One import, 16 tables, 8
demo exercises — verified end-to-end against a database seeded with
`utf8mb4_unicode_ci` from creation.

**If you already ran the old `schema.sql`** and see
`#1005 - Can't create table ... (errno: 150 "Foreign key constraint is
incorrectly formed")` on `workout_session_exercises`: that's this same
`latin1_swedish_ci` default at work — every table silently inherited it except
`workout_session_exercises`, which asked for `utf8mb4` explicitly, so the
foreign key to `exercises.id` fails on a collation mismatch. Recover with:

1. Run `sql/fix-charset-infinityfree.sql` once via phpMyAdmin's SQL tab — it
   converts the tables that already exist to `utf8mb4_unicode_ci` and prints
   their collations at the end so you can confirm before moving on.
2. Re-import `sql/01-schema.sql` (not the merged file) — `CREATE TABLE IF NOT
   EXISTS` skips the tables just fixed and creates the rest correctly.
3. Import `sql/02-seed.sql` separately for the demo exercises.

## 3. Point the backend at the real database

Shared hosting has no env-var UI, so credentials go in a small gitignored file
instead of being hardcoded into tracked source.

Create `backend/config/env.local.php` locally (this file is in `.gitignore` — it
will never get committed):

```php
<?php
define('DB_HOST', 'sqlXXX.infinityfree.com');   // from step 1
define('DB_PORT', '3306');
define('DB_NAME', 'if0_XXXXXXX_instagym');      // from step 1
define('DB_USER', 'if0_XXXXXXX');               // from step 1
define('DB_PASS', 'your_db_password');          // from step 1

// Same-origin deploy: no cross-site cookie needed.
define('SESSION_COOKIE_SAMESITE', 'Lax');
define('SESSION_COOKIE_SECURE', 'true');        // requires the SSL cert from step 1
```

**Use `define()`, not `putenv()`.** InfinityFree's PHP sandboxes
`putenv()`/`getenv()` — a value set with `putenv()` in this same file can come
back `false` from `getenv()` later in the very same request, even though the
file loaded correctly. `backend/config/bootstrap.php` defines an `app_env()`
helper that checks a `define()`'d constant first and only falls back to
`getenv()` for local Docker dev (which sets real process-level env vars via
`docker-compose.yml`, unaffected by this). Every backend file already reads
config through `app_env()`, so no other backend code changes are needed —
just use `define()` in this file.

`backend/config/bootstrap.php` already loads this file automatically if present, so
no other backend code changes are needed.

## 4. Build the frontend for production

```bash
cd frontend
```

Edit (or create) `frontend/.env.production`:

```
VITE_API_URL=/api
```

Using a relative path — not `http://localhost:8090/api` — is what makes this a
same-origin deploy: the built app will call whatever domain it's served from.

```bash
npm install
npm run build
```

This produces `frontend/dist/` — the static files you'll upload.

## 5. Add SPA + API routing (`.htaccess`)

The React app uses client-side routing (`/programs`, `/workout/2`, etc.), so Apache
needs to serve `index.html` for any path that isn't a real file — except `/api/...`,
which must keep hitting the actual PHP files.

Create `frontend/dist/.htaccess` (add it after `npm run build`, since `dist/` is
gitignored and rebuilt each time):

```apache
Options -Indexes
RewriteEngine On

# Let /api/* resolve to real files (the PHP backend)
RewriteCond %{REQUEST_URI} ^/api/ [NC]
RewriteRule ^ - [L]

# Everything else that isn't a real file/dir falls back to the SPA shell
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
```

## 6. Upload via FTP

Connect FileZilla (or any FTP client) to the host/user/password from step 1. The
account's web root is `htdocs/`.

**InfinityFree's FTP only lets you write inside `htdocs/`** — the account root
above it is shown but flagged "DO NOT UPLOAD FILES HERE" and isn't writable, so
`config/` has to live *inside* `htdocs/` alongside `api/`, not as a sibling of it.

Each endpoint (e.g. `backend/public/api/auth/login.php`) reaches its config via
`require_once __DIR__ . '/../../config/bootstrap.php'` — two directories up
from `api/<group>/`. That resolves to whatever sits next to `api/`, so
`config/` goes inside `htdocs/`, as a sibling of `api/`:

```
account root/            ← not writable over FTP, nothing goes here
  htdocs/
    index.html            ← from frontend/dist/
    .htaccess              ← from frontend/dist/ (step 5)
    assets/                ← from frontend/dist/
    api/                    ← contents of backend/public/api/
      auth/login.php ...
      ...
    config/                 ← contents of backend/config/ (includes your env.local.php)
      bootstrap.php ...
      .htaccess              ← denies HTTP access to this folder (already in the repo)
```

Because `config/` now sits inside the web root, its `.htaccess`
(`backend/config/.htaccess`, already tracked in the repo) is what keeps
`env.local.php` and your DB credentials from being reachable over HTTP —
upload it along with the rest of `config/`. After deploying, confirm
`https://yoursite.infinityfreeapp.com/config/env.local.php` returns a 403,
not your credentials.

`backend/public/index.php` itself isn't needed in production — it's just a local
dev landing page — so you only need the `api/` subfolder from `backend/public/`.

If any endpoint fails with a "failed to open stream" / include error after
upload, it means `config/` isn't two directories above the failing file —
re-check it sits inside `htdocs/`, next to `api/`.

Uploading one file at a time over FTP for dozens of PHP files is slow. Faster path:
zip `backend/config/` and `backend/public/api/` locally, upload the zips via FTP or
the control panel's **File Manager**, then use File Manager's **Extract** action to
unzip server-side — both zips extract into `htdocs/` (`backend/config/`'s zip
becomes `htdocs/config/`, `backend/public/api/`'s zip becomes `htdocs/api/`).

## 7. Verify

1. Visit `https://yoursite.infinityfreeapp.com/api/auth/me.php` directly — you
   should get `{"error":"Unauthorized"}` as JSON (not a PHP error page). That
   confirms the backend + DB connection work.
2. Visit `https://yoursite.infinityfreeapp.com/` — the React app should load.
3. Register an account, create a program, start a session, log a set, finish it —
   the same flow verified locally. Check that refreshing on `/workout/2` (a
   client-side route) doesn't 404 — that's the `.htaccess` fallback from step 5
   working.

## Known InfinityFree limits worth knowing about

- **~25s max script execution time** and a monthly CPU-seconds/inode cap on free
  accounts — fine for this app's simple queries, but don't expect to run heavy
  batch jobs (e.g. a big JSON exercise import) through a single request.
- **No cron access** on the free tier. Not needed here — nothing in this app is
  scheduled.
- **No remote MySQL access** from outside their network — you can't point a local
  `mysql` client or a database GUI at it directly; phpMyAdmin (in the control
  panel) is the only interface unless you pay for a plan that allows remote access.
- Redeploys are manual FTP uploads — there's no CI/CD here. After any backend or
  frontend change, re-run `npm run build` and re-upload the changed files.
