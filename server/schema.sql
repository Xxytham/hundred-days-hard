-- The server's database (Cloudflare D1). Tables are only ever added.
-- Head to head: two phones finding each other (rows live a few minutes), and each pair's two locked boxes.
CREATE TABLE IF NOT EXISTS waits (
  id TEXT PRIMARY KEY, net TEXT NOT NULL,   -- random, and a hash of the network it's asking from
  c TEXT NOT NULL, show TEXT, ok TEXT,      -- the promise of its key, the key, and its yes
  peer TEXT, gone INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS waits_net ON waits (net, at);
CREATE TABLE IF NOT EXISTS pairs (
  id TEXT PRIMARY KEY, key_hash TEXT NOT NULL,  -- both worked out from the key only the two phones have
  box0 TEXT, box1 TEXT, at0 INTEGER, at1 INTEGER,  -- what each phone shares, unreadable here
  at INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0  -- 1 = one of them left
);
-- The two of a pair training at the same time (v1.20): each one's workout as it goes, as locked as the boxes. A table of its
-- own, because it changes with every set. Not handed out once it's twelve hours old, and gone with the pair
CREATE TABLE IF NOT EXISTS lives (id TEXT PRIMARY KEY, box0 TEXT, box1 TEXT, at0 INTEGER, at1 INTEGER);
-- A party on everyone's own phone: a seat for each, for a few hours. room is empty until the ones that are there are locked in
CREATE TABLE IF NOT EXISTS seats (
  id TEXT PRIMARY KEY, net TEXT NOT NULL, room TEXT,  -- random and secret to the phone, a hash of its network, and the party
  c TEXT NOT NULL UNIQUE, show TEXT,        -- the promise of its key (that's also what the others know it by), and the key
  box TEXT, at INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0  -- what it shares, unreadable here; 1 = it left
);
CREATE INDEX IF NOT EXISTS seats_net ON seats (net);
CREATE INDEX IF NOT EXISTS seats_room ON seats (room);
-- Two phones that share a head to head find each other from anywhere: a door only their key gives, for as long as a seat waits
CREATE TABLE IF NOT EXISTS doors (id TEXT PRIMARY KEY, door TEXT NOT NULL); -- seats.id
CREATE INDEX IF NOT EXISTS doors_door ON doors (door);
-- A pair adding a third person (v1.22). One row for each phone of a pair that's adding (door: what the two know each other by, from
-- the key they share) and one for each phone that looks for a pair and can be a third (door empty; the rest is in waits, under the
-- same id). room is empty until all three are settled at once. Half a day, or a month once there's a yes, so one that was closed at the last moment still hears
CREATE TABLE IF NOT EXISTS thirds (
  id TEXT PRIMARY KEY, net TEXT NOT NULL, door TEXT NOT NULL DEFAULT '', room TEXT,
  c TEXT NOT NULL, show TEXT, box TEXT,      -- the promise of its key, the key, and what it tells the other two, unreadable here
  ok INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, gone INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS thirds_net ON thirds (net, at);
CREATE INDEX IF NOT EXISTS thirds_room ON thirds (room);
CREATE INDEX IF NOT EXISTS thirds_door ON thirds (door);

-- The public board (up to v1.9-beta.5) is off. Its tables stay until everyone in them has updated: that deletes their rows.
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
-- How many pairs were made from one connection today (a hash that changes daily, cleared the next day)
CREATE TABLE IF NOT EXISTS joins (who TEXT PRIMARY KEY, day INTEGER NOT NULL, n INTEGER NOT NULL);

-- The weekly board (v1.9-beta.5). players still holds who someone is; everything here goes with them when they leave.
CREATE TABLE IF NOT EXISTS people (
  id TEXT PRIMARY KEY,          -- players.id
  pub TEXT NOT NULL UNIQUE,     -- what others know them by; the id itself is never sent out
  share TEXT NOT NULL,          -- the switches: {weight, bests, run, rows, live}
  run INTEGER NOT NULL DEFAULT 0,  -- longest run of days crossed off, 0 when not shared
  live INTEGER NOT NULL DEFAULT 0  -- last sign of a workout going on, 0 = none
);
CREATE TABLE IF NOT EXISTS weeks (
  id TEXT NOT NULL, week TEXT NOT NULL,  -- whose, and its Monday
  days TEXT NOT NULL,           -- seven of [tasks done, tasks, workouts, new bests]
  score INTEGER NOT NULL,       -- 0 to 100, worked out here
  place INTEGER, won INTEGER,   -- written once the week is over
  PRIMARY KEY (id, week)
);
CREATE INDEX IF NOT EXISTS weeks_week ON weeks (week, score DESC);
CREATE TABLE IF NOT EXISTS wins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, who TEXT NOT NULL, week TEXT NOT NULL,
  k TEXT NOT NULL, n TEXT NOT NULL,  -- best | row | weight | run, and the exercise or distance
  v REAL NOT NULL, r INTEGER NOT NULL DEFAULT 0, u TEXT NOT NULL DEFAULT '', d TEXT NOT NULL, at INTEGER NOT NULL,
  UNIQUE (who, week, k, n)
);
CREATE INDEX IF NOT EXISTS wins_week ON wins (week);
CREATE TABLE IF NOT EXISTS cheers (target TEXT NOT NULL, who TEXT NOT NULL, owner TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (target, who)); -- target: w<win> or p<person>|<week>
CREATE INDEX IF NOT EXISTS cheers_owner ON cheers (owner);
-- The side contest, head to heads, and what someone was last told about
CREATE TABLE IF NOT EXISTS contest (id TEXT NOT NULL, week TEXT NOT NULL, v INTEGER NOT NULL, a INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (id, week)); -- best set (reps or seconds); a = counted by the app
CREATE INDEX IF NOT EXISTS contest_week ON contest (week, v DESC);
CREATE TABLE IF NOT EXISTS duels (id INTEGER PRIMARY KEY AUTOINCREMENT, a TEXT NOT NULL, b TEXT NOT NULL, week TEXT NOT NULL, state TEXT NOT NULL, at INTEGER NOT NULL); -- a asked b: asked | on | no
CREATE INDEX IF NOT EXISTS duels_week ON duels (week);
CREATE TABLE IF NOT EXISTS news (
  id TEXT PRIMARY KEY, seen INTEGER NOT NULL,  -- when they last opened the app
  claps INTEGER NOT NULL, below TEXT NOT NULL DEFAULT '[]',  -- cheers told about up to then, and who was level or behind
  day TEXT, kind TEXT, twice INTEGER NOT NULL DEFAULT 0,  -- the last notification: their date, and what it was
  off INTEGER, push TEXT  -- minutes from UTC, and where to push (home-screen web app only)
);
CREATE TABLE IF NOT EXISTS conf (k TEXT PRIMARY KEY, v TEXT NOT NULL); -- the web push keys
