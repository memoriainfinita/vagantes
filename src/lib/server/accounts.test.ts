import { beforeEach, describe, expect, test } from 'vitest';
import * as a from './accounts.ts';
import { openDb, type Db } from './db.ts';

const NOW = Date.UTC(2027, 0, 14, 17, 40);
const DAY = 86_400_000;
const here = { userId: null, device: 'Firefox, Windows' };
let db: Db;
beforeEach(() => {
	db = openDb(':memory:');
});

function person(
	email: string,
	{ at = NOW - 40 * DAY, role = 'member' }: { at?: number; role?: a.Role } = {}
): a.User {
	const id = db
		.prepare('INSERT INTO user (name, email, role, created_at) VALUES (?, ?, ?, ?)')
		.run('Ada', email, role, at).lastInsertRowid;
	return { id: Number(id), name: 'Ada', email, role, createdAt: at };
}
const users = () => (db.prepare('SELECT count(*) n FROM user').get() as { n: number }).n;
const invite = (user?: a.User, role?: a.Role) =>
	a.readInvite(db, a.createInvite(db, { user, role }, NOW)!, NOW)!;
const wrong = (code: string) => (code === '000000' ? '000001' : '000000');

describe('signing in', () => {
	test('with the code, only in the browser that asked, once', () => {
		const ada = person('ada@example.org');
		const asked = a.startLogin(db, 'ada@example.org', '/c/x-1', NOW);
		const other = a.startLogin(db, 'ada@example.org', '/', NOW);
		expect(a.confirmCode(db, 'another', asked.code, here, NOW)).toBeNull();
		if (other.code !== asked.code)
			expect(a.confirmCode(db, other.browser, asked.code, here, NOW)).toBeNull();
		const done = a.confirmCode(db, asked.browser, asked.code, here, NOW)!;
		expect(done.back).toBe('/c/x-1');
		expect(a.readSession(db, done.session!, NOW)?.user).toEqual(ada);
		expect(a.confirmCode(db, asked.browser, asked.code, here, NOW)).toBeNull();
		expect(a.confirmLink(db, asked.link, here, NOW)).toBeNull();
	});

	test('with the link, once and in time', () => {
		person('ada@example.org');
		const late = a.startLogin(db, 'ada@example.org', '/', NOW);
		expect(a.confirmLink(db, late.link, here, NOW + a.CHALLENGE_LENGTH)).toBeNull();
		const asked = a.startLogin(db, 'ada@example.org', '/', NOW);
		expect(a.linkEmail(db, asked.link, NOW)).toBe('ada@example.org');
		expect(a.confirmLink(db, asked.link, here, NOW)?.session).toBeTruthy();
		expect(a.confirmLink(db, asked.link, here, NOW)).toBeNull();
	});

	test('five mistakes spend the code', () => {
		person('ada@example.org');
		const asked = a.startLogin(db, 'ada@example.org', '/', NOW);
		for (let i = 0; i < 5; i++)
			expect(a.confirmCode(db, asked.browser, wrong(asked.code), here, NOW)).toBeNull();
		expect(a.confirmCode(db, asked.browser, asked.code, here, NOW)).toBeNull();
	});

	test('an address without account waits for a code like any other, and never enters', () => {
		const asked = a.startLogin(db, 'nobody@example.org', '/', NOW);
		expect(asked.purpose).toBe('unknown');
		expect(a.pendingEmail(db, asked.browser, NOW)).toBe('nobody@example.org');
		expect(a.confirmCode(db, asked.browser, asked.code, here, NOW)).toBeNull();
		expect(a.confirmLink(db, asked.link, here, NOW)).toBeNull();
		expect(users()).toBe(0);
	});

	test('another code replaces the previous one', () => {
		person('ada@example.org');
		const first = a.startLogin(db, 'ada@example.org', '/map', NOW);
		const second = a.reissue(db, first.browser, NOW)!;
		expect(a.confirmCode(db, first.browser, first.code, here, NOW)).toBeNull();
		expect(a.confirmCode(db, second.browser, second.code, here, NOW)?.back).toBe('/map');
	});

	test('the database does not hold what is needed to enter', () => {
		person('ada@example.org');
		const asked = a.startLogin(db, 'ada@example.org', '/', NOW);
		const stored = JSON.stringify(db.prepare('SELECT * FROM challenge').all());
		for (const secret of [asked.browser, asked.link, `"${asked.code}"`])
			expect(stored).not.toContain(secret);
		const { session } = a.confirmCode(db, asked.browser, asked.code, here, NOW)!;
		expect(JSON.stringify(db.prepare('SELECT * FROM session').all())).not.toContain(session);
	});
});

describe('invitations', () => {
	const sign = (email: string, inviteId: number, now = NOW) => {
		const asked = a.startSignup(db, { email, name: 'Bo', inviteId }, now);
		return () => a.confirmCode(db, asked.browser, asked.code, here, now);
	};

	test('one creates one account, even if two people start with it', () => {
		const { id } = invite();
		const [first, second] = [sign('b@example.org', id), sign('c@example.org', id)];
		expect(users()).toBe(0);
		expect(first()?.session).toBeTruthy();
		expect(second()).toBeNull();
		expect(users()).toBe(1);
	});

	test('whoever already has an account signs in and the invitation is not spent', () => {
		person('ada@example.org');
		const code = a.createInvite(db, {}, NOW)!;
		expect(sign('ada@example.org', a.readInvite(db, code, NOW)!.id)()?.session).toBeTruthy();
		expect(users()).toBe(1);
		expect(a.readInvite(db, code, NOW)).not.toBeNull();
	});

	test('five after a month, and the cancelled and expired ones come back', () => {
		const recent = person('new@example.org', { at: NOW - 29 * DAY });
		expect(a.createInvite(db, { user: recent }, NOW)).toBeNull();
		const ada = person('ada@example.org');
		for (let i = 0; i < 5; i++) expect(a.createInvite(db, { user: ada }, NOW)).toBeTruthy();
		expect(a.createInvite(db, { user: ada }, NOW)).toBeNull();
		const [open] = a.openInvites(db, ada.id, NOW);
		expect(a.cancelInvite(db, recent.id, open.id)).toBe(false);
		expect(a.cancelInvite(db, ada.id, open.id)).toBe(true);
		expect(a.invitesLeft(db, ada, NOW)).toBe(1);
		sign('b@example.org', a.openInvites(db, ada.id, NOW)[0].id)();
		expect(a.invitesLeft(db, ada, NOW)).toBe(1);
		expect(a.invitesLeft(db, ada, NOW + a.INVITE_LENGTH)).toBe(4);
	});

	test('whoever runs the instance invites without limit', () => {
		sign('me@example.org', invite(undefined, 'admin').id)();
		const role = db.prepare('SELECT role FROM user').pluck().get();
		expect(role).toBe('admin');
		const me = person('other@example.org', { at: NOW, role: 'admin' });
		for (let i = 0; i < 10; i++) expect(a.createInvite(db, { user: me }, NOW)).toBeTruthy();
	});
});

describe('changing the email', () => {
	test('needs the code and the same person signed in', () => {
		const ada = person('ada@example.org');
		const eve = person('eve@example.org');
		const asked = a.startChange(db, ada, 'new@example.org', NOW);
		expect(a.confirmLink(db, asked.link, { ...here, userId: ada.id }, NOW)).toBeNull();
		expect(
			a.confirmCode(db, asked.browser, asked.code, { ...here, userId: eve.id }, NOW)
		).toBeNull();
		const again = a.startChange(db, ada, 'new@example.org', NOW);
		const done = a.confirmCode(db, again.browser, again.code, { ...here, userId: ada.id }, NOW);
		expect(done).toEqual({ back: '/account', replaced: 'ada@example.org' });
		expect(a.startLogin(db, 'ada@example.org', '/', NOW).purpose).toBe('unknown');
		expect(a.startLogin(db, 'new@example.org', '/', NOW).purpose).toBe('login');
	});

	test('to one that has an account changes nothing', () => {
		const ada = person('ada@example.org');
		person('eve@example.org');
		const asked = a.startChange(db, ada, 'eve@example.org', NOW);
		const context = { ...here, userId: ada.id };
		expect(a.confirmCode(db, asked.browser, asked.code, context, NOW)).toBeNull();
	});
});

describe('sessions', () => {
	const enter = (email: string, now = NOW) => {
		const asked = a.startLogin(db, email, '/', now);
		return a.confirmCode(db, asked.browser, asked.code, here, now)!.session!;
	};

	test('can be closed from another, but only one’s own', () => {
		const ada = person('ada@example.org');
		const eve = person('eve@example.org');
		const [one, two, three] = [enter(ada.email), enter(ada.email), enter(ada.email)];
		const { sessionId } = a.readSession(db, one, NOW)!;
		expect(a.closeSession(db, eve.id, sessionId)).toBe(false);
		expect(a.closeSession(db, ada.id, sessionId)).toBe(true);
		expect(a.readSession(db, one, NOW)).toBeNull();
		a.closeOtherSessions(db, ada.id, a.readSession(db, two, NOW)!.sessionId);
		expect(a.readSession(db, two, NOW)).not.toBeNull();
		expect(a.readSession(db, three, NOW)).toBeNull();
	});

	test('last while they are used', () => {
		const value = enter(person('ada@example.org').email);
		expect(a.readSession(db, value, NOW + 60_000)?.renewed).toBe(false);
		expect(a.readSession(db, value, NOW + 80 * DAY)?.renewed).toBe(true);
		expect(a.readSession(db, value, NOW + 160 * DAY)?.renewed).toBe(true);
		expect(a.readSession(db, value, NOW + 260 * DAY)).toBeNull();
	});
});

test('what expires is removed', () => {
	const ada = person('ada@example.org');
	const asked = a.startLogin(db, ada.email, '/', NOW);
	a.confirmCode(db, asked.browser, asked.code, here, NOW);
	a.startLogin(db, 'typo@example.org', '/', NOW);
	a.createInvite(db, { user: ada }, NOW);
	a.cleanAccounts(db, NOW + 100 * DAY);
	for (const table of ['challenge', 'session', 'invite'])
		expect(db.prepare(`SELECT count(*) FROM ${table}`).pluck().get()).toBe(0);
	expect(users()).toBe(1);
});

test('emails and names', () => {
	expect(a.parseEmail(' Ada@Example.ORG ')).toBe('ada@example.org');
	for (const bad of [
		'',
		'ada',
		'ada@',
		'ada@example',
		'a b@example.org',
		'a@example.org,b@example.org',
		'a@example.org\nBcc: b@example.org',
		null
	])
		expect(a.parseEmail(bad)).toBeNull();
	expect(a.parseName('  Ana   María ')).toBe('Ana María');
	for (const bad of ['', '   ', 'a'.repeat(41), 'Ana\u202Enimda', null])
		expect(a.parseName(bad)).toBeNull();
});
