import { json } from '@sveltejs/kit';
import { createI18n } from '#lib/i18n/index.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = ({ locals }) => {
	const { m } = createI18n(() => locals.lang);
	return json(
		{
			id: '/',
			name: 'Vagantes',
			short_name: 'Vagantes',
			description: m.install.description,
			lang: locals.lang,
			start_url: '/',
			scope: '/',
			display: 'standalone',
			background_color: '#c9ccc6',
			theme_color: '#c9ccc6',
			categories: ['music', 'social'],
			icons: [
				{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
				{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
				{ src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
				{ src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
			],
			shortcuts: [
				{ name: m.nav.mine, url: '/jams' },
				{ name: m.nav.chats, url: '/chats' }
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
