CREATE TABLE IF NOT EXISTS draftboxes (
  account TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  document TEXT NOT NULL,
  updated INTEGER NOT NULL
);
