import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LISBON = '/c/lisboa-2267057';
const jams = (page: Page) => page.locator('.jam h3');

test.beforeEach(async ({ page }) => {
	// The real map server is not needed to test the page.
	await page.route('https://tiles.openfreemap.org/**', (route) =>
		route.fulfill({ json: { version: 8, sources: {}, layers: [] } })
	);
});

test('from the first visit to a jam', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveURL('/cities');
	await page.getByRole('button', { name: 'Buscar' }).click();
	await expect(page.getByRole('status')).toHaveText('Escribe al menos dos letras.');
	await page.getByLabel('Ciudad').fill('lisbo');
	await page.getByRole('button', { name: 'Buscar' }).click();
	await expect(page.getByRole('status')).toHaveText('1 ciudad');
	await page.getByRole('link', { name: /^Lisboa/ }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lisboa');
	await expect(jams(page)).toHaveCount(7);
	await page.getByRole('link', { name: 'Folk de cocina' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Folk de cocina');
	await expect(page.locator('.seats p')).toHaveText('Las 5 plazas están ocupadas');
	// The city is remembered.
	await page.goto('/');
	await expect(page).toHaveURL(LISBON);
});

test('filters, order and view', async ({ page }) => {
	await page.goto(LISBON);
	await page.getByLabel('Género').focus();
	await page.getByLabel('Género').selectOption('jazz');
	await expect(page).toHaveURL(`${LISBON}?genre=jazz`);
	await expect(jams(page)).toHaveText(['Bossa y lo que salga', 'Jazz en el Sótano']);
	await expect(page.getByLabel('Género')).toBeFocused();
	await page.getByLabel('Nivel').selectOption('beginner');
	await expect(jams(page)).toHaveText(['Jazz en el Sótano']);
	await page.getByLabel('Buscan').selectOption('voice');
	await expect(page.getByText('No hay jams así en Lisboa.')).toBeVisible();
	await page.getByRole('link', { name: 'Quitar filtros' }).click();
	await expect(jams(page)).toHaveCount(7);
	await page.getByRole('link', { name: 'Por cercanía' }).click();
	await expect(jams(page).first()).not.toHaveText('Trío busca batería');
	await page.getByRole('link', { name: 'Líneas' }).click();
	await expect(page.locator('.lines .jam')).toHaveCount(7);
	await page.goto(LISBON);
	await expect(page.locator('.lines .jam')).toHaveCount(7);
});

/** Holds back the JavaScript of the page until it is released. */
async function slowly(page: Page) {
	let release = () => {};
	const chosen = new Promise<void>((done) => (release = done));
	await page.route('**/_app/**/*.js', async (route) => {
		await chosen;
		await route.continue();
	});
	return () => release();
}

test('an appearance chosen before the page has finished loading', async ({ page }) => {
	const release = await slowly(page);
	await page.goto(LISBON, { waitUntil: 'commit' });
	await page.getByLabel('Aspecto').selectOption('dark');
	release();
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await expect(page.getByLabel('Aspecto')).toHaveValue('dark');
});

test('a filter chosen before the page has finished loading', async ({ page }) => {
	const release = await slowly(page);
	await page.goto(LISBON, { waitUntil: 'commit' });
	await page.getByLabel('Género').selectOption('jazz');
	release();
	await expect(page).toHaveURL(/genre=jazz/);
	await expect(page.getByLabel('Género')).toHaveValue('jazz');
});

test('the exact address never reaches the browser when seats need approval', async ({ page }) => {
	const secret = /Calle de ejemplo 40|38\.7171|9\.1664/;
	const bodies: string[] = [];
	const url = (path: string) => page.request.get(path).then((r) => r.text());
	bodies.push(await url(LISBON), await url(`${LISBON}/map`), await url(`${LISBON}/__data.json`));
	await page.goto(LISBON);
	const href = await page.getByRole('link', { name: 'Bossa y lo que salga' }).getAttribute('href');
	bodies.push(await url(href!), await url(`${href}/__data.json`));
	for (const body of bodies) {
		expect(body).toContain('Campo de Ourique');
		expect(body).not.toMatch(secret);
	}
	await page.goto(href!);
	await expect(page.getByText('La dirección se ve al tener la plaza aprobada')).toBeVisible();
});

test('map', { tag: '@map' }, async ({ page }) => {
	const problems: string[] = [];
	page.on('console', (message) => {
		if (message.type() === 'error') problems.push(message.text());
	});
	await page.goto(`${LISBON}/map`);
	await expect(page.locator('.pin')).toHaveCount(7);
	await expect(page.locator('.pin.approximate')).toHaveCount(3);
	await expect(page.getByText('Cargando el mapa…')).toHaveCount(0);
	await page.getByLabel('Género').selectOption('blues');
	await expect(page.locator('.pin')).toHaveCount(1);
	await page.locator('.pin').click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Blues de la casa');
	expect(problems).toEqual([]);
});

test('language and appearance', async ({ page }) => {
	await page.goto(`${LISBON}?genre=folk`);
	await page.getByLabel('Idioma').selectOption('en');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page).toHaveURL(`${LISBON}?genre=folk`);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lisbon');
	await expect(page.locator('.jam .day').first()).toHaveText(/^[A-Z][a-z]+day \d+,$/);
	await page.getByLabel('Appearance').selectOption('dark');
	await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(20, 22, 23)');
	await page.getByLabel('Appearance').selectOption('light');
	await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(201, 204, 198)');
});

test('preferences do not send anyone to another site', async ({ request, baseURL }) => {
	for (const back of ['https://example.org/', '//example.org', '/\\example.org', 'javascript:1']) {
		const response = await request.post('/preferences', {
			form: { back },
			headers: { origin: baseURL! },
			maxRedirects: 0
		});
		expect(response.status()).toBe(303);
		expect(response.headers().location).toBe('/');
	}
});

test('distance from my position, rounded before it is sent', async ({ page, context }) => {
	await context.grantPermissions(['geolocation']);
	await context.setGeolocation({ latitude: 38.739123, longitude: -9.108456 });
	await page.goto(`${LISBON}?order=near`);
	await page.getByRole('button', { name: 'Medir desde aquí' }).click();
	await expect(jams(page).first()).toHaveText('Electrónica con cables');
	const cookie = (await context.cookies()).find((c) => c.name === 'near');
	expect(cookie?.value).toMatch(/^38\.7\d+,-9\.1\d+$/);
	expect(cookie?.value).not.toContain('38.739123');
	await page.getByRole('button', { name: 'Medir desde el centro' }).click();
	await expect(jams(page).first()).not.toHaveText('Electrónica con cables');
});

test('missing pages', async ({ page }) => {
	for (const path of ['/c/nowhere-1', '/c/lisboa', '/j/999', '/j/abc', '/nothing']) {
		const response = await page.goto(path);
		expect(response?.status()).toBe(404);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página no existe');
	}
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
	test('the listing and its filters work', async ({ page }) => {
		await page.goto(LISBON);
		await page.getByLabel('Género').selectOption('blues');
		await page.getByRole('button', { name: 'Aplicar' }).first().click();
		await expect(jams(page)).toHaveText(['Blues de la casa']);
	});
});

for (const theme of ['light', 'dark'])
	for (const width of [390, 1280])
		test(
			`accessible and without overflow, ${theme} at ${width}`,
			{ tag: '@map' },
			async ({ page, context, baseURL }) => {
				// Six pages, each analysed in full.
				test.slow();
				await context.addCookies([{ name: 'theme', value: theme, url: baseURL! }]);
				await page.setViewportSize({ width, height: 850 });
				await page.goto(LISBON);
				const jam = await page
					.getByRole('link', { name: 'Bossa y lo que salga' })
					.getAttribute('href');
				for (const path of [
					'/cities?q=lisboa',
					LISBON,
					`${LISBON}?view=lines`,
					`${LISBON}?order=near`,
					`${LISBON}/map`,
					jam!
				]) {
					await page.goto(path);
					if (path.endsWith('map')) await expect(page.locator('.pin')).toHaveCount(7);
					await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
					const { violations } = await new AxeBuilder({ page }).analyze();
					expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([]);
					const extra = await page.evaluate(
						() => document.documentElement.scrollWidth - document.documentElement.clientWidth
					);
					expect(extra, path).toBe(0);
				}
			}
		);
