import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { RequestEvent } from '@sveltejs/kit';
import { afterEach, expect, test, vi } from 'vitest';
import { askToConfirm } from './access.ts';
import { startLogin } from './accounts.ts';
import { openDb } from './db.ts';

const folder = mkdtempSync(join(tmpdir(), 'vagantes-mail-'));
afterEach(() => {
	vi.unstubAllEnvs();
	rmSync(folder, { recursive: true, force: true });
});

test('whoever may ask for no more emails does not keep others from signing in', async () => {
	vi.stubEnv('MAIL_DIR', folder);
	vi.stubEnv('ORIGIN', 'https://jams.example');
	const db = openDb(':memory:');
	const ask = (address: string, email: string) => {
		const event = {
			getClientAddress: () => address,
			url: new URL('https://jams.example/login'),
			locals: { lang: 'es' },
			cookies: { set: () => {} }
		} as unknown as RequestEvent;
		return askToConfirm(event, email, () => startLogin(db, email, '/'));
	};
	for (let i = 0; i < 30; i++) expect(await ask('203.0.113.7', `n${i}@example.org`)).toBeNull();
	for (let i = 0; i < 20; i++) expect(await ask('203.0.113.7', 'ana@example.org')).toBe('tooMany');
	expect(await ask('198.51.100.1', 'ana@example.org')).toBeNull();
	expect(readdirSync(folder)).toHaveLength(31);
	db.close();
});
