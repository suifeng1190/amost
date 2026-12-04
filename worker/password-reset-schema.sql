CREATE TABLE IF NOT EXISTS password_resets (
  request_tag TEXT PRIMARY KEY,
  account TEXT NOT NULL,
  digest TEXT NOT NULL,
  credential_hash TEXT NOT NULL,
  sent_at INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  remaining INTEGER NOT NULL
);
