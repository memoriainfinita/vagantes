import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const port = 4179;

// Runs against the built app, with its own database and invented jams.
export default defineConfig({
	testDir: 'e2e',
	testMatch: '*.e2e.ts',
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	// Two browsers and the app at once can take more than the usual 5 seconds to answer.
	expect: { timeout: 15_000 },
	use: { baseURL: `http://localhost:${port}`, locale: 'es-ES' },
	projects: [
		{
			name: 'chrome',
			use: {
				...devices['Desktop Chrome'],
				extraHTTPHeaders: { 'x-address': '192.0.2.1' },
				channel: 'chrome',
				launchOptions: {
					args: ['--mute-audio', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
				}
			}
		},
		{
			name: 'firefox',
			use: {
				...devices['Desktop Firefox'],
				extraHTTPHeaders: { 'x-address': '198.51.100.1' },
				// Without a display it has no WebGL on Linux, which the map needs. CI gives it a virtual one.
				headless: !process.env.CI,
				launchOptions: { firefoxUserPrefs: { 'media.volume_scale': '0.0' } }
			}
		}
	],
	webServer: {
		command: 'node e2e/server.ts',
		port,
		env: {
			PORT: String(port),
			ORIGIN: `http://localhost:${port}`,
			// Each change waits for the disk, and the one of the system is usually the fastest.
			DATABASE_FILE: join(tmpdir(), 'vagantes-e2e.db'),
			MAIL_DIR: 'data/e2e-mail',
			OPERATOR_NAME: 'Eva Ejemplo',
			OPERATOR_EMAIL: 'eva@example.org',
			OPERATOR_LANGS: 'es pt',
			// The tests stand in for the services that carry the notices.
			PUSH_ORIGINS: 'http://127.0.0.1:4181 http://127.0.0.1:4182',
			// Emails are limited by network, and each browser counts as one.
			ADDRESS_HEADER: 'x-address'
		}
	}
});
