import { json } from '@sveltejs/kit';
import { asset, resolve } from '$app/paths';
import { createI18n } from '#lib/i18n/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => {
	const { m } = createI18n(() => locals.lang);
	return json(
		{
			id: resolve('/'),
			name: 'Vagantes',
			short_name: 'Vagantes',
			description: m.install.description,
			lang: locals.lang,
			start_url: resolve('/'),
			scope: resolve('/'),
			display: 'standalone',
			background_color: '#c9ccc6',
			theme_color: '#c9ccc6',
			categories: ['music', 'social'],
			icons: [
				{ src: asset('icon.svg'), sizes: 'any', type: 'image/svg+xml' },
				{ src: asset('icon-192.png'), sizes: '192x192', type: 'image/png' },
				{ src: asset('icon-512.png'), sizes: '512x512', type: 'image/png' },
				{ src: asset('icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' }
			],
			shortcuts: [
				{ name: m.nav.mine, url: resolve('/jams') },
				{ name: m.nav.chats, url: resolve('/chats') }
			]
		},
		{
			headers: {
				'content-type': 'application/manifest+json',
				'cache-control': 'private, no-cache',
				vary: 'accept-language, cookie'
			}
		}
	);
};
