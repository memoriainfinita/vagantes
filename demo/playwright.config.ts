import { defineConfig } from '@playwright/test';
import app from '../playwright.config.ts';

const port = 4185;

// Runs against demo/build, served as GitHub Pages does.
export default defineConfig({
	testDir: '.',
	testMatch: '*.e2e.ts',
	forbidOnly: !!process.env.CI,
	reporter: 'list',
	expect: app.expect,
	use: { baseURL: `http://localhost:${port}`, locale: 'es-ES' },
	projects: app.projects!.map(({ name, use }) => ({
		name,
		use: { ...use, extraHTTPHeaders: undefined }
	})),
	webServer: { command: 'node demo/serve.ts', cwd: '..', url: `http://localhost:${port}/vagantes/` }
});
