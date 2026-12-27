import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
	address,
	enter,
	inDays,
	mails,
	person,
	press,
	said,
	title,
	withoutMap
} from './helpers.ts';

const LISBON = '/c/lisboa-2267057';
const PORTO = '/c/porto-2735943';

test('musicians need an account', async ({ page }) => {
	await page.goto(`${LISBON}/musicians`);
	await expect(page).toHaveURL(/\/login\?back=/);
	expect(await page.content()).not.toContain('Olga');
});

test('writing a profile, a trip, and being found', async ({ browser }) => {
	test.slow();
	const page = await person(browser, 'profile');
	const name = title('Zoe');
	await page.goto(`${LISBON}/musicians`);
	await expect(page.getByText('No sales en la lista de músicos')).toBeVisible();
	await page.getByRole('link', { name: 'Editar perfil' }).click();
	await page.getByLabel('Nombre').fill(name);
	await page.getByRole('checkbox', { name: 'Trompeta' }).check();
	await page.getByRole('checkbox', { name: 'Bajo', exact: true }).check();
	await expect(page.locator('.preview h2')).toHaveText('Trompeta, Bajo');
	const city = page.getByLabel('Ciudad', { exact: true }).first();
	await city.fill('Xyz');
	await press(page, 'Guardar cambios');
	await expect(page.getByText('No encontramos esa ciudad')).toBeVisible();
	await expect(city).toBeFocused();
	await city.fill('porto');
	await page.getByLabel('Enlaces, uno por línea').fill('example.org/zoe');
	await press(page, 'Guardar cambios');
	await said(page, 'Guardado.');

	await page.getByLabel('Ciudad', { exact: true }).last().fill('Lisboa');
	await page.getByLabel('Desde').fill(inDays(3));
	await page.getByLabel('Hasta').fill(inDays(1));
	await press(page, 'Añadir fechas');
	await expect(page.getByText('Tiene que ser después del primer día')).toBeVisible();
	await page.getByLabel('Hasta').fill(inDays(9));
	await page.getByLabel('Qué buscas').fill('Busco tocar');
	await press(page, 'Añadir fechas');
	await expect(page.locator('.rows .trip')).toContainText('Busco tocar');
	await said(page, 'Fechas añadidas.');

	await page.goto(`${LISBON}/musicians?show=passing`);
	await page.getByRole('link', { name: `${name}, Trompeta, Bajo` }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	await expect(page.getByRole('link', { name: 'example.org/zoe' })).toHaveAttribute(
		'href',
		'https://example.org/zoe'
	);
	await page.goto(`${LISBON}/musicians`);
	await page.getByLabel('Instrumento').selectOption('drums');
	await expect(page.locator('.notice-card .name')).toHaveText(['Nuno']);
	await page.context().close();
});

test('a jam only for the people chosen', async ({ browser }) => {
	test.slow();
	const host = await person(browser, 'private');
	const guest = await person(browser, 'chosen');
	const name = title('Kim');
	await guest.goto('/account/profile');
	await guest.getByLabel('Nombre').fill(name);
	await guest.getByRole('checkbox', { name: 'Voz' }).check();
	await press(guest, 'Guardar cambios');
	await said(guest, 'Guardado.');

	await host.goto(`${PORTO}/new`);
	await host.getByLabel('Título').fill(title('Íntima'));
	await host.getByRole('checkbox', { name: 'Funk' }).check();
	await host.getByLabel('Día', { exact: true }).fill(inDays(5));
	await host.getByLabel('Barrio o zona').fill('Bonfim');
	await host.getByLabel('Dirección').fill('Rua 1');
	await host.getByLabel('Punto en el mapa').fill('41.15000, -8.61000');
	await host.getByRole('radio', { name: 'Solo quienes yo elija' }).check();
	await press(host, 'Publicar');
	await expect(host.getByRole('heading', { level: 1 })).toHaveText(title('Íntima'));
	const url = host.url();
	expect((await guest.goto(url))?.status()).toBe(404);
	await guest.goto(PORTO);
	expect(await guest.content()).not.toContain(title('Íntima'));

	await host.getByLabel('Buscar por nombre').fill(name);
	await press(host, 'Buscar');
	await press(host, `Invitar a ${name}`);
	await said(host, 'ya puede verla');
	await guest.goto('/jams');
	await expect(guest.getByRole('heading', { name: 'Te han invitado' })).toBeVisible();
	await guest.getByRole('link', { name: title('Íntima') }).click();
	await press(guest, 'Pedir plaza');
	await said(guest, 'Petición enviada');
	await host.reload();
	await press(host, `Quitar a ${name}`);
	await said(host, 'ya no puede verla');
	expect((await guest.goto(url))?.status()).toBe(404);
	await host.context().close();
	await guest.context().close();
});

test('taking the data and erasing the account', async ({ browser }) => {
	const page = await person(browser, 'leaving');
	const email = address('leaving');
	await page.goto('/account');
	const download = page.waitForEvent('download');
	await page.getByRole('link', { name: 'Descargar mis datos' }).click();
	const data = JSON.parse(readFileSync(await (await download).path(), 'utf8')) as {
		account: { email: string };
	};
	expect(data.account.email).toBe(email);

	await page.getByRole('link', { name: 'Borrar la cuenta' }).click();
	const field = page.getByLabel('Para confirmarlo, escribe tu correo');
	await field.fill('other@example.org');
	await press(page, 'Borrar para siempre');
	await expect(page.getByText('No es el correo de esta cuenta')).toBeVisible();
	await field.fill(email);
	await press(page, 'Borrar para siempre');
	await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
	await expect.poll(() => mails(email).at(-1)).toContain('está borrada');
	await page.goto('/account');
	await expect(page).toHaveURL(/\/login/);
	await page.context().close();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('a profile can be written', async ({ page }) => {
		await enter(page, address('unscripted'));
		await page.goto('/account/profile');
		await page.getByRole('checkbox', { name: 'Violín' }).check();
		await page.getByLabel('Ciudad', { exact: true }).first().fill('Porto');
		await press(page, 'Guardar cambios');
		await said(page, 'Guardado.');
		await expect(page.getByRole('checkbox', { name: 'Violín' })).toBeChecked();
	});
});

test('accessible and without overflow', async ({ browser, baseURL }) => {
	test.setTimeout(180_000);
	const page = await person(browser, 'people');
	await withoutMap(page);
	await page.goto(`${LISBON}/musicians`);
	const olga = (await page.getByRole('link', { name: /^Olga/ }).getAttribute('href'))!;
	const paths = [
		`${LISBON}/musicians`,
		olga,
		'/account/profile',
		'/account/erase',
		'/account',
		`${PORTO}/new`
	];
	for (const theme of ['light', 'dark'])
		for (const width of [360, 1280]) {
			await page.context().addCookies([{ name: 'theme', value: theme, url: baseURL! }]);
			await page.setViewportSize({ width, height: 850 });
			for (const path of paths) {
				await page.goto(path);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([]);
				const extra = await page.evaluate(() => {
					const nav = document.querySelector('.top nav')!;
					const root = document.documentElement;
					return Math.max(root.scrollWidth - root.clientWidth, nav.scrollWidth - nav.clientWidth);
				});
				expect(extra, `${path} ${width}`).toBe(0);
			}
		}
	await page.context().close();
});
