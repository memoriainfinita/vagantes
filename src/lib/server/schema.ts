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
`,
	`
-- The language someone last used, to write to them.
ALTER TABLE user ADD COLUMN lang TEXT NOT NULL DEFAULT 'es';
-- The report that decided it. Plain numbers: they outlive the report, which is erased in time.
ALTER TABLE user ADD COLUMN suspended_by INTEGER;
ALTER TABLE jam ADD COLUMN removed_by INTEGER;

CREATE TABLE block (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	other_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, other_id),
	CHECK (user_id <> other_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX block_by_other ON block(other_id);

-- The chat of a jam, or of two people, the lowest id first.
CREATE TABLE room (
	id INTEGER PRIMARY KEY,
	jam_id INTEGER UNIQUE REFERENCES jam(id) ON DELETE CASCADE,
	low_id INTEGER REFERENCES user(id) ON DELETE CASCADE,
	high_id INTEGER REFERENCES user(id) ON DELETE CASCADE,
	started_by INTEGER REFERENCES user(id) ON DELETE CASCADE,
	created_at INTEGER NOT NULL,
	UNIQUE (low_id, high_id),
	CHECK ((jam_id IS NULL) = (low_id IS NOT NULL AND high_id IS NOT NULL AND low_id < high_id))
) STRICT;
CREATE INDEX room_by_high ON room(high_id);
CREATE INDEX room_by_starter ON room(started_by, created_at);
-- Numbers are never used again, or what is read and what is not would mix.
CREATE TABLE message (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	room_id INTEGER NOT NULL REFERENCES room(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	text TEXT NOT NULL,
	created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX message_by_room ON message(room_id, id);
CREATE INDEX message_by_user ON message(user_id);
-- Someone sees only what came after 'since', the last message there was when they arrived.
CREATE TABLE member (
	room_id INTEGER NOT NULL REFERENCES room(id) ON DELETE CASCADE,
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	since INTEGER NOT NULL DEFAULT 0,
	read_id INTEGER NOT NULL DEFAULT 0,
	muted INTEGER NOT NULL DEFAULT 0 CHECK (muted IN (0, 1)),
	PRIMARY KEY (room_id, user_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX member_by_user ON member(user_id);
INSERT INTO room (jam_id, created_at) SELECT id, created_at FROM jam WHERE kind = 'user';
INSERT INTO member (room_id, user_id) SELECT DISTINCT room.id, seat.user_id
	FROM room JOIN occurrence ON occurrence.jam_id = room.jam_id JOIN seat ON seat.occurrence_id = occurrence.id
	WHERE seat.status = 'approved';

CREATE TABLE report (
	id INTEGER PRIMARY KEY,
	-- To follow it without an account.
	code TEXT NOT NULL UNIQUE,
	reporter_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	email TEXT,
	lang TEXT NOT NULL,
	reason TEXT NOT NULL CHECK (reason IN ('harassment', 'danger', 'impersonation', 'spam', 'other', 'venue')),
	text TEXT NOT NULL,
	person_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	jam_id INTEGER REFERENCES jam(id) ON DELETE SET NULL,
	created_at INTEGER NOT NULL,
	appeal_by TEXT CHECK (appeal_by IN ('reporter', 'reported')),
	appeal_text TEXT,
	appeal_at INTEGER
) STRICT;
CREATE INDEX report_by_person ON report(person_id);
CREATE INDEX report_by_reporter ON report(reporter_id);
CREATE INDEX report_by_jam ON report(jam_id);
-- A copy of the messages chosen by whoever reports.
CREATE TABLE report_message (
	report_id INTEGER NOT NULL REFERENCES report(id) ON DELETE CASCADE,
	message_id INTEGER NOT NULL,
	text TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (report_id, message_id)
) STRICT, WITHOUT ROWID;
-- The first one and, if there is an appeal, the one of the other person.
CREATE TABLE decision (
	id INTEGER PRIMARY KEY,
	report_id INTEGER NOT NULL REFERENCES report(id) ON DELETE CASCADE,
	admin_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	action TEXT NOT NULL CHECK (action IN ('none', 'warn', 'remove', 'suspend', 'withdraw')),
	explanation TEXT NOT NULL,
	created_at INTEGER NOT NULL
) STRICT;
CREATE INDEX decision_by_report ON decision(report_id);
-- Venues that asked not to be listed.
CREATE TABLE closed_place (
	id INTEGER PRIMARY KEY,
	report_id INTEGER NOT NULL,
	city_id INTEGER NOT NULL REFERENCES city(id),
	address TEXT NOT NULL,
	lat REAL NOT NULL,
	lon REAL NOT NULL
) STRICT;
CREATE INDEX closed_place_by_city ON closed_place(city_id);
`,
	`
-- Reminded of the day before (1) and of two hours before (2).
ALTER TABLE seat ADD COLUMN reminded INTEGER NOT NULL DEFAULT 0;
CREATE INDEX occurrence_by_start ON occurrence(starts_at);
-- The last message they were told of outside the app.
ALTER TABLE member ADD COLUMN told INTEGER NOT NULL DEFAULT 0;
-- When they were last told of new jams, and up to which one.
ALTER TABLE user ADD COLUMN digest TEXT;
ALTER TABLE user ADD COLUMN digest_jam INTEGER NOT NULL DEFAULT 0;

-- What the instance needs to remember of itself.
CREATE TABLE setting (
	key TEXT PRIMARY KEY,
	value TEXT NOT NULL
) STRICT, WITHOUT ROWID;

-- What is still to be sent, to an account or only to an address. It goes away once sent.
CREATE TABLE notice (
	id INTEGER PRIMARY KEY,
	user_id INTEGER REFERENCES user(id) ON DELETE CASCADE,
	email TEXT,
	lang TEXT,
	kind TEXT NOT NULL,
	key TEXT,
	data TEXT NOT NULL,
	due_at INTEGER NOT NULL,
	tries INTEGER NOT NULL DEFAULT 0,
	UNIQUE (user_id, key),
	CHECK ((user_id IS NULL) = (email IS NOT NULL AND lang IS NOT NULL))
) STRICT;
CREATE INDEX notice_by_due ON notice(due_at);
-- The kinds someone does not want.
CREATE TABLE quiet (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	kind TEXT NOT NULL,
	PRIMARY KEY (user_id, kind)
) STRICT, WITHOUT ROWID;
-- The browsers that receive them, each one while its session lasts.
CREATE TABLE push (
	session_id INTEGER PRIMARY KEY REFERENCES session(id) ON DELETE CASCADE,
	endpoint TEXT NOT NULL UNIQUE,
	p256dh TEXT NOT NULL,
	auth TEXT NOT NULL,
	created_at INTEGER NOT NULL
) STRICT;

CREATE TABLE follow (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	city_id INTEGER NOT NULL REFERENCES city(id) ON DELETE CASCADE,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (user_id, city_id)
) STRICT, WITHOUT ROWID;
-- None means all.
CREATE TABLE follow_genre (
	user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
	key TEXT NOT NULL,
	position INTEGER NOT NULL,
	PRIMARY KEY (user_id, key)
) STRICT, WITHOUT ROWID;

-- Dates that were full and have a seat again, however it was given up. The app reads and empties it.
CREATE TABLE freed (
	occurrence_id INTEGER PRIMARY KEY,
	user_id INTEGER
) STRICT;
CREATE TRIGGER seat_freed_delete AFTER DELETE ON seat WHEN old.status = 'approved' BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, old.user_id FROM occurrence o JOIN jam ON jam.id = o.jam_id
	WHERE o.id = old.occurrence_id AND capacity = 1 + (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;
CREATE TRIGGER seat_freed_update AFTER UPDATE OF status ON seat
WHEN old.status = 'approved' AND new.status <> 'approved' BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, old.user_id FROM occurrence o JOIN jam ON jam.id = o.jam_id
	WHERE o.id = old.occurrence_id AND capacity = 1 + (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;
CREATE TRIGGER seat_freed_more AFTER UPDATE OF capacity ON jam
WHEN old.capacity IS NOT NULL AND (new.capacity IS NULL OR new.capacity > old.capacity) BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, NULL FROM occurrence o
	WHERE o.jam_id = new.id AND old.capacity <= (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;
`,
	`
-- Another reason, 'illegal'. The table is made again, and those that hang from it with it.
CREATE TABLE report_was AS SELECT * FROM report;
CREATE TABLE report_message_was AS SELECT * FROM report_message;
CREATE TABLE decision_was AS SELECT * FROM decision;
DROP TABLE report_message;
DROP TABLE decision;
DROP TABLE report;
CREATE TABLE report (
	id INTEGER PRIMARY KEY,
	-- To follow it without an account.
	code TEXT NOT NULL UNIQUE,
	reporter_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	email TEXT,
	lang TEXT NOT NULL,
	reason TEXT NOT NULL CHECK (reason IN ('harassment', 'danger', 'impersonation', 'spam', 'illegal', 'other', 'venue')),
	text TEXT NOT NULL,
	person_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	jam_id INTEGER REFERENCES jam(id) ON DELETE SET NULL,
	created_at INTEGER NOT NULL,
	appeal_by TEXT CHECK (appeal_by IN ('reporter', 'reported')),
	appeal_text TEXT,
	appeal_at INTEGER
) STRICT;
CREATE INDEX report_by_person ON report(person_id);
CREATE INDEX report_by_reporter ON report(reporter_id);
CREATE INDEX report_by_jam ON report(jam_id);
CREATE TABLE report_message (
	report_id INTEGER NOT NULL REFERENCES report(id) ON DELETE CASCADE,
	message_id INTEGER NOT NULL,
	text TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	PRIMARY KEY (report_id, message_id)
) STRICT, WITHOUT ROWID;
CREATE TABLE decision (
	id INTEGER PRIMARY KEY,
	report_id INTEGER NOT NULL REFERENCES report(id) ON DELETE CASCADE,
	admin_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	action TEXT NOT NULL CHECK (action IN ('none', 'warn', 'remove', 'suspend', 'withdraw')),
	explanation TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	-- The rule that was broken. Those decided before did not say it.
	rule TEXT
) STRICT;
CREATE INDEX decision_by_report ON decision(report_id);
INSERT INTO report SELECT * FROM report_was;
INSERT INTO report_message SELECT * FROM report_message_was;
INSERT INTO decision SELECT *, NULL FROM decision_was;
DROP TABLE report_was;
DROP TABLE report_message_was;
DROP TABLE decision_was;
`,
	`
-- Numbers of accounts, jams and reports are never used again: what they left behind, a suspension
-- or a link among it, would pass to whoever came next. The tables are made again, with the
-- foreign keys off, and so are the triggers that name them.
DROP TRIGGER jam_geo_insert;
DROP TRIGGER jam_geo_update;
DROP TRIGGER jam_geo_delete;
DROP TRIGGER seat_freed_delete;
DROP TRIGGER seat_freed_update;
DROP TRIGGER seat_freed_more;

CREATE TABLE user_new (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	created_at INTEGER NOT NULL,
	email TEXT,
	role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
	lang TEXT NOT NULL DEFAULT 'es',
	-- The report that decided it. A plain number: it outlives the report, which is erased in time.
	suspended_by INTEGER,
	-- When they were last told of new jams, and up to which one.
	digest TEXT,
	digest_jam INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO user_new SELECT id, name, created_at, email, role, lang, suspended_by, digest, digest_jam FROM user;
DROP TABLE user;
ALTER TABLE user_new RENAME TO user;
CREATE UNIQUE INDEX user_email ON user(email);

CREATE TABLE jam_new (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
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
	-- After this date a recurring jam has no more: it was cancelled as a whole.
	last_date TEXT,
	-- The one that stays when two entries turn out to be the same venue jam.
	merged_into INTEGER REFERENCES jam(id),
	-- The report that decided it, like in 'user'.
	removed_by INTEGER,
	CHECK (kind = 'venue' OR organizer_id IS NOT NULL),
	CHECK (kind = 'user' OR (confirmed_at IS NOT NULL AND approval = 0 AND capacity IS NULL))
) STRICT;
INSERT INTO jam_new SELECT id, kind, organizer_id, title, description, city_id, area, address, lat, lon,
	public_lat, public_lon, approval, visibility, level, cost, capacity, first_start, end_time, recurrence,
	confirmed_at, doubts, created_at, last_date, merged_into, removed_by FROM jam;
DROP TABLE jam;
ALTER TABLE jam_new RENAME TO jam;
CREATE INDEX jam_recurring ON jam(id) WHERE recurrence IS NOT NULL;
CREATE INDEX jam_by_organizer ON jam(organizer_id);

CREATE TABLE report_new (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	-- To follow it without an account.
	code TEXT NOT NULL UNIQUE,
	reporter_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	email TEXT,
	lang TEXT NOT NULL,
	reason TEXT NOT NULL CHECK (reason IN ('harassment', 'danger', 'impersonation', 'spam', 'illegal', 'other', 'venue')),
	text TEXT NOT NULL,
	person_id INTEGER REFERENCES user(id) ON DELETE SET NULL,
	jam_id INTEGER REFERENCES jam(id) ON DELETE SET NULL,
	created_at INTEGER NOT NULL,
	appeal_by TEXT CHECK (appeal_by IN ('reporter', 'reported')),
	appeal_text TEXT,
	appeal_at INTEGER
) STRICT;
INSERT INTO report_new SELECT id, code, reporter_id, email, lang, reason, text, person_id, jam_id, created_at,
	appeal_by, appeal_text, appeal_at FROM report;
DROP TABLE report;
ALTER TABLE report_new RENAME TO report;
CREATE INDEX report_by_person ON report(person_id);
CREATE INDEX report_by_reporter ON report(reporter_id);
CREATE INDEX report_by_jam ON report(jam_id);

-- Also after those already erased that something still names.
DELETE FROM sqlite_sequence WHERE name IN ('user', 'jam', 'report');
INSERT INTO sqlite_sequence (name, seq)
	SELECT 'user', coalesce(max(id), 0) FROM user
	UNION ALL SELECT 'jam', max(coalesce((SELECT max(id) FROM jam), 0), coalesce((SELECT max(digest_jam) FROM user), 0))
	UNION ALL SELECT 'report', max(coalesce((SELECT max(id) FROM report), 0),
		coalesce((SELECT max(suspended_by) FROM user), 0), coalesce((SELECT max(removed_by) FROM jam), 0),
		coalesce((SELECT max(report_id) FROM closed_place), 0));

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
CREATE TRIGGER seat_freed_delete AFTER DELETE ON seat WHEN old.status = 'approved' BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, old.user_id FROM occurrence o JOIN jam ON jam.id = o.jam_id
	WHERE o.id = old.occurrence_id AND capacity = 1 + (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;
CREATE TRIGGER seat_freed_update AFTER UPDATE OF status ON seat
WHEN old.status = 'approved' AND new.status <> 'approved' BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, old.user_id FROM occurrence o JOIN jam ON jam.id = o.jam_id
	WHERE o.id = old.occurrence_id AND capacity = 1 + (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;
CREATE TRIGGER seat_freed_more AFTER UPDATE OF capacity ON jam
WHEN old.capacity IS NOT NULL AND (new.capacity IS NULL OR new.capacity > old.capacity) BEGIN
	INSERT OR REPLACE INTO freed SELECT o.id, NULL FROM occurrence o
	WHERE o.jam_id = new.id AND old.capacity <= (
		SELECT count(*) FROM seat WHERE occurrence_id = o.id AND status = 'approved');
END;

-- Cancelled because the schedule of its jam changed, so it comes back if the schedule does.
ALTER TABLE occurrence ADD COLUMN unfit INTEGER NOT NULL DEFAULT 0 CHECK (unfit IN (0, 1));
`
];
