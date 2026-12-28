import { expect, test, type Browser, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

const FOLDER = 'data/e2e-mail';

/** Every email sent to an address, the newest last. */
export const mails = (to: string) =>
	readdirSync(FOLDER)
		.sort()
		.map((file) => readFileSync(`${FOLDER}/${file}`, 'utf8'))
		.filter((text) => text.startsWith(`To: ${to}\n`));
export const codeIn = (mail: string) => /(\d{3}) (\d{3})/.exec(mail)!.slice(1).join('');

export async function ask(page: Page, email: string) {
	await page.goto('/login');
	await page.getByLabel('Correo').fill(email);
	await page.getByRole('button', { name: 'Enviar', exact: true }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mira tu correo');
	return mails(email).at(-1)!;
}
export async function typeCode(page: Page, code: string) {
	await page.getByLabel('Código de 6 cifras').fill(code);
	await page.getByRole('button', { name: 'Confirmar' }).click();
}
export async function enter(page: Page, email: string) {
	await ask(page, email);
	// Another email may have arrived after the one with the code.
	await typeCode(page, codeIn(mails(email).findLast((mail) => /\d{3} \d{3}/.test(mail))!));
	await expect(page.getByRole('link', { name: 'Cuenta' })).toBeVisible();
}
export const address = (use: string) => `${use}.${test.info().project.name}@example.org`;

/** The real map server is not needed to test the page. */
export const withoutMap = (page: Page) =>
	page.route('https://tiles.openfreemap.org/**', (route) =>
		route.fulfill({ json: { version: 8, sources: {}, layers: [] } })
	);

/** Holds the scripts back, as a slow network does, until what it returns is called. */
export async function withoutScripts(page: Page) {
	let release!: () => void;
	const held = new Promise<void>((done) => (release = done));
	await page.route('**/_app/**/*.js', async (route) => {
		await held;
		await route.continue();
	});
	return release;
}

export const inDays = (n: number) =>
	new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
export const title = (text: string) => `${text} ${test.info().project.name}`;
export const press = (page: Page, name: string | RegExp) =>
	page.getByRole('button', { name, exact: typeof name === 'string' }).click();
export const said = (page: Page, text: string) =>
	expect(page.getByRole('status').filter({ hasText: text })).toBeVisible();

export async function person(browser: Browser, use: string) {
	// Each from a network of their own, for the limit on emails.
	const part = () => Math.floor(Math.random() * 250) + 1;
	const context = await browser.newContext({
		locale: 'es-ES',
		extraHTTPHeaders: { 'x-address': `10.${part()}.${part()}.${part()}` }
	});
	const page = await context.newPage();
	await withoutMap(page);
	await enter(page, address(use));
	return page;
}
