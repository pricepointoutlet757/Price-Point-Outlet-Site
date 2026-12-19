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
