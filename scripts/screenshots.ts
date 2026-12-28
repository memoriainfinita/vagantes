// Takes the pictures of the README from the built app, with invented jams. Needs a connection for the map.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { insertExamples, LISBON } from '../src/lib/server/examples.ts';
import { openDb } from '../src/lib/server/db.ts';

const PORT = '4191';
const ORIGIN = `http://localhost:${PORT}`;
const folder = mkdtempSync(join(tmpdir(), 'vagantes-'));
const file = join(folder, 'vagantes.db');
const db = openDb(file);
insertExamples(db);
db.close();

const app = spawn(process.execPath, ['build'], {
	env: { ...process.env, PORT, ORIGIN, DATABASE_FILE: file, MAIL_DIR: folder },
	stdio: 'inherit'
});
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
try {
	for (let i = 0; ; i++) {
		const up = await fetch(`${ORIGIN}/health`).then(
			(r) => r.ok,
			() => false
		);
		if (up) break;
		if (i === 50) throw new Error('The app does not start');
		await new Promise((done) => setTimeout(done, 200));
	}
	const shoot = async (
		name: string,
		path: string,
		{ width = 1280, height = 860, dark = false, map = false } = {}
	) => {
		const context = await browser.newContext({
			locale: 'en-GB',
			viewport: { width, height },
			colorScheme: dark ? 'dark' : 'light',
			deviceScaleFactor: 2
		});
		const page = await context.newPage();
		await page.goto(ORIGIN + path);
		if (path.startsWith('/j/')) await page.getByRole('heading', { level: 1 }).waitFor();
		await page.waitForLoadState(map ? 'networkidle' : 'load');
		await page.screenshot({ path: `docs/${name}.png` });
		await context.close();
	};
	const listing = `/c/lisbon-${LISBON}`;
	await shoot('listing', listing);
	await shoot('phone', listing, { width: 390, height: 760, dark: true });
	await shoot('map', `${listing}/map`, { width: 900, height: 1000, map: true });
	const page = await browser.newPage();
	await page.goto(ORIGIN + listing);
	const jam = await page.locator('a[href^="/j/"]').first().getAttribute('href');
	await shoot('jam', jam!, { width: 900, height: 760 });
} finally {
	await browser.close();
	app.kill();
	await new Promise((done) => app.once('exit', done));
	rmSync(folder, { recursive: true, force: true });
}
