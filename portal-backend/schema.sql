-- Price Point Outlet Corporate Brain & Employee Portal (Cloudflare D1: ppo-corporate-brain)
-- Apply: npx wrangler d1 execute ppo-corporate-brain --remote --file=portal-backend/schema.sql

CREATE TABLE IF NOT EXISTS documents (
  slug        TEXT PRIMARY KEY,                 -- e.g. '00_MASTER_CORPORATE_WIKI_INDEX', 'canonical-facts', 'staff-welcome'
  title       TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'markdown', -- 'markdown' | 'json'
  audience    TEXT NOT NULL DEFAULT 'brain',    -- 'brain' (admins only) | 'staff' (staff + admins)
  sort_order  INTEGER NOT NULL DEFAULT 100,
  content     TEXT NOT NULL DEFAULT '',
  revision    INTEGER NOT NULL DEFAULT 1,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by  TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE IF NOT EXISTS document_revisions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  slug        TEXT NOT NULL,
  revision    INTEGER NOT NULL,
  content     TEXT NOT NULL,
  updated_at  TEXT NOT NULL,
  updated_by  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_revisions_slug ON document_revisions(slug, revision DESC);

CREATE TABLE IF NOT EXISTS staff (
  email       TEXT PRIMARY KEY,                 -- lowercase Google account email
  name        TEXT NOT NULL DEFAULT '',
  active      INTEGER NOT NULL DEFAULT 1,
  added_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  added_by    TEXT NOT NULL DEFAULT 'system'
);

CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  email       TEXT NOT NULL,
  action      TEXT NOT NULL,
  target      TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_log(at DESC);

CREATE TABLE IF NOT EXISTS backup_runs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  ok          INTEGER NOT NULL,
  summary     TEXT NOT NULL DEFAULT '',
  lint_errors   INTEGER NOT NULL DEFAULT 0,
  lint_warnings INTEGER NOT NULL DEFAULT 0,
  report      TEXT NOT NULL DEFAULT '{}'   -- JSON lint + deadline radar report (Tier 3)
);

CREATE TABLE IF NOT EXISTS todos (
  id           TEXT PRIMARY KEY,                  -- e.g. 'TODO-01'
  title        TEXT NOT NULL,
  domain       TEXT NOT NULL DEFAULT '',
  priority     TEXT NOT NULL DEFAULT 'MEDIUM',    -- 'HIGH' | 'MEDIUM' | 'LOW'
  status       TEXT NOT NULL DEFAULT 'OPEN',      -- 'OPEN' | 'IN_PROGRESS' | 'TRIGGERED' | 'SHELVED' | 'DONE'
  owner        TEXT NOT NULL DEFAULT 'Amanda Fekete',
  due_date     TEXT NOT NULL DEFAULT '',          -- YYYY-MM-DD or ''
  decision_id  TEXT NOT NULL DEFAULT '',          -- optional link to decisions.id (e.g. 'DEC-001')
  evidence     TEXT NOT NULL DEFAULT '',          -- Drive folder / filing # / Gmail ID
  notes        TEXT NOT NULL DEFAULT '',
  completed_at TEXT NOT NULL DEFAULT '',
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by   TEXT NOT NULL DEFAULT 'system'
);
CREATE INDEX IF NOT EXISTS idx_todos_status ON todos(status, priority);

CREATE TABLE IF NOT EXISTS decisions (
  id                  TEXT PRIMARY KEY,           -- e.g. 'DEC-001'
  date                TEXT NOT NULL,              -- YYYY-MM-DD
  title               TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'ACTIVE', -- 'ACTIVE' | 'REVISIT' | 'SUPERSEDED'
  decided_by          TEXT NOT NULL DEFAULT 'Amanda Fekete',
  options_considered  TEXT NOT NULL DEFAULT '',
  rationale           TEXT NOT NULL DEFAULT '',
  review_date         TEXT NOT NULL DEFAULT '',   -- YYYY-MM-DD or ''
  evidence            TEXT NOT NULL DEFAULT '',
  created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by          TEXT NOT NULL DEFAULT 'system'
);
CREATE INDEX IF NOT EXISTS idx_decisions_date ON decisions(date DESC);

CREATE TABLE IF NOT EXISTS contacts (
  id            TEXT PRIMARY KEY,                 -- e.g. 'CON-001'
  name          TEXT NOT NULL,
  organization  TEXT NOT NULL DEFAULT '',
  category      TEXT NOT NULL DEFAULT 'Other',    -- Accounting/CPA | Banking | Insurance | Landlord | Economic Dev | Workforce | Grants | B2G/State | Charitable | Supplier/Freight | Other
  email         TEXT NOT NULL DEFAULT '',
  phone         TEXT NOT NULL DEFAULT '',
  address       TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'ACTIVE',   -- ACTIVE | INACTIVE
  last_contact  TEXT NOT NULL DEFAULT '',         -- YYYY-MM-DD or ''
  notes         TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by    TEXT NOT NULL DEFAULT 'system'
);
CREATE INDEX IF NOT EXISTS idx_contacts_cat ON contacts(status, category, name);

CREATE TABLE IF NOT EXISTS accounts_map (
  id               TEXT PRIMARY KEY,              -- e.g. 'ACC-001'
  service          TEXT NOT NULL,
  category         TEXT NOT NULL DEFAULT 'Other', -- Cloud/Web | Email/Workspace | Banking/POS | Tax/State | B2G/Federal | Social/Marketing | Insurance/Lease | Other
  login_identifier TEXT NOT NULL DEFAULT '',      -- username/email label ONLY — NEVER passwords or secrets
  mfa_holder       TEXT NOT NULL DEFAULT 'Amanda Fekete',
  recovery_method  TEXT NOT NULL DEFAULT '',
  url              TEXT NOT NULL DEFAULT '',
  notes            TEXT NOT NULL DEFAULT '',
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by       TEXT NOT NULL DEFAULT 'system'
);
CREATE INDEX IF NOT EXISTS idx_accounts_cat ON accounts_map(category, service);

CREATE TABLE IF NOT EXISTS inbox_queue (
  gmail_id           TEXT PRIMARY KEY,            -- Gmail message ID (deduplication key)
  thread_id          TEXT NOT NULL DEFAULT '',
  received_at        TEXT NOT NULL,               -- YYYY-MM-DD
  sender             TEXT NOT NULL DEFAULT '',
  subject            TEXT NOT NULL DEFAULT '',
  snippet            TEXT NOT NULL DEFAULT '',
  matched_rule       TEXT NOT NULL DEFAULT '',
  suggested_category TEXT NOT NULL DEFAULT '',
  status             TEXT NOT NULL DEFAULT 'PENDING', -- PENDING | APPROVED | DISMISSED
  created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  resolved_at        TEXT NOT NULL DEFAULT '',
  resolved_by        TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_inbox_status ON inbox_queue(status, received_at DESC);

CREATE TABLE IF NOT EXISTS monthly_metrics (
  month           TEXT PRIMARY KEY,               -- YYYY-MM (e.g. '2026-11')
  net_store_sales REAL NOT NULL DEFAULT 0,
  other_revenue   REAL NOT NULL DEFAULT 0,
  cogs            REAL NOT NULL DEFAULT 0,
  opex            REAL NOT NULL DEFAULT 0,
  truckloads      INTEGER NOT NULL DEFAULT 0,
  cash_eoy        REAL NOT NULL DEFAULT 0,
  heloc_balance   REAL NOT NULL DEFAULT 0,
  notes           TEXT NOT NULL DEFAULT '',
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_by      TEXT NOT NULL DEFAULT 'system'
);
