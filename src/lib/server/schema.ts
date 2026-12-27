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
`
];
