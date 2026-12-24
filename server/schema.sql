-- The leaderboard's database (Cloudflare D1). Only what the board shows, plus what proves an entry is yours.
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,          -- random, made by the app
  key_hash TEXT NOT NULL,       -- SHA-256 of the app's secret key, so only that app can change or delete the entry
  name TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE, -- the name boiled down, so "Sam" and "s a m" can't both exist
  climb REAL NOT NULL DEFAULT 0,
  strong REAL,                  -- percentile, null until there's something to compare
  watch INTEGER NOT NULL DEFAULT 0,
  last TEXT,                    -- date of the latest workout
  created INTEGER NOT NULL,
  updated INTEGER NOT NULL,
  day INTEGER NOT NULL,         -- the day (since 1970) the two below were taken: a score can only rise so much in a day
  climb0 REAL NOT NULL DEFAULT 0,
  strong0 REAL,
  hidden INTEGER NOT NULL DEFAULT 0  -- 1 = the name was taken off the board; a new name brings the entry back
);
CREATE INDEX IF NOT EXISTS by_climb ON players (climb DESC);
CREATE INDEX IF NOT EXISTS by_strong ON players (strong DESC);
-- How many people joined from one connection today (a hash that changes daily, cleared the next day)
CREATE TABLE IF NOT EXISTS joins (who TEXT PRIMARY KEY, day INTEGER NOT NULL, n INTEGER NOT NULL);
