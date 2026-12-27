import { expect, test, type Page } from '@playwright/test';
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
	await typeCode(page, codeIn(await ask(page, email)));
	await expect(page.getByRole('link', { name: 'Cuenta' })).toBeVisible();
}
export const address = (use: string) => `${use}.${test.info().project.name}@example.org`;

/** The real map server is not needed to test the page. */
export const withoutMap = (page: Page) =>
	page.route('https://tiles.openfreemap.org/**', (route) =>
		route.fulfill({ json: { version: 8, sources: {}, layers: [] } })
	);
