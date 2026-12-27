import { defineConfig, devices } from '@playwright/test';

const port = 4179;

// Runs against the built app, with its own database and invented jams.
export default defineConfig({
	testDir: 'e2e',
	testMatch: '*.e2e.ts',
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	use: { baseURL: `http://localhost:${port}`, locale: 'es-ES' },
	projects: [
		{
			name: 'chrome',
			use: {
				...devices['Desktop Chrome'],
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
			DATABASE_FILE: 'data/e2e.db',
			MAIL_DIR: 'data/e2e-mail'
		}
	}
});
