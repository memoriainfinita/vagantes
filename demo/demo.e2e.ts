import AxeBuilder from '@axe-core/playwright';
import { expect, test as base, type Page } from '@playwright/test';
import { codeIn, inDays, press, said, typeCode } from '../e2e/helpers.ts';

const HOME = '/vagantes/';
const LISBON = `${HOME}c/lisboa-2267057`;

const test = base.extend<{ outside: string[] }>({
	/** What was asked to other sites, and what went wrong in the page. */
	outside: [
		async ({ page }, use) => {
			const outside: string[] = [];
			page.on('request', (request) => {
				const { protocol, hostname } = new URL(request.url());
				if (protocol.startsWith('http') && hostname !== 'localhost') outside.push(request.url());
			});
			page.on('pageerror', (error) => outside.push(error.message));
			await use(outside);
			expect(outside).toEqual([]);
		},
		{ auto: true }
	]
});

async function open(page: Page, path = LISBON) {
	await page.goto(path);
	await expect(page.locator('.demo')).toBeVisible();
	// The language of the browser does not always reach a service worker.
	if ((await page.locator('html').getAttribute('lang')) !== 'es') {
		await page.locator('footer select[name=lang]').selectOption('es');
		await expect(page.locator('html')).toHaveAttribute('lang', 'es');
	}
}
async function as(page: Page, who: string | RegExp) {
	const select = page.getByLabel('Ver como');
	const label = await select.locator('option').filter({ hasText: who }).first().innerText();
	await select.selectOption({ label });
	await press(page, 'Cambiar');
	await expect(page.locator('#demo-who option:checked')).toHaveText(label);
}

test('it opens in Lisbon, or at whatever address is asked for', async ({ page }) => {
	await open(page, HOME);
	await expect(page).toHaveURL(/\/vagantes\/c\/lisbo[an]-2267057$/);
	await expect(page.locator('.jam')).toHaveCount(7);
	await open(page, `${HOME}rules`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Normas');
	expect((await page.goto(`${HOME}c/nowhere-1`))?.status()).toBe(404);
});

test('a request is approved, and whoever asked is told by email', async ({ page }) => {
	await open(page);
	await as(page, 'Caetana');
	await page.getByRole('link', { name: 'Mis jams' }).click();
	await page.getByRole('link', { name: 'Bossa y lo que salga' }).click();
	await press(page, 'Aprobar a Nuno');
	await said(page, 'Aprobada');
	await as(page, 'Nuno');
	const approved = page.locator('.demo li').filter({ hasText: 'Tienes plaza' });
	await expect(approved).toHaveCount(1);
	// In the evening there is another one: the jam is in less than a day, and it is reminded.
	await expect(page.locator('.demo summary')).toHaveText(/^Correos \([12]\)$/);
	await page.locator('.demo summary').click();
	await approved.getByRole('link').first().click();
	await expect(page).toHaveURL(/\/vagantes\/j\/\d+$/);
	await expect(page.locator('main').getByText('Calle de ejemplo 40')).toBeVisible();
});

test('a new account publishes a jam, and it is still there later', async ({
	page,
	browserName
}) => {
	await open(page);
	await as(page, 'Lucía');
	await page.getByLabel('Ver como').selectOption('new');
	await press(page, 'Cambiar');
	await page.getByLabel('Nombre').fill('Ada');
	await page.getByLabel('Correo', { exact: true }).fill('ada@example.org');
	await page.getByRole('checkbox').check();
	await press(page, 'Crear cuenta');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mira tu correo');
	await expect(page.locator('.demo summary')).toHaveText('Correos (1)');
	await page.locator('.demo summary').click();
	await typeCode(page, codeIn(await page.locator('.demo li').first().innerText()));
	await expect(page.locator('#demo-who option:checked')).toHaveText('Ada');

	await page.goto(`${LISBON}/new`);
	await page.getByLabel('Título').fill('Ensayo de la demo');
	await page.getByRole('checkbox', { name: 'Funk' }).check();
	await page.getByLabel('Día', { exact: true }).fill(inDays(3));
	await page.getByLabel('Barrio o zona').fill('Graça');
	await page.getByLabel(/^Dirección/).fill('Calle de ejemplo 9');
	await page.getByLabel('Punto en el mapa').fill('38.71650, -9.13060');
	await press(page, 'Publicar');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ensayo de la demo');
	const url = page.url();

	// The browser stops it whenever it wants, and it goes on from what was stored.
	if (browserName === 'chromium') {
		const devtools = await page.context().newCDPSession(page);
		await devtools.send('ServiceWorker.enable');
		await devtools.send('ServiceWorker.stopAllWorkers');
	}
	await page.goto(url);
	await expect(page.getByText('Calle de ejemplo 9')).toBeVisible();
	await as(page, 'Visitante');
	await page.goto(url);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ensayo de la demo');
	expect(await page.content()).not.toContain('Calle de ejemplo 9');

	await press(page, 'Empezar de nuevo');
	await expect(page.locator('.jam')).toHaveCount(7);
	await expect(page.locator('#demo-who option', { hasText: 'Ada' })).toHaveCount(0);
	await expect(page.getByText('Ensayo de la demo')).toHaveCount(0);
});

test('chats, reports and settings', async ({ page }) => {
	await open(page);
	await as(page, 'Olga');
	await page.getByRole('link', { name: /^Chats/ }).click();
	await page.getByRole('link', { name: /Bossa y lo que salga/ }).click();
	await expect(page.getByRole('log')).toContainText('guitarra de nailon');
	await page.getByLabel('Mensaje', { exact: true }).fill('Llego a las siete');
	await press(page, 'Enviar');
	await expect(page.getByRole('log')).toContainText('Llego a las siete');
	await as(page, 'Rui');
	await expect(page.getByRole('link', { name: /^Chats 1/ })).toBeVisible();

	await as(page, 'Eva');
	await page.goto(`${HOME}admin/reports`);
	await page.getByRole('link', { name: /Electrónica con cables/ }).click();
	await expect(page.getByText('La dirección no existe')).toBeVisible();

	await page.locator('footer select[name=theme]').selectOption('dark');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.goto(`${HOME}account/notices`);
	await expect(page.getByText('Este navegador no puede recibirlos.')).toBeVisible();
	const download = page.waitForEvent('download');
	await page.goto(`${HOME}account`);
	await page.getByRole('link', { name: /Descargar/ }).click();
	expect((await download).suggestedFilename()).toMatch(/\.json$/);
});

test('no link leads out of its folder or to nowhere', async ({ page }) => {
	test.setTimeout(120_000);
	await open(page);
	await as(page, 'Eva');
	const seen = new Set<string>();
	const left = [LISBON];
	while (left.length) {
		const path = left.shift()!;
		if (seen.has(path) || seen.size > 60) continue;
		seen.add(path);
		const { status, links } = await page.evaluate(async (path) => {
			const response = await fetch(path);
			const html = new DOMParser().parseFromString(await response.text(), 'text/html');
			const own = [...html.querySelectorAll('a[href], link[href], form[action]')].map(
				(element) =>
					new URL(
						element.getAttribute(element.tagName === 'FORM' ? 'action' : 'href')!,
						new URL(path, location.origin)
					)
			);
			return {
				status: response.status,
				links: own.filter(({ origin }) => origin === location.origin).map((url) => url.pathname)
			};
		}, path);
		expect(status, path).toBe(200);
		for (const link of links) {
			expect(link, path).toMatch(/^\/vagantes\//);
			if (!/\/(demo\/|account\/export|preferences)/.test(link)) left.push(link);
		}
	}
	expect(seen.size).toBeGreaterThan(20);
});

test('what the demo adds can be read by everyone', async ({ page }) => {
	await open(page);
	for (const theme of ['light', 'dark']) {
		await page.locator('footer select[name=theme]').selectOption(theme);
		await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
		// The page may still be arriving, and this is the last of it.
		await expect(page.locator('footer select[name=theme]')).toHaveValue(theme);
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations).toEqual([]);
	}
	await page.setViewportSize({ width: 320, height: 640 });
	const more = page.getByRole('button', { name: 'Opciones' });
	await expect(page.getByLabel('Ver como')).toBeHidden();
	await expect(page.locator('.demo summary')).toBeVisible();
	expect((await page.locator('.demo').boundingBox())!.height).toBeLessThan(60);
	await more.click();
	await expect(more).toHaveAttribute('aria-expanded', 'true');
	await expect(page.getByLabel('Ver como')).toBeVisible();
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	await more.click();
	await expect(page.getByLabel('Ver como')).toBeHidden();
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
	await page.screenshot({ path: 'test-results/demo-phone.png' });
});
