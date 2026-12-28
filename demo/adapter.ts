import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import type { Adapter } from '@sveltejs/kit';
import { rolldown } from 'rolldown';

const here = import.meta.dirname;
const local = (name: string) => join(here, name);

/** Where it is published. Links shared elsewhere need the whole address. */
const SITE = process.env.DEMO_SITE ?? 'https://memoriainfinita.github.io';

/** Writes the whole app as static files: its server goes in a service worker. */
export default function adapter(): Adapter {
	return {
		name: 'demo',
		async adapt(builder) {
			const out = resolve('demo/build');
			const { base } = builder.config.paths;
			rmSync(out, { recursive: true, force: true });
			const files = builder.writeClient(out);
			for (const name of ['demo.css', 'demo.js']) {
				copyFileSync(local(`static/${name}`), join(out, name));
				files.push(name);
			}
			// Only other sites ask for it, to show it with a link here.
			copyFileSync(local('static/social.png'), join(out, 'social.png'));
			copyFileSync(
				createRequire(import.meta.url).resolve('@sqlite.org/sqlite-wasm/sqlite3.wasm'),
				join(out, 'sqlite3.wasm')
			);
			files.push('sqlite3.wasm');

			const server = builder.getServerDirectory();
			builder.generateServerInstance(`${server}/server.js`);
			const bundle = await rolldown({
				input: local('worker.ts'),
				platform: 'neutral',
				resolve: {
					// Never 'browser': the libraries would take it for a page, and this is their server.
					conditionNames: ['import', 'production', 'default'],
					mainFields: ['module', 'main'],
					alias: {
						'demo:server': join(server, 'server.js'),
						'better-sqlite3': local('database.ts'),
						'node:crypto': local('crypto.ts'),
						nodemailer: local('nodemailer.ts'),
						// Notices to devices and copies of the database are not part of the demo.
						...Object.fromEntries(
							[
								'web-push',
								'age-encryption',
								'node:fs',
								'node:fs/promises',
								'node:path',
								'node:stream',
								'node:stream/promises',
								'node:async_hooks'
							].map((name) => [name, local('absent.ts')])
						)
					}
				},
				transform: {
					define: {
						'import.meta': '{"url":""}',
						BASE: JSON.stringify(base),
						FILES: JSON.stringify(files),
						VERSION: JSON.stringify(Date.now().toString(36))
					}
				}
			});
			await bundle.write({
				file: join(out, 'sw.js'),
				format: 'iife',
				codeSplitting: false,
				minify: true
			});
			await bundle.close();

			// Any address opens this page until the service worker answers. GitHub Pages looks for 404.html.
			const boot = readFileSync(local('boot.html'), 'utf8')
				.replaceAll('%site%', SITE)
				.replaceAll('%base%', base);
			for (const name of ['index.html', '404.html']) writeFileSync(join(out, name), boot);
			writeFileSync(join(out, '.nojekyll'), '');
		}
	};
}
