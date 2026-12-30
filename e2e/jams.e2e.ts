import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { address, enter, inDays, person, press, said, title, withoutScripts } from './helpers.ts';

const LISBON = '/c/lisboa-2267057';
const PORTO = '/c/porto-2735943';
async function fill(page: Page, name: string, day = inDays(6)) {
	await page.getByLabel('Título').fill(name);
	await page.getByRole('checkbox', { name: 'Funk' }).check();
	await page.getByLabel('Día', { exact: true }).or(page.getByLabel('Primer día')).fill(day);
	await page.getByLabel('Barrio o zona').fill('Graça');
	await page.getByLabel(/^(Dirección|Nombre y dirección)/).fill('Calle secreta 9');
	await page.getByLabel('Punto en el mapa').fill('41.15000, -8.61000');
}

test('marking the point on the map', { tag: '@map' }, async ({ browser }) => {
	const page = await person(browser, 'marking');
	await page.goto(`${PORTO}/new`);
	await page.getByLabel('Punto en el mapa').fill('41.15000, -8.61000');
	await press(page, 'Marcar el punto en el mapa');
	await expect(page.locator('.target canvas')).toBeVisible();
	await page.locator('.target canvas').press('ArrowUp');
	await expect(page.getByLabel('Punto en el mapa')).not.toHaveValue('41.15000, -8.61000');
	await page.context().close();
});

test('publishing, asking for a seat and approving it', async ({ browser }) => {
	test.slow();
	const host = await person(browser, 'host');
	await host.goto(PORTO);
	await host.getByRole('link', { name: 'Crear jam' }).click();
	expect(await host.locator('main :invalid').count()).toBe(0);
	await press(host, 'Publicar');
	await expect(host.getByText('Falta algo')).toBeVisible();
	await expect(host.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(1);
	await expect(host.getByLabel('Título')).toBeFocused();
	await expect(host.getByText('Elige al menos uno')).toBeVisible();

	// The first genre chosen gives the colour, whatever its place in the list.
	await host.getByRole('checkbox', { name: 'Rock' }).check();
	await fill(host, title('Secreta'));
	await expect(host.locator('.preview .jam')).toHaveClass(/g-rock/);
	await expect(host.locator('.preview h3')).toHaveText(title('Secreta'));
	await host.getByLabel('En total, contigo').fill('2');
	await press(host, 'Publicar');
	await expect(host.getByRole('heading', { level: 1 })).toHaveText(title('Secreta'));
	await expect(host.locator('.sheet')).toHaveClass(/g-rock/);
	await expect(host.getByText('Calle secreta 9')).toBeVisible();
	const url = host.url();

	const guest = await (await browser.newContext({ locale: 'es-ES' })).newPage();
	await guest.goto(url);
	expect(await guest.content()).not.toContain('Calle secreta 9');
	expect(await guest.content()).not.toContain('Ada');
	await guest.getByRole('link', { name: 'Pedir plaza' }).click();
	await expect(guest).toHaveURL(/\/login\?back=/);
	await enter(guest, address('guest1'));
	await guest.goto(url);
	await press(guest, 'Pedir plaza');
	await said(guest, 'Petición enviada');
	// The button that was pressed is gone.
	await expect(guest.getByRole('button', { name: 'Retirar la petición' })).toBeFocused();
	expect(await guest.content()).not.toContain('Calle secreta 9');
	// The forms of whoever organises do not work for others.
	const forced = await guest.request.post(`${url}?/approve`, {
		headers: { origin: 'http://localhost:4179' },
		form: { user: '1' }
	});
	expect(forced.status()).toBe(403);
	expect((await guest.request.get(`${url}/edit`)).status()).toBe(403);

	await host.goto('/jams');
	await expect(host.getByText('1 persona pide plaza')).toBeVisible();
	await host.getByRole('link', { name: title('Secreta') }).click();
	await press(host, 'Aprobar a Bo');
	await said(host, 'Aprobada');
	await expect(host.getByRole('link', { name: 'Editar' })).toBeFocused();
	await expect(host.locator('.seats p')).toHaveText('Las 2 plazas están ocupadas');

	await guest.goto('/jams');
	await expect(guest.getByRole('heading', { name: 'Vas' })).toBeVisible();
	await guest.getByRole('link', { name: title('Secreta') }).click();
	await expect(guest.getByText('Calle secreta 9')).toBeVisible();

	await host.getByRole('link', { name: 'Editar' }).click();
	await host.getByLabel('Empieza').fill('21:15');
	await press(host, 'Guardar cambios');
	await expect(host.locator('.headline .time')).toContainText('21:15');
	await host.getByText('Cancelar la jam').click();
	await press(host, 'Sí, cancelar');
	await said(host, 'Cancelada');
	await guest.goto('/jams');
	await expect(guest.locator('.jam.cancelled')).toContainText('Cancelada');
	await guest.goto(url);
	await expect(guest.getByText('Esta fecha está cancelada')).toBeVisible();
	await expect(guest.getByRole('button', { name: 'Dejar la plaza' })).toHaveCount(0);
	await host.context().close();
	await guest.context().close();
});

test('one that starts now', async ({ browser }) => {
	const page = await person(browser, 'host');
	await page.goto(`${PORTO}/new`);
	await fill(page, title('Improvisada'));
	await page.getByRole('radio', { name: 'Ahora mismo' }).check();
	await expect(page.getByLabel('Día', { exact: true })).toHaveCount(0);
	await press(page, 'Publicar');
	await expect(page.getByText('Pon a qué hora termina')).toBeVisible();
	const later = new Date(Date.now() + 2 * 3_600_000).toLocaleTimeString('es', {
		timeZone: 'Europe/Lisbon',
		hour: '2-digit',
		minute: '2-digit'
	});
	await page.getByLabel('Termina').fill(later);
	await press(page, 'Publicar');
	await expect(page.locator('.headline .now')).toContainText('Ahora, hasta las');
	await page.context().close();
});

test('changing and cancelling one date of a series', async ({ browser }) => {
	const page = await person(browser, 'series');
	await page.goto(`${PORTO}/new`);
	await fill(page, title('Serie'));
	await page.getByLabel('Repetición').selectOption('weekly');
	await press(page, 'Publicar');
	await expect(page).toHaveURL(/\/j\/\d+$/);
	await page.locator('.dates a').first().click();
	await expect(page).toHaveURL(new RegExp(`date=${inDays(13)}$`));
	const url = page.url();
	await page.getByText(/^Solo el/).click();
	await page.getByRole('link', { name: 'Cambiar esta fecha' }).click();
	await page.getByLabel('Empieza').fill('18:30');
	await press(page, 'Guardar cambios');
	await expect(page).toHaveURL(url);
	await expect(page.locator('.headline .time')).toContainText('18:30');
	await page.getByText(/^Solo el/).click();
	await press(page, 'Cancelar esta fecha');
	await said(page, 'Cancelada');
	await expect(page.getByText('Esta fecha está cancelada')).toBeVisible();
	await press(page, 'Recuperar esta fecha');
	await said(page, 'Recuperada');
	await page.goto(url.split('?')[0]);
	await expect(page.locator('.headline .time')).toContainText('20:00');
	await page.context().close();
});

test('correcting a venue jam and undoing it', async ({ browser }) => {
	test.slow();
	const page = await person(browser, 'venue');
	await page.goto(`${PORTO}/new?kind=venue`);
	await expect(page.getByLabel('En total, contigo')).toHaveCount(0);
	await fill(page, title('Local'));
	// Each browser at its own place, away from the examples.
	const point = test.info().project.name === 'chrome' ? '41.17000, -8.60000' : '41.13000, -8.65000';
	await page.getByLabel('Punto en el mapa').fill(point);
	await press(page, 'Publicar');
	await expect(page.getByText('Calle secreta 9')).toBeVisible();
	const url = page.url();
	await press(page, 'Ya no existe');
	await expect(page.getByText('Hay un aviso de que ya no existe')).toBeVisible();
	await press(page, 'Sigue existiendo');
	await said(page, 'Confirmada');
	await expect(page.getByText('Hay un aviso de que ya no existe')).toHaveCount(0);
	await page.getByRole('link', { name: 'Corregir datos' }).click();
	await page.getByLabel('Título').fill(title('Otra cosa'));
	await press(page, 'Guardar cambios');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title('Otra cosa'));
	await page.getByText('Historial de cambios').click();
	await press(page, 'Deshacer: Título');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title('Local'));

	// The same one again, by mistake.
	await page.goto(`${PORTO}/new?kind=venue`);
	await fill(page, title('Repetida'));
	await page.getByLabel('Punto en el mapa').fill(point);
	await press(page, 'Publicar');
	await expect(page.getByText('Ya hay jams en este sitio')).toBeVisible();
	await press(page, 'Es otra: publicar');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title('Repetida'));
	const twin = page.url();
	await page.goto(url);
	await page.getByText('Hay otra jam en este sitio').click();
	await press(page, `Es la misma: ${title('Repetida')}`);
	await said(page, 'Unidas');
	await page.goto(twin);
	await expect(page).toHaveURL(url);
	await page.context().close();
});

test('saving, and the limits of new accounts', async ({ browser }) => {
	const page = await person(browser, 'fresh');
	await page.goto(LISBON);
	await page.getByRole('link', { name: 'Jazz en el Sótano' }).click();
	await press(page, 'Guardar');
	await expect(page.getByRole('button', { name: 'Guardada' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await page.goto('/jams');
	await expect(page.locator('.jam')).toHaveCount(1);
	for (let i = 0; i < 3; i++) {
		await page.goto(`${PORTO}/new`);
		await expect(page.getByText('puedes tener 3 jams tuyas')).toBeVisible();
		await fill(page, title(`Nueva ${i}`), inDays(20));
		await press(page, 'Publicar');
		await expect(page).toHaveURL(/\/j\/\d+$/);
	}
	await page.goto(`${PORTO}/new`);
	await expect(page.getByText('Has llegado al límite')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Publicar' })).toHaveCount(0);
	await page.context().close();
});

test('what is filled in while the page loads stays', async ({ browser }) => {
	const page = await person(browser, 'early');
	const release = await withoutScripts(page);
	await page.goto(`${PORTO}/new`, { waitUntil: 'commit' });
	await fill(page, title('Deprisa'), inDays(20));
	await page.getByRole('checkbox', { name: 'Batería' }).first().check();
	await page.getByLabel('Nivel').selectOption('Alto');
	await page.getByRole('radio', { name: 'Solo quienes yo elija' }).check();
	release();
	// Only there once the page responds.
	await expect(page.locator('input[type=hidden][name=genres]')).toBeAttached();
	await expect(page.getByLabel('Título')).toHaveValue(title('Deprisa'));
	await expect(page.getByRole('checkbox', { name: 'Funk' })).toBeChecked();
	await expect(page.getByRole('checkbox', { name: 'Batería' }).first()).toBeChecked();
	await expect(page.getByLabel('Nivel').locator('option:checked')).toHaveText('Alto');
	await expect(page.getByRole('radio', { name: 'Solo quienes yo elija' })).toBeChecked();
	await press(page, 'Publicar');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(title('Deprisa'));
	await expect(page.locator('dl')).toContainText('Funk');
	await expect(page.locator('dl')).toContainText('Batería');
	await page.context().close();
});

test('a report written while the page loads stays', async ({ page }) => {
	const release = await withoutScripts(page);
	await page.goto('/report?jam=1', { waitUntil: 'commit' });
	const reason = page.getByRole('radio').last();
	const text = page.getByRole('textbox').first();
	await reason.check();
	await text.fill('Algo que contar');
	release();
	await page.waitForLoadState('networkidle');
	await expect(reason).toBeChecked();
	await expect(text).toHaveValue('Algo que contar');
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('publishing works', async ({ page }) => {
		await enter(page, address('plain'));
		await page.goto(`${PORTO}/new`);
		await fill(page, title('Sin guion'), inDays(20));
		await page.getByLabel('Título').fill('');
		await press(page, 'Publicar');
		await expect(page.getByText('Hace falta')).toBeVisible();
		await expect(page.getByLabel('Barrio o zona')).toHaveValue('Graça');
		await expect(page.getByRole('checkbox', { name: 'Funk' })).toBeChecked();
		await page.getByLabel('Título').fill(title('Sin guion'));
		await press(page, 'Publicar');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(title('Sin guion'));
	});
});

test('accessible and without overflow', async ({ browser, baseURL }) => {
	test.setTimeout(180_000);
	const page = await person(browser, 'jams');
	await page.goto(`${PORTO}/new`);
	await fill(page, title('Accesible'), inDays(20));
	await page.getByLabel('Repetición').selectOption('monthly');
	await press(page, 'Publicar');
	await expect(page).toHaveURL(/\/j\/\d+$/);
	const own = new URL(page.url()).pathname;
	await page.goto(LISBON);
	const venue = (await page.getByRole('link', { name: 'Sesión irlandesa' }).getAttribute('href'))!;
	const paths = [
		`${PORTO}/new`,
		`${PORTO}/new?kind=venue`,
		own,
		`${own}/edit`,
		`${own}/date`,
		venue,
		'/jams',
		'/account'
	];
	for (const theme of ['light', 'dark'])
		for (const width of [390, 1280]) {
			await page.context().addCookies([{ name: 'theme', value: theme, url: baseURL! }]);
			await page.setViewportSize({ width, height: 850 });
			for (const path of paths) {
				await page.goto(path);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([]);
				const extra = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth
				);
				expect(extra, `${path} ${width}`).toBe(0);
			}
		}
	await page.context().close();
});
