# Budgettr — Database Architecture

Handoff doc for moving the database from Hostinger MySQL to Google Cloud
(Cloud Run app + Cloud SQL for MySQL).

## 1. Overview

- **Engine:** MySQL 8 (MariaDB also works — code handles both).
- **Driver:** `mysql2` (Node.js), one connection pool from `DATABASE_URL`.
- **Tables:** 3 — `users`, `budgets`, `sessions`.
- **Design:** one row of JSON per user. All finance data (categories,
  transactions, bills, goals, settings) lives in a single `JSON` column
  `budgets.state`. No per-transaction tables.
- **Schema creation:** automatic on server start (`initSchema()` in
  `backend/db.js`, `CREATE TABLE IF NOT EXISTS`). The `sessions` table is
  auto-created by `express-mysql-session` in production. Empty database is
  enough — no migration tool needed.

```
users (1) ──────── (1) budgets          sessions (standalone)
  id  PK  ◄── FK ──  user_id PK           session_id PK
  username UNIQUE    state JSON           expires
  password_hash      updated_at           data  (holds userId, username)
  created_at
```

## 2. Tables (exact DDL)

### `users`

```sql
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,          -- bcrypt hash
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

- `username`: 3–32 chars, `[a-zA-Z0-9_]` (validated in `backend/validate.js`).
- Passwords never stored in plain text — bcrypt only.

### `budgets`

```sql
CREATE TABLE IF NOT EXISTS budgets (
  user_id    INT PRIMARY KEY,
  state      JSON NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_budgets_user FOREIGN KEY (user_id)
    REFERENCES users(id) ON DELETE CASCADE
);
```

- Exactly one row per user (1:1). Deleting a user deletes their budget.
- Written with upsert: `INSERT ... ON DUPLICATE KEY UPDATE`.

### `sessions` (created by `express-mysql-session`)

```sql
CREATE TABLE IF NOT EXISTS sessions (
  session_id VARCHAR(128) COLLATE utf8mb4_bin NOT NULL,
  expires    INT(11) UNSIGNED NOT NULL,
  data       MEDIUMTEXT COLLATE utf8mb4_bin,
  PRIMARY KEY (session_id)
) ENGINE=InnoDB;
```

- Login sessions, 30-day cookie. `data` JSON holds `userId` and `username`.
- Safe to NOT migrate — users just log in again.

## 3. `budgets.state` JSON shape

```jsonc
{
  "version": 1,
  "settings": {
    "theme": "dark",              // "dark" | "light"
    "lang": "ar",                 // "ar" | "en" (optional)
    "monthlyBudget": 0,           // number
    "categoryBudgets": { "c_groc": 500 }   // categoryId -> monthly limit
  },
  "categories": [
    { "id": "c_salary", "name": "Salary", "type": "income",  "color": "#22c55e" },
    { "id": "c_rent",   "name": "Rent",   "type": "expense", "color": "#ef4444" }
  ],
  "transactions": [
    { "id": "t_...", "type": "expense",   // "income" | "expense"
      "amount": 25.5, "categoryId": "c_groc",
      "date": "2026-11-03",               // YYYY-MM-DD
      "note": "" }
  ],
  "bills": [
    { "id": "b_...", "name": "Internet", "amount": 30,
      "dueDate": "2026-11-15",
      "recurring": "monthly",             // "none" | "weekly" | "monthly" | "yearly"
      "categoryId": "c_util",
      "paid": false,                      // used only when recurring = "none"
      "history": [ { "due": "2026-10-15", "paidOn": "2026-10-14", "amount": 30 } ] }
  ],
  "goals": [
    { "id": "g_...", "name": "Car", "target": 5000,
      "deadline": "2027-06-01",           // or null
      "contributions": [ { "id": "ct_...", "amount": 200, "date": "2026-10-01" } ] }
  ]
}
```

New users get 12 default categories (`backend/seed.js`), empty lists.

## 4. How the app uses the DB

| Endpoint | SQL |
|---|---|
| `POST /api/auth/signup` | Transaction: `SELECT` username → `INSERT users` → `INSERT budgets` (default state) |
| `POST /api/auth/login` | `SELECT id, password_hash FROM users WHERE username = ?` + bcrypt compare |
| `GET /api/data` | `SELECT state FROM budgets WHERE user_id = ?` (creates default row if missing) |
| `PUT /api/data` | Upsert full `state` JSON. Refuses to overwrite real data with an empty default payload (anti-wipe guard). |
| any request | session read/write in `sessions` |

Guest mode = browser `localStorage` only, never touches DB.

## 5. Environment variables

| Var | Purpose |
|---|---|
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/DBNAME` |
| `SESSION_SECRET` | Long random string, signs cookies |
| `NODE_ENV` | `production` → MySQL session store + secure cookies + `trust proxy` |
| `PORT` | Listen port (Cloud Run sets `PORT=8080` itself) |

## 6. Migration to Google Cloud (Cloud Run + Cloud SQL)

1. **Create Cloud SQL instance**: MySQL 8.0, create database (e.g. `budgettr`)
   and a user.
2. **Export from Hostinger** (phpMyAdmin → Export → SQL, or):
   ```bash
   mysqldump -h <hostinger-remote-host> -u <user> -p --single-transaction \
     --no-tablespaces <dbname> users budgets > budgettr.sql
   ```
   (`sessions` skipped on purpose — users re-login.)
3. **Import into Cloud SQL**: upload `budgettr.sql` to a Cloud Storage bucket →
   Cloud SQL → Import. Or skip import entirely for a fresh start — app creates
   tables on boot.
4. **Connect Cloud Run → Cloud SQL**: add the Cloud SQL connection to the
   service (`--add-cloudsql-instances PROJECT:REGION:INSTANCE`). App reaches it
   via Unix socket `/cloudsql/PROJECT:REGION:INSTANCE`. `backend/db.js` passes
   `DATABASE_URL` straight to `mysql.createPool`, so either:
   - use a socket URL: `mysql://USER:PASS@localhost/DBNAME?socketPath=/cloudsql/PROJECT:REGION:INSTANCE`, or
   - change `db.js` to build the pool from separate vars (`DB_USER`, `DB_PASS`,
     `DB_NAME`, `socketPath`).
5. **Secrets**: put `DATABASE_URL` / `SESSION_SECRET` in Secret Manager, map to
   env vars on the Cloud Run service. Never commit them.
6. **Cloud Run settings**: `NODE_ENV=production`; start command `npm start`.
   HTTPS is automatic, so secure cookies work.
7. **Verify**: sign up a test user, add a transaction, reload → data persists;
   check row count `SELECT COUNT(*) FROM users;` matches old DB.

## 7. Notes / gotchas

- JSON column: MySQL returns object, MariaDB returns string — code handles both.
- Charset: use `utf8mb4` (Arabic notes/category names).
- Pool size: `mysql2` default 10 connections. Cloud SQL small tiers have low
  max connections — keep Cloud Run max instances × 10 under the limit.
- Whole state rewritten on every save (last write wins). Fine for single-user
  accounts; request body limit 5 MB.
