-- Cloudflare D1 / SQLite Schema for Timeline Photo Showcase
-- Run locally:  npx wrangler d1 execute timeline-photo-db --local --file=./schema.sql
-- Run remotely: npx wrangler d1 execute timeline-photo-db --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT 'Việt Nam',
  theme_color TEXT NOT NULL DEFAULT '#38bdf8',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  url TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_photos_event_order ON photos(event_id, sort_order, created_at);

-- Multi-user TOTP Authenticator accounts (1 primary admin + unlimited editors)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor')),
  totp_secret TEXT NOT NULL,
  last_used_step INTEGER,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Enforce at most one primary admin row cleanly at the SQLite/D1 index level
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_admin
  ON users(role)
  WHERE role = 'admin';

-- Fallback signing key storage if SESSION_SECRET env var is not configured on Cloudflare
CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
