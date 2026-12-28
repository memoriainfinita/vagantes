import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

/** What the demo takes too. */
export const shared = {
	compilerOptions: {
		runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true)
	},
	csp: {
		mode: 'nonce',
		directives: {
			'default-src': ['self'],
			'script-src': ['self'],
			// The map and SvelteKit's announcer set style attributes.
			'style-src': ['self', 'unsafe-inline'],
			// The map server is added in hooks.server.ts: each instance can choose its own.
			'img-src': ['self', 'data:', 'blob:'],
			'connect-src': ['self'],
			'worker-src': ['self', 'blob:'],
			'object-src': ['none'],
			'base-uri': ['self'],
			'form-action': ['self'],
			'frame-ancestors': ['none']
		}
	}
} satisfies Parameters<typeof sveltekit>[0];

export default defineConfig({
	plugins: [
		sveltekit({
			...shared,
			adapter: adapter(),
			// The page without a connection is shown at any address.
			paths: { relative: false }
		})
	],
	test: {
		expect: { requireAssertions: true },
		environment: 'node',
		include: ['src/**/*.test.ts']
	}
});
