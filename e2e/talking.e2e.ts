import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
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

const PORTO = '/c/porto-2735943';

/** Names the account, so that it is not mistaken for another, and says where its page is. */
async function named(page: Page, name: string) {
	await page.goto('/account/profile');
	await page.getByLabel('Nombre').fill(name);
	await press(page, 'Guardar cambios');
	await said(page, 'Guardado.');
	return (await page.getByRole('link', { name: 'Ver cómo queda' }).getAttribute('href'))!;
}
async function write(page: Page, text: string) {
	await page.getByLabel('Mensaje', { exact: true }).fill(text);
	await press(page, 'Enviar');
}
const log = (page: Page) => page.getByRole('log');

test('talking, blocking, reporting, deciding and appealing', async ({ browser }) => {
	test.setTimeout(240_000);
	const ana = await person(browser, 'talk');
	const bo = await person(browser, 'answer');
	const anaPage = await named(ana, title('Ana'));
	const boPage = await named(bo, title('Bo'));

	// It arrives by itself.
	await bo.goto('/chats');
	await expect(bo.getByText('Todavía no hay chats')).toBeVisible();
	await ana.goto(boPage);
	await ana.getByRole('link', { name: 'Escribir' }).click();
	await write(ana, '¿Tocamos el jueves?');
	await expect(log(ana)).toContainText('¿Tocamos el jueves?');
	await expect(ana.getByText('Podrás seguir cuando responda')).toBeVisible();
	await bo.getByRole('link', { name: /¿Tocamos el jueves\?/ }).click();
	await write(bo, 'Claro que sí');
	await expect(log(ana)).toContainText('Claro que sí');
	const box = ana.getByLabel('Mensaje', { exact: true });
	await box.fill('Llevo el bajo');
	await box.press('Enter');
	await expect(log(ana)).toContainText('Llevo el bajo');
	await expect(box).toBeFocused();
	await expect(log(bo)).toContainText('Llevo el bajo');
	await expect(ana.getByLabel('Mensaje', { exact: true })).toHaveValue('');
	// Elsewhere it is counted.
	await ana.goto('/jams');
	await write(bo, 'Eres un inútil');
	await expect(log(bo)).toContainText('Eres un inútil');
	await ana.reload();
	await expect(ana.getByRole('link', { name: /^Chats 1/ })).toBeVisible();

	await ana.getByRole('link', { name: /^Chats/ }).click();
	await ana.getByRole('link', { name: /inútil/ }).click();
	await ana.getByRole('link', { name: 'Denunciar' }).click();
	await press(ana, 'Enviar denuncia');
	await expect(ana.getByText('Elige un motivo')).toBeVisible();
	await ana.getByRole('radio', { name: 'Acoso' }).check();
	await ana.getByLabel('Qué ha pasado').fill('Me insulta');
	await ana.getByRole('checkbox', { name: 'Eres un inútil' }).check();
	await ana.getByRole('checkbox', { name: 'Bloquear también' }).check();
	await press(ana, 'Enviar denuncia');
	await said(ana, 'Enviada');
	await expect(ana.getByText('Pendiente de revisar')).toBeVisible();

	await write(bo, '¿Hola?');
	await expect(bo.getByText('No puedes escribir a esta persona').first()).toBeVisible();
	expect((await bo.goto(anaPage))?.status()).toBe(404);
	await ana.goto(boPage);
	await expect(ana.getByRole('button', { name: 'Desbloquear' })).toBeVisible();

	const first = await person(browser, 'admin1');
	await expect.poll(() => mails(address('admin1')).join()).toContain('/admin/reports/');
	await first.goto('/admin/reports');
	await first.getByRole('link', { name: title('Bo') }).click();
	await expect(first.locator('blockquote')).toHaveText(['Eres un inútil']);
	await first.getByRole('radio', { name: /^Suspender la cuenta/ }).check();
	await first.getByRole('textbox', { name: 'Explicación' }).fill('Insultar no se permite.');
	await press(first, 'Decidir');
	await expect(first.getByRole('alert')).toContainText('la norma si hay una medida');
	await expect(first.getByLabel('Norma que no se ha cumplido')).toBeFocused();
	await first.getByLabel('Norma que no se ha cumplido').selectOption('1. Respeto');
	await press(first, 'Decidir');
	await expect(first).toHaveURL(/\/admin\/reports$/);

	await bo.goto('/chats');
	await expect(bo).toHaveURL(/\/reports$/);
	await expect(bo.getByText('Tu cuenta está suspendida')).toBeVisible();
	await expect(bo.getByText('Insultar no se permite.')).toBeVisible();
	await expect(bo.getByText('1. Respeto')).toBeVisible();
	expect(await bo.content()).not.toContain('Me insulta');
	await bo.getByText('Recurrir', { exact: true }).click();
	await bo.getByLabel('Por qué no estás de acuerdo').fill('Era broma');
	await press(bo, 'Enviar recurso');
	await expect(bo.getByText('Has recurrido')).toBeVisible();
	await expect.poll(() => mails(address('answer')).at(-1)).toContain('/reports');

	await first.reload();
	await first.getByRole('link', { name: title('Bo') }).click();
	await expect(first.getByRole('button', { name: 'Decidir' })).toHaveCount(0);
	const second = await person(browser, 'admin2');
	await second.goto('/admin/reports');
	await second.getByRole('link', { name: title('Bo') }).click();
	await expect(second.getByText('Era broma')).toBeVisible();
	await second.getByRole('radio', { name: /^Advertencia/ }).check();
	await second.getByLabel('Norma que no se ha cumplido').selectOption('1. Respeto');
	await second.getByRole('textbox', { name: 'Explicación' }).fill('Basta con un aviso.');
	await press(second, 'Decidir');
	await expect(second).toHaveURL(/\/admin\/reports$/);
	await bo.reload();
	await expect(bo.getByText('Tu cuenta está suspendida')).toHaveCount(0);
	await expect(bo.getByText('Es la última revisión')).toBeVisible();
	await bo.goto('/chats');
	await expect(bo).toHaveURL(/\/chats$/);
	expect((await ana.goto('/admin/reports'))?.status()).toBe(404);
	for (const page of [ana, bo, first, second]) await page.context().close();
});

test('a venue asks not to be listed, without an account or JavaScript', async ({ browser }) => {
	test.setTimeout(120_000);
	const owner = await person(browser, 'rude');
	const publish = async () => {
		await owner.goto(`${PORTO}/new?kind=venue`);
		await owner.getByLabel('Título').fill(title('Jam del bar'));
		await owner.getByRole('checkbox', { name: 'Rock' }).check();
		await owner.getByLabel('Día', { exact: true }).fill(inDays(4));
		await owner.getByLabel('Barrio o zona').fill('Cedofeita');
		await owner.getByLabel('Dirección').fill(title('Rua do bar'));
		// Away from what other tests publish, and from the other browser.
		const lat = test.info().project.name === 'chrome' ? '41.18000' : '41.12000';
		await owner.getByLabel('Punto en el mapa').fill(`${lat}, -8.66000`);
		await press(owner, 'Publicar');
	};
	await publish();
	await expect(owner.getByRole('heading', { level: 1 })).toHaveText(title('Jam del bar'));
	const jam = owner.url();

	const context = await browser.newContext({
		locale: 'es-ES',
		javaScriptEnabled: false,
		extraHTTPHeaders: { 'x-address': `203.0.113.${Math.floor(Math.random() * 250)}` }
	});
	const venue = await context.newPage();
	await venue.goto(jam);
	await venue.getByRole('link', { name: '¿Es tu local' }).click();
	await venue.getByLabel('Qué relación tienes').fill('Soy la dueña');
	await press(venue, 'Enviar petición');
	await expect(venue.getByText('Escribe un correo válido')).toBeVisible();
	const mail = address('bar');
	await venue.getByLabel('Correo del local').fill(mail);
	await press(venue, 'Enviar petición');
	await expect(venue.getByText('Pendiente de revisar')).toBeVisible();
	await expect(venue).toHaveURL(/\/reports\/[\w-]{20,}/);

	await expect.poll(() => mails(mail).length).toBe(1);
	expect(mails(mail)[0]).toContain('Hemos recibido tu petición');
	expect(mails(mail)[0]).toContain(new URL(venue.url()).pathname);

	const admin = await person(browser, 'admin2');
	await admin.goto('/admin/reports');
	await admin.getByRole('link', { name: title('Jam del bar') }).click();
	await admin.getByRole('radio', { name: /^Retirar el local/ }).check();
	await admin.getByRole('textbox', { name: 'Explicación' }).fill('Retirado.');
	await press(admin, 'Decidir');
	await expect(admin).toHaveURL(/\/admin\/reports$/);
	expect((await venue.goto(jam))?.status()).toBe(404);
	await expect.poll(() => mails(mail).length).toBe(2);
	await venue.goto(/https?:\S+/.exec(mails(mail)[1])![0]);
	await expect(venue.getByText('Retirado.')).toBeVisible();
	await publish();
	await expect(owner.getByText('Este local ha pedido no aparecer')).toBeVisible();
	for (const page of [owner, admin]) await page.context().close();
	await context.close();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('the chat of a jam', async ({ page }) => {
		await enter(page, address('plaintalk'));
		await page.goto(`${PORTO}/new`);
		await page.getByLabel('Título').fill(title('Callada'));
		await page.getByRole('checkbox', { name: 'Funk' }).check();
		await page.getByLabel('Día', { exact: true }).fill(inDays(5));
		await page.getByLabel('Barrio o zona').fill('Bonfim');
		await page.getByLabel('Dirección').fill('Rua 1');
		await page.getByLabel('Punto en el mapa').fill('41.15000, -8.61000');
		await press(page, 'Publicar');
		await page.getByRole('link', { name: 'Chat de la jam' }).click();
		await write(page, 'Traed atriles');
		await expect(log(page)).toContainText('Traed atriles');
		await page.goto('/chats');
		await expect(page.getByRole('link', { name: /Tú: Traed atriles/ })).toBeVisible();
	});
});

test('accessible and without overflow', async ({ browser, baseURL }) => {
	test.setTimeout(180_000);
	const page = await person(browser, 'admin1');
	await withoutMap(page);
	await page.goto('/c/lisboa-2267057/musicians');
	const olga = (await page.getByRole('link', { name: /^Olga/ }).getAttribute('href'))!;
	await page.goto(olga.replace('/m/', '/chats/with/'));
	if (await page.getByLabel('Mensaje', { exact: true }).isVisible()) await write(page, 'Hola');
	await expect(page).toHaveURL(/\/chats\/\d+$/);
	const chat = page.url();
	const id = olga.split('/').at(-1);
	await page.goto(`/report?person=${id}`);
	await page.getByRole('radio', { name: 'Otro' }).check();
	await page.getByLabel('Qué ha pasado').fill('Prueba');
	await press(page, 'Enviar denuncia');
	await said(page, 'Enviada');
	await page.goto('/admin/reports');
	const report = (await page.getByRole('link', { name: 'Olga' }).first().getAttribute('href'))!;
	const paths = [
		chat,
		'/chats',
		`/report?person=${id}`,
		'/reports',
		'/admin/reports',
		report,
		olga,
		'/privacy',
		'/rules'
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
