import { join } from 'node:path';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { shared } from '../vite.config.ts';
import adapter from './adapter.ts';

/** Where it will hang from: '/vagantes' in GitHub Pages, '' at the root of a site. */
const base = (process.env.DEMO_BASE ?? '/vagantes') as '' | `/${string}`;

// The same app, with another adapter and its start replaced.
export default defineConfig({
	plugins: [
		sveltekit({
			...shared,
			adapter: adapter(),
			outDir: join(import.meta.dirname, '.svelte-kit'),
			paths: { base, relative: false },
			files: { hooks: { server: 'demo/hooks.server.ts' }, serviceWorker: 'demo/none' },
			serviceWorker: { register: false }
		})
	]
});
