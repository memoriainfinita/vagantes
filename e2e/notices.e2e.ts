import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { address, inDays, enter, mails, person, press, said, title } from './helpers.ts';

const PORTO = '/c/porto-2735943';

async function publish(page: Page, name: string) {
	await page.goto(`${PORTO}/new`);
	await page.getByLabel('Título').fill(name);
	await page.getByRole('checkbox', { name: 'Rock' }).check();
	await page.getByLabel('Día', { exact: true }).fill(inDays(6));
	await page.getByLabel('Barrio o zona').fill('Bonfim');
	await page.getByLabel('Dirección').fill('Rua 1');
	await page.getByLabel('Punto en el mapa').fill('41.15000, -8.60000');
	await page.getByRole('checkbox', { name: 'Apruebo yo cada plaza' }).uncheck();
	await press(page, 'Publicar');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
	return page.url();
}
const about = (use: string, text: string) =>
	expect.poll(() => mails(address(use)).join('\n'), { timeout: 15_000 }).toContain(text);

test('a cancelled jam is told by email, unless they do not want it', async ({ browser }) => {
	test.setTimeout(120_000);
	const host = await person(browser, 'teller');
	const guest = await person(browser, 'told');
	const [one, two] = [title('Primera'), title('Segunda')];
	const cancel = async (url: string) => {
		await host.goto(url);
		await host.getByText('Cancelar la jam').click();
		await press(host, 'Sí, cancelar');
		await said(host, 'Cancelada.');
	};
	const first = await publish(host, one);
	const second = await publish(host, two);
	for (const url of [first, second]) {
		await guest.goto(url);
		await press(guest, 'Unirme');
		await said(guest, 'Tienes plaza.');
	}
	await cancel(first);
	await about('told', `Aviso de Vagantes: ${one}`);
	expect(mails(address('told')).at(-1)).toContain(first);

	await guest.goto('/account/notices');
	await guest.getByRole('checkbox', { name: /^Cambios/ }).uncheck();
	await press(guest, 'Guardar cambios');
	await said(guest, 'Guardado.');
	await expect(guest.getByRole('checkbox', { name: /^Cambios/ })).not.toBeChecked();
	await cancel(second);
	// The queue has had time to go round.
	await guest.waitForTimeout(7000);
	expect(mails(address('told')).join()).not.toContain(two);
	for (const page of [host, guest]) await page.context().close();
});

test('following a city', async ({ browser }) => {
	const page = await person(browser, 'told');
	await page.goto(PORTO);
	await press(page, 'Seguir');
	await expect(page.getByText('Te contaremos las jams nuevas de aquí')).toBeVisible();
	await page.getByRole('link', { name: 'Elegir avisos' }).click();
	await page.getByRole('textbox', { name: 'Ciudad' }).fill('Nada');
	await press(page, 'Seguir');
	await expect(page.getByRole('textbox', { name: 'Ciudad' })).toHaveAccessibleDescription(/\S/);
	await expect(page.getByRole('textbox', { name: 'Ciudad' })).toBeFocused();
	await page.getByRole('textbox', { name: 'Ciudad' }).fill('Lisboa');
	await press(page, 'Seguir');
	await expect(page.getByRole('link', { name: 'Lisboa' })).toBeVisible();
	await press(page, 'Dejar de seguir Porto');
	await expect(page.getByRole('link', { name: 'Porto' })).toHaveCount(0);
	await said(page, 'Hecho: ya no la sigues.');
	await page.goto('/c/lisboa-2267057');
	await expect(page.getByRole('button', { name: 'Siguiendo' })).toBeVisible();
	await page.context().close();
});

test('turning them on in a device', async ({ browser }) => {
	test.setTimeout(90_000);
	// In place of the service of the browser, which these tests must not use.
	const received: string[] = [];
	const service = createServer((request, response) => {
		received.push(`${request.url} ${request.headers['content-encoding']}`);
		request.resume();
		response.writeHead(201).end();
	}).listen(test.info().project.name === 'chrome' ? 4181 : 4182, '127.0.0.1');
	await once(service, 'listening');
	const { port } = service.address() as AddressInfo;

	const page = await person(browser, 'device');
	await page.addInitScript((endpoint) => {
		let current: object | null = null;
		const subscription = {
			endpoint,
			unsubscribe: () => {
				current = null;
				return Promise.resolve(true);
			},
			toJSON: () => ({
				endpoint,
				keys: {
					// The base point of the curve, which is as valid as any other.
					p256dh:
						'BGsX0fLhLEJH-Lzm5WOkQPJ3A32BLeszoPShOUXYmMKWT-NC4v4af5uO5-tKfA-eFivOM1drMV7Oy7ZAaDe_UfU',
					auth: 'AAAAAAAAAAAAAAAAAAAAAA'
				}
			})
		};
		const { prototype } = PushManager;
		prototype.getSubscription = () => Promise.resolve(current as PushSubscription | null);
		prototype.subscribe = () => {
			current = subscription;
			return Promise.resolve(current as PushSubscription);
		};
		let permission = 'default';
		Object.defineProperty(Notification, 'permission', { get: () => permission });
		Notification.requestPermission = () => {
			permission = 'granted';
			return Promise.resolve('granted');
		};
	}, `http://127.0.0.1:${port}/send/1`);
	await page.goto('/account/notices');
	await expect(page.getByText('Sin activar en este dispositivo')).toBeVisible();
	await press(page, 'Activar aquí');
	await expect(page.getByText('Activados en este dispositivo')).toBeVisible();
	expect(received).toEqual(['/send/1 aes128gcm']);

	const invited = await person(browser, 'teller');
	const url = await publish(page, title('Con avisos'));
	await invited.goto(url);
	await press(invited, 'Unirme');
	await said(invited, 'Tienes plaza.');
	await expect.poll(() => received.length, { timeout: 45_000 }).toBe(2);
	expect(mails(address('device')).join()).not.toContain('Con avisos');

	service.close();
	await page.context().close();
	await invited.context().close();
});

test('the service worker shows what it receives and opens its page', async ({ browser }) => {
	test.skip(test.info().project.name !== 'chrome', 'Playwright only reaches it in Chrome');
	const page = await person(browser, 'device');
	await page.context().grantPermissions(['notifications']);
	await page.goto('/account/notices');
	await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
	const [worker] = page.context().serviceWorkers();
	// As text, because the types of a worker are not those of a page.
	const shown = await worker.evaluate(`(async () => {
		const calls = [];
		self.registration.showNotification = async (...call) => void calls.push(call);
		const data = { title: 'Ana', body: 'Hola', path: '/chats/1', tag: 'chat-1', lang: 'es' };
		self.dispatchEvent(new PushEvent('push', { data: JSON.stringify(data) }));
		await new Promise((done) => setTimeout(done, 100));
		return calls;
	})()`);
	expect(shown).toEqual([
		[
			'Ana',
			{
				body: 'Hola',
				tag: 'chat-1',
				lang: 'es',
				data: { path: '/chats/1' },
				icon: '/icon-192.png',
				badge: '/badge.png'
			}
		]
	]);
	await page.context().close();
});

test.describe('without JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('notices can be chosen', async ({ page }) => {
		await enter(page, address('plainnotice'));
		await page.goto('/account/notices');
		await expect(page.locator('noscript p')).toBeVisible();
		await page.getByRole('checkbox', { name: /^Mensajes/ }).uncheck();
		await page.getByRole('checkbox', { name: 'Jazz' }).check();
		await press(page, 'Guardar cambios');
		await expect(page.getByText('Guardado.')).toBeVisible();
		await expect(page.getByRole('checkbox', { name: /^Mensajes/ })).not.toBeChecked();
		await expect(page.getByRole('checkbox', { name: 'Jazz' })).toBeChecked();
	});
});

test('accessible and without overflow', async ({ browser, baseURL }) => {
	test.setTimeout(90_000);
	const page = await person(browser, 'plainnotice');
	for (const theme of ['light', 'dark'])
		for (const width of [360, 1280]) {
			await page.context().addCookies([{ name: 'theme', value: theme, url: baseURL! }]);
			await page.setViewportSize({ width, height: 850 });
			for (const path of ['/account/notices', '/account', PORTO]) {
				await page.goto(path);
				const { violations } = await new AxeBuilder({ page }).analyze();
				expect(violations.map((v) => `${path} ${v.id}: ${v.nodes[0].html}`)).toEqual([]);
				const extra = await page.evaluate(() => {
					const root = document.documentElement;
					return root.scrollWidth - root.clientWidth;
				});
				expect(extra, `${path} ${width}`).toBe(0);
			}
		}
	await page.context().close();
});
