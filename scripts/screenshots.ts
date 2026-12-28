// Takes the pictures of the README and the guide, in English and Spanish, from the built app and the
// built demo, with invented people. Needs `pnpm build`, `pnpm demo:build` and a connection for the map.
// With names after it, only those: node scripts/screenshots.ts chat map
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { prepare } from '../demo/people.ts';
import { confirmCode, startLogin } from '../src/lib/server/accounts.ts';
import { openDb } from '../src/lib/server/db.ts';
import { LISBON } from '../src/lib/server/examples.ts';

const PORT = '4191';
const DEMO_PORT = '4192';
const ORIGIN = `http://localhost:${PORT}`;
const DEMO = `http://localhost:${DEMO_PORT}/vagantes/`;
const LISTING = `/c/lisbon-${LISBON}`;
const LANGS = ['en', 'es'] as const;
type Lang = (typeof LANGS)[number];

const only = process.argv.slice(2);
const folder = mkdtempSync(join(tmpdir(), 'vagantes-'));
const file = join(folder, 'vagantes.db');
const db = openDb(file);
prepare(db);

const id = (sql: string, ...values: string[]) =>
	Number(
		db
			.prepare(sql)
			.pluck()
			.get(...values)
	);
const jam = (title: string) => `/j/${id('SELECT id FROM jam WHERE title = ?', title)}`;
const person = (name: string) => id('SELECT id FROM user WHERE name = ?', name);
const bossa = jam('Bossa y lo que salga');
const room = id(
	'SELECT room.id FROM room JOIN jam ON jam.id = jam_id WHERE title = ?',
	'Bossa y lo que salga'
);
const report = id('SELECT id FROM report');

/** The session of someone invented, as if they had written the code of their email. */
function sessionOf(name: string): string {
	const { browser, code } = startLogin(db, `${name.toLowerCase()}@demo.example`, '/');
	return confirmCode(db, browser, code, { userId: null, device: 'Firefox, Linux' })!.session!;
}

const start = (args: string[], env: Record<string, string>) =>
	spawn(process.execPath, args, { env: { ...process.env, ...env }, stdio: 'inherit' });
const servers = [
	start(['build'], {
		PORT,
		ORIGIN,
		DATABASE_FILE: file,
		MAIL_DIR: folder,
		OPERATOR_NAME: 'Eva',
		OPERATOR_EMAIL: 'eva@demo.example'
	}),
	start(['demo/serve.ts'], { PORT: DEMO_PORT })
];
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });

interface Shot {
	/** Whose session. Without it, a visitor. */
	as?: string;
	width?: number;
	height?: number;
	scale?: number;
	dark?: boolean;
	demo?: boolean;
}

async function shoot(lang: Lang, path: string, to: string, shot: Shot) {
	const { as, width = 1000, height = 700, scale = 1.5, dark, demo } = shot;
	const context = await browser.newContext({
		locale: lang === 'en' ? 'en-GB' : 'es-ES',
		viewport: { width, height },
		colorScheme: dark ? 'dark' : 'light',
		deviceScaleFactor: scale
	});
	if (as) await context.addCookies([{ name: 'session', value: sessionOf(as), url: ORIGIN }]);
	// The city they looked at last, which the menu links to.
	await context.addCookies([{ name: 'city', value: String(LISBON), url: ORIGIN }]);
	const page = await context.newPage();
	await page.goto(demo ? DEMO + path.slice(1) : ORIGIN + path);
	if (demo) await page.locator('.demo').waitFor();
	await page.locator('h1').first().waitFor();
	await page.waitForLoadState('networkidle');
	await page.evaluate(() => document.fonts.ready);
	await page.screenshot({ path: to });
	console.log(to);
	await context.close();
}

/** Of the README, in English. */
const README: Record<string, [string, Shot]> = {
	demo: [LISTING, { width: 1440, height: 1216, scale: 2 }],
	phone: [LISTING, { width: 390, height: 760, scale: 2, dark: true }],
	map: [`${LISTING}/map`, { width: 900, height: 1000, scale: 2 }],
	jam: [jam('Trío busca batería'), { width: 900, height: 760, scale: 2 }]
};
/** Of the guide, in both languages. */
const GUIDE: Record<string, [string, Shot]> = {
	'demo-bar': [LISTING, { demo: true }],
	join: [bossa, { as: 'Marta', height: 900 }],
	requests: [bossa, { as: 'Caetana', height: 1000 }],
	new: [`${LISTING}/new`, { as: 'Caetana', height: 900 }],
	venue: [jam('Blues de la casa'), { as: 'Olga', height: 900 }],
	musicians: [`${LISTING}/musicians`, { as: 'Rui' }],
	profile: ['/account/profile', { as: 'Olga', height: 900 }],
	chat: [`/chats/${room}`, { as: 'Olga', height: 740 }],
	notices: ['/account/notices', { as: 'Olga', height: 900 }],
	report: [`/report?jam=${jam('Electrónica con cables').slice(3)}`, { as: 'Olga', height: 1040 }],
	decide: [`/admin/reports/${report}`, { as: 'Eva', height: 1240 }],
	musician: [`/m/${person('Aiko')}`, { as: 'Rui', height: 780 }]
};

const wanted = (name: string) => !only.length || only.includes(name);
try {
	for (const address of [`${ORIGIN}/health`, DEMO])
		for (let i = 0; ; i++) {
			const up = await fetch(address).then(
				(r) => r.ok,
				() => false
			);
			if (up) break;
			if (i === 50) throw new Error(`${address} does not start`);
			await new Promise((done) => setTimeout(done, 200));
		}
	for (const [name, [path, shot]] of Object.entries(README))
		if (wanted(name)) await shoot('en', path, `docs/vagantes-${name}.png`, shot);
	// What other sites show with a link to the demo.
	if (wanted('social'))
		await shoot('en', LISTING, 'demo/static/social.png', { width: 1200, height: 630, scale: 1 });
	for (const lang of LANGS) {
		const to = lang === 'en' ? 'docs/guide/img' : 'docs/guide/img/es';
		mkdirSync(to, { recursive: true });
		for (const [name, [path, shot]] of Object.entries(GUIDE))
			if (wanted(name)) await shoot(lang, path, `${to}/${name}.png`, shot);
	}
} finally {
	await browser.close();
	db.close();
	for (const server of servers) {
		server.kill();
		await new Promise((done) =>
			(server.exitCode ?? server.signalCode) !== null ? done(0) : server.once('exit', done)
		);
	}
	rmSync(folder, { recursive: true, force: true });
}
