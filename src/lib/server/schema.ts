// One entry per version of the database. Published entries are never edited.
export const MIGRATIONS = [
	`
CREATE TABLE city (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	region TEXT NOT NULL,
	country TEXT NOT NULL,
	lat REAL NOT NULL,
	lon REAL NOT NULL,
	tz TEXT NOT NULL,
	population INTEGER NOT NULL
) STRICT;
CREATE TABLE city_name (
	city_id INTEGER NOT NULL REFERENCES city(id) ON DELETE CASCADE,
	lang TEXT NOT NULL,
	name TEXT NOT NULL,
	PRIMARY KEY (city_id, lang)
) STRICT, WITHOUT ROWID;
CREATE TABLE city_alias (
	alias TEXT NOT NULL,
	city_id INTEGER NOT NULL REFERENCES city(id) ON DELETE CASCADE,
	PRIMARY KEY (alias, city_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE user (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE jam (
	id INTEGER PRIMARY KEY,
	kind TEXT NOT NULL CHECK (kind IN ('user', 'venue')),
	organizer_id INTEGER REFERENCES user(id),
	title TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	city_id INTEGER NOT NULL REFERENCES city(id),
	area TEXT NOT NULL,
	address TEXT NOT NULL,
	lat REAL NOT NULL,
	lon REAL NOT NULL,
	-- What anyone may see: the exact point, or the centre of its grid cell when seats need approval.
	public_lat REAL NOT NULL,
	public_lon REAL NOT NULL,
	approval INTEGER NOT NULL CHECK (approval IN (0, 1)),
	visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'list')),
	level TEXT NOT NULL DEFAULT 'all',
	cost TEXT NOT NULL DEFAULT 'free',
	capacity INTEGER CHECK (capacity >= 2),
	first_start TEXT NOT NULL,
	end_time TEXT,
	recurrence TEXT CHECK (recurrence IN ('weekly', 'biweekly', 'monthly')),
	confirmed_at INTEGER,
	doubts INTEGER NOT NULL DEFAULT 0,
	created_at INTEGER NOT NULL,
	CHECK (kind = 'venue' OR organizer_id IS NOT NULL),
	CHECK (kind = 'user' OR (confirmed_at IS NOT NULL AND approval = 0 AND capacity IS NULL))
) STRICT;
CREATE INDEX jam_recurring ON jam(id) WHERE recurrence IS NOT NULL;
CREATE VIRTUAL TABLE jam_geo USING rtree(id, south, north, west, east);
CREATE TRIGGER jam_geo_insert AFTER INSERT ON jam BEGIN
	INSERT INTO jam_geo VALUES (new.id, new.public_lat, new.public_lat, new.public_lon, new.public_lon);
END;
CREATE TRIGGER jam_geo_update AFTER UPDATE OF public_lat, public_lon ON jam BEGIN
	UPDATE jam_geo SET south = new.public_lat, north = new.public_lat, west = new.public_lon, east = new.public_lon
	WHERE id = new.id;
END;
CREATE TRIGGER jam_geo_delete AFTER DELETE ON jam BEGIN
	DELETE FROM jam_geo WHERE id = old.id;
END;

CREATE TABLE jam_tag (
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	kind TEXT NOT NULL CHECK (kind IN ('genre', 'need', 'language', 'equipment')),
	key TEXT NOT NULL,
	position INTEGER NOT NULL,
	PRIMARY KEY (jam_id, kind, key)
) STRICT, WITHOUT ROWID;

-- One row per date, so each has its own seats and can be moved or cancelled alone.
CREATE TABLE occurrence (
	id INTEGER PRIMARY KEY,
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	series_date TEXT NOT NULL,
	starts TEXT NOT NULL,
	ends TEXT,
	starts_at INTEGER NOT NULL,
	ends_at INTEGER NOT NULL,
	cancelled INTEGER NOT NULL DEFAULT 0 CHECK (cancelled IN (0, 1)),
	UNIQUE (jam_id, series_date)
) STRICT;
CREATE INDEX occurrence_by_jam ON occurrence(jam_id, ends_at);

CREATE TABLE seat (
	occurrence_id INTEGER NOT NULL REFERENCES occurrence(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	status TEXT NOT NULL CHECK (status IN ('requested', 'approved')),
	created_at INTEGER NOT NULL,
	PRIMARY KEY (occurrence_id, user_id)
) STRICT, WITHOUT ROWID;
`,
	`
ALTER TABLE user ADD COLUMN email TEXT;
ALTER TABLE user ADD COLUMN role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin'));
CREATE UNIQUE INDEX user_email ON user(email);

CREATE TABLE invite (
	id INTEGER PRIMARY KEY,
	code TEXT NOT NULL UNIQUE,
	inviter_id INTEGER REFERENCES user(id) ON DELETE CASCADE,
	role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
	created_at INTEGER NOT NULL,
	expires_at INTEGER NOT NULL,
	used_at INTEGER
) STRICT;
CREATE INDEX invite_by_inviter ON invite(inviter_id);

-- Only hashes: whoever reads the database cannot enter with what it holds.
CREATE TABLE session (
	id INTEGER PRIMARY KEY,
	token_hash TEXT NOT NULL UNIQUE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	device TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	seen_at INTEGER NOT NULL
) STRICT;
CREATE INDEX session_by_user ON session(user_id);

-- An email waiting to be confirmed. 'unknown' and 'taken' can never be: they
-- exist so that the answer is the same whether or not an account exists.
CREATE TABLE challenge (
	id INTEGER PRIMARY KEY,
	purpose TEXT NOT NULL CHECK (purpose IN ('login', 'signup', 'change', 'unknown', 'taken')),
	browser_hash TEXT NOT NULL UNIQUE,
	link_hash TEXT UNIQUE,
	code_hash TEXT NOT NULL,
	attempts INTEGER NOT NULL DEFAULT 0,
	email TEXT NOT NULL,
	name TEXT,
	invite_id INTEGER REFERENCES invite(id) ON DELETE CASCADE,
	user_id INTEGER REFERENCES user(id) ON DELETE CASCADE,
	back TEXT NOT NULL,
	expires_at INTEGER NOT NULL
) STRICT;
`,
	`
-- After this date a recurring jam has no more: it was cancelled as a whole.
ALTER TABLE jam ADD COLUMN last_date TEXT;
-- The one that stays when two entries turn out to be the same venue jam.
ALTER TABLE jam ADD COLUMN merged_into INTEGER REFERENCES jam(id);
CREATE INDEX jam_by_organizer ON jam(organizer_id);

-- Changed by itself, so changes to the whole jam leave its time alone.
ALTER TABLE occurrence ADD COLUMN moved INTEGER NOT NULL DEFAULT 0 CHECK (moved IN (0, 1));

CREATE TABLE seat_new (
	occurrence_id INTEGER NOT NULL REFERENCES occurrence(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	status TEXT NOT NULL CHECK (status IN ('requested', 'approved', 'declined')),
	created_at INTEGER NOT NULL,
	PRIMARY KEY (occurrence_id, user_id)
) STRICT, WITHOUT ROWID;
INSERT INTO seat_new SELECT occurrence_id, user_id, status, created_at FROM seat;
DROP TABLE seat;
ALTER TABLE seat_new RENAME TO seat;
CREATE INDEX seat_by_user ON seat(user_id);

-- Approved once by whoever organises, so not asked again for other dates.
CREATE TABLE trusted (
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	PRIMARY KEY (jam_id, user_id)
) STRICT, WITHOUT ROWID;

CREATE TABLE saved (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, jam_id)
) STRICT, WITHOUT ROWID;

-- Someone says that a venue jam no longer exists. Those of new accounts do not count to hide it.
CREATE TABLE doubt (
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	counts INTEGER NOT NULL CHECK (counts IN (0, 1)),
	created_at INTEGER NOT NULL,
	PRIMARY KEY (jam_id, user_id)
) STRICT, WITHOUT ROWID;

-- History of venue jams. 'before' is what is needed to undo it, in JSON.
CREATE TABLE revision (
	id INTEGER PRIMARY KEY,
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	user_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	kind TEXT NOT NULL CHECK (kind IN ('created', 'edited', 'date', 'merged', 'separated')),
	fields TEXT NOT NULL,
	before TEXT,
	created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX revision_by_jam ON revision(jam_id, id);
CREATE INDEX revision_by_user ON revision(user_id, created_at);
`,
	`
-- What a person says about themselves. Of where they are, only the city.
CREATE TABLE profile (
	user_id INTEGER PRIMARY KEY REFERENCES user(id) ON DELETE CASCADE,
	city_id INTEGER REFERENCES city(id),
	level TEXT CHECK (level IN ('beginner', 'intermediate', 'advanced')),
	bio TEXT NOT NULL DEFAULT '',
	links TEXT NOT NULL DEFAULT '[]'
) STRICT;
CREATE INDEX profile_by_city ON profile(city_id);
CREATE TABLE user_tag (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	kind TEXT NOT NULL CHECK (kind IN ('instrument', 'genre', 'language')),
	key TEXT NOT NULL,
	position INTEGER NOT NULL,
	PRIMARY KEY (user_id, kind, key)
) STRICT, WITHOUT ROWID;
CREATE TABLE trip (
	id INTEGER PRIMARY KEY,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	city_id INTEGER NOT NULL REFERENCES city(id),
	first_day TEXT NOT NULL,
	last_day TEXT NOT NULL,
	note TEXT NOT NULL DEFAULT '',
	CHECK (first_day <= last_day)
) STRICT;
CREATE INDEX trip_by_city ON trip(city_id, last_day);
CREATE INDEX trip_by_user ON trip(user_id);

-- Who may see a jam that is not for everyone.
CREATE TABLE guest (
	jam_id INTEGER NOT NULL REFERENCES jam(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (jam_id, user_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX guest_by_user ON guest(user_id);
`
];
