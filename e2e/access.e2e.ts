import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { address, ask, codeIn, enter, mails, said, typeCode } from './helpers.ts';

const LISBON = '/c/lisboa-2267057';

test('with a code, back to where I was', async ({ page, context }) => {
	await page.goto(`${LISBON}?genre=jazz`);
	await page.getByRole('link', { name: 'Entrar' }).click();
	// An empty field is not wrong until it is sent.
	expect(await page.locator(':invalid').count()).toBe(0);
	await page.getByLabel('Correo').fill('nada');
	await page.getByRole('button', { name: 'Enviar' }).click();
	await expect(page.getByLabel('Correo')).toHaveAccessibleDescription(/Escribe un correo completo/);
	await expect(page.getByLabel('Correo')).toBeFocused();
	await expect(page.getByLabel('Correo')).toHaveValue('nada');
	await page.getByLabel('Correo').fill(` ${address('code').toUpperCase()} `);
	await page.getByRole('button', { name: 'Enviar' }).click();
	await expect(page).toHaveURL('/code');
	const code = codeIn(mails(address('code')).at(-1)!);
	await typeCode(page, code === '123456' ? '123457' : '123456');
	await expect(page.getByLabel('Código de 6 cifras')).toHaveAccessibleDescription(
		/Ese código no vale/
	);
	await expect(page.getByLabel('Código de 6 cifras')).toBeFocused();
	await typeCode(page, `${code.slice(0, 3)} ${code.slice(3)}`);
	await expect(page).toHaveURL(`${LISBON}?genre=jazz`);
	const session = (await context.cookies()).find((c) => c.name === 'session');
	expect(session).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
	await page.getByRole('link', { name: 'Cuenta' }).click();
	await page.getByRole('button', { name: 'Salir' }).click();
	await expect(page.getByRole('link', { name: 'Entrar' })).toBeVisible();
	await page.goto('/account');
	await expect(page).toHaveURL('/login?back=%2Faccount');
});

test('with the link, in another browser and only after the button', async ({ page, browser }) => {
	const mail = await ask(page, address('link'));
	const link = /http\S+/.exec(mail)![0];
	expect(link).toContain('http://localhost:4179/enter/');
	const other = await (await browser.newContext({ locale: 'es-ES' })).newPage();
	await other.goto(link);
	await expect(other.getByText(`Vas a entrar como ${address('link')}`)).toBeVisible();
	await expect(other.getByRole('link', { name: 'Entrar' })).toBeVisible();
	await other.getByRole('button', { name: 'Confirmar' }).click();
	await expect(other.getByRole('link', { name: 'Cuenta' })).toBeVisible();
	await page.goto(link);
	await expect(page.getByText('Este enlace ya no vale')).toBeVisible();
	await other.context().close();
});

test('the page is the same for an address without account', async ({ page }) => {
	const email = address('nobody');
	const mail = await ask(page, email);
	expect(mail).toContain('no tiene cuenta');
	expect(mail).not.toMatch(/\d{3} \d{3}|http/);
	await expect(page.getByText(`Hemos escrito a ${email}`)).toBeVisible();
});

test('from an invitation to an account', async ({ page, browser }) => {
	await enter(page, address('invite'));
	await page.goto('/account');
	await expect(page.getByText('Puedes invitar a 5 personas más')).toBeVisible();
	await page.getByRole('button', { name: 'Crear invitación' }).click();
	await expect(page.getByText('Puedes invitar a 4 personas más')).toBeVisible();
	await said(page, 'Invitación creada.');
	await expect(page.getByRole('button', { name: 'Crear invitación' })).toBeFocused();
	const link = await page.locator('.url').innerText();

	const guest = await (await browser.newContext({ locale: 'es-ES' })).newPage();
	await guest.goto(link);
	await expect(guest.getByText('Te invita Ada.')).toBeVisible();
	await expect(guest.locator('form').getByRole('link', { name: 'Normas' })).toBeVisible();
	await guest.getByLabel('Nombre').fill('Bo');
	await guest.getByLabel('Correo').fill(address('guest'));
	await guest.getByRole('button', { name: 'Crear cuenta' }).click();
	await expect(guest.getByText('solo para mayores de 18')).toBeVisible();
	await expect(guest.getByLabel('Nombre')).toHaveValue('Bo');
	await guest.getByLabel('Tengo 18 años o más').check();
	await guest.getByRole('button', { name: 'Crear cuenta' }).click();
	await expect(guest).toHaveURL('/code');
	await typeCode(guest, codeIn(mails(address('guest')).at(-1)!));
	await guest.getByRole('link', { name: 'Cuenta' }).click();
	await expect(guest.getByRole('heading', { level: 1 })).toHaveText('Bo');
	await expect(guest.getByText('cuando tu cuenta tenga un mes')).toBeVisible();
	await expect(guest.getByRole('button', { name: 'Crear invitación' })).toHaveCount(0);
	// The button is not the only thing in the way.
	const forced = await guest.request.post('/account?/invite', {
		headers: { origin: 'http://localhost:4179' },
		form: {}
	});
	expect(await forced.text()).not.toContain('/join/');

	await page.reload();
	await expect(page.locator('.url')).toHaveCount(0);
	await guest.context().clearCookies();
	await guest.goto(link);
	await expect(guest.getByText('Esta invitación ya no vale')).toBeVisible();
	await guest.context().close();
});

test('who runs the instance, what it keeps and its rules, without an account', async ({ page }) => {
	await page.goto(LISBON);
	await page.getByRole('link', { name: 'Privacidad y contacto' }).click();
	await expect(page.getByText('Eva Ejemplo administra esta instancia')).toBeVisible();
	await expect(page.getByRole('link', { name: 'eva@example.org' })).toHaveAttribute(
		'href',
		'mailto:eva@example.org'
	);
	await expect(page.getByText('Puedes escribir en español y portugués.')).toBeVisible();
	await expect(page.getByText('tu navegador lo pide a tiles.openfreemap.org')).toBeVisible();
	await page.getByRole('link', { name: 'Normas' }).click();
	await expect(page.locator('ol.points li')).toHaveCount(7);
	await expect(page.getByText('3 jams propias activas a la vez')).toBeVisible();
	expect(await (await page.request.get('/health')).text()).toBe('ok');
});

test('changing the email', async ({ page }) => {
	const [old, next] = [address('change'), address('changed')];
	await enter(page, old);
	await page.goto('/account');
	await page.getByLabel('Correo nuevo').fill(next);
	await page.getByRole('button', { name: 'Cambiar' }).click();
	await expect(page).toHaveURL('/code');
	await typeCode(page, codeIn(mails(next).at(-1)!));
	await expect(page.getByText(`Entras con ${next}`)).toBeVisible();
	await expect.poll(() => mails(old).at(-1)).toContain('Se ha cambiado el correo');
});

test('closing a session from another device', async ({ page, browser }) => {
	await enter(page, address('sessions'));
	const other = await (await browser.newContext({ locale: 'es-ES' })).newPage();
	await enter(other, address('sessions'));
	await page.goto('/account');
	await expect(page.locator('.session')).toHaveCount(2);
	await page.getByRole('button', { name: /^Cerrar (Chrome|Firefox)/ }).click();
	await expect(page.locator('.session')).toHaveCount(1);
	await other.goto('/account');
	await expect(other).toHaveURL(/\/login/);
	await other.context().close();
});

test('another site cannot act for me', async ({ request }) => {
	const response = await request.post('/login', {
		headers: { origin: 'https://example.org' },
		form: { email: 'x@example.org' }
	});
	expect(response.status()).toBe(403);
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('entering works', async ({ page }) => {
		await enter(page, address('look'));
	});
});

test('accessible and without overflow', async ({ page, context, baseURL }) => {
	test.slow();
	const check = async (path: string) => {
		for (const theme of ['light', 'dark'])
			for (const width of [390, 1280]) {
				await context.addCookies([{ name: 'theme', value: theme, url: baseURL! }]);
				await page.setViewportSize({ width, height: 850 });
				await page.goto(path);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([]);
				const extra = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth
				);
				expect(extra, path).toBe(0);
			}
	};
	const mail = await ask(page, address('look'));
	await check('/login');
	await check('/code');
	await check(new URL(/http\S+/.exec(mail)![0]).pathname);
	await page.goto('/code');
	await typeCode(page, codeIn(mail));
	await expect(page.getByRole('link', { name: 'Cuenta' })).toBeVisible();
	await page.goto('/account');
	await page.getByRole('button', { name: 'Crear invitación' }).click();
	const link = await page.locator('.url').first().innerText();
	await check('/account');
	await context.clearCookies({ name: 'session' });
	await check(new URL(link).pathname);
	await check('/join/nothing');
});
