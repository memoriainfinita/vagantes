import { once } from 'node:events';
import { createServer, request as ask } from 'node:http';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { inDays, person, press, title } from './helpers.ts';

/** Between the browser and the app, to cut the connection of one page only. */
async function line(app: string, port: number) {
	const origin = `http://localhost:${port}`;
	const server = createServer((from, to) => {
		const headers = { ...from.headers };
		if (headers.origin) headers.origin = app;
		if (headers.referer) headers.referer = headers.referer.replace(origin, app);
		const through = ask(app + from.url, { method: from.method, headers }, (answer) => {
			to.writeHead(answer.statusCode!, answer.headers);
			answer.pipe(to);
		});
		through.on('error', () => to.destroy());
		from.pipe(through);
	});
	const open = async () => {
		await once(server.listen(port), 'listening');
	};
	const cut = () => {
		server.close();
		server.closeAllConnections();
	};
	await open();
	return { origin, open, cut };
}

test('the jams someone goes to open without a connection, until they sign out', async ({
	browser,
	baseURL
}) => {
	test.setTimeout(90_000);
	const page = await person(browser, 'goer');
	const context = page.context();
	// The language that Playwright pretends does not reach the service worker.
	await context.addCookies([{ name: 'lang', value: 'es', url: baseURL! }]);
	const name = title('Sin red');
	const net = await line(baseURL!, test.info().project.name === 'chrome' ? 4183 : 4184);
	await page.goto(`${net.origin}/c/porto-2735943/new`);
	await page.getByLabel('Título').fill(name);
	await page.getByRole('checkbox', { name: 'Rock' }).check();
	await page.getByLabel('Día', { exact: true }).fill(inDays(6));
	await page.getByLabel('Barrio o zona').fill('Bonfim');
	await page.getByLabel('Dirección').fill('Rua do Heroísmo 9');
	await page.getByLabel('Punto en el mapa').fill('41.14600, -8.59300');
	await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
	await press(page, 'Publicar');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	const kept = () =>
		page.evaluate(async () => (await (await caches.match('/offline'))?.text()) ?? '');
	await expect.poll(kept).toContain('Rua do Heroísmo 9');

	// Cut while its scripts are still arriving, a page goes to the one without a connection by itself.
	const loaded = () => page.waitForLoadState('networkidle');
	await loaded();
	net.cut();
	await page.reload();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sin conexión');
	await expect(page.getByRole('heading', { name })).toBeVisible();
	await expect(page.getByText('Rua do Heroísmo 9, Bonfim, Porto')).toBeVisible();
	// With its fonts and its styles.
	expect(
		await page.evaluate(async () => {
			await document.fonts.ready;
			return [...document.fonts].filter((font) => font.status === 'loaded').length;
		})
	).toBe(2);
	for (const width of [360, 1280]) {
		await page.setViewportSize({ width, height: 800 });
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`)).toEqual([]);
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - document.documentElement.clientWidth
			)
		).toBe(0);
	}

	await net.open();
	await page.getByRole('link', { name: 'Probar otra vez' }).click();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	// From a page that is already open too.
	await loaded();
	net.cut();
	await page.getByRole('link', { name: 'Mis jams' }).click();
	// Finding out that a port is closed takes a while on Windows.
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sin conexión', {
		timeout: 30_000
	});

	await net.open();
	await page.goto(`${net.origin}/account`);
	await press(page, 'Salir');
	await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
	await expect.poll(kept).not.toContain('Heroísmo');
	net.cut();
	await context.close();
});

test('it can be installed', async ({ page }) => {
	const { request } = page.context();
	await page.goto('/');
	const href = await page.locator('link[rel=manifest]').getAttribute('href');
	const manifest = (await (
		await request.get(href!, { headers: { 'accept-language': 'es-ES' } })
	).json()) as {
		lang: string;
		start_url: string;
		display: string;
		icons: { src: string; sizes: string }[];
	};
	expect(manifest).toMatchObject({ lang: 'es', start_url: '/', display: 'standalone' });
	for (const { src, sizes } of manifest.icons) {
		expect((await request.get(src)).status()).toBe(200);
		if (sizes === 'any') continue;
		const size = await page.evaluate(async (src) => {
			const image = new Image();
			image.src = src;
			await image.decode();
			return `${image.width}x${image.height}`;
		}, src);
		expect(size).toBe(sizes);
	}
	for (const other of ['/apple-touch-icon.png', '/badge.png'])
		expect((await request.get(other)).status()).toBe(200);
	if (test.info().project.name === 'chrome') {
		const client = await page.context().newCDPSession(page);
		const { installabilityErrors } = await client.send('Page.getInstallabilityErrors');
		// The tests open private windows, where nothing can be installed.
		expect(installabilityErrors.filter((e) => e.errorId !== 'in-incognito')).toEqual([]);
	}
});
