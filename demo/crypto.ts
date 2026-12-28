import { sha256 } from '@noble/hashes/sha2.js';

const base64url = (bytes: Uint8Array) =>
	btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');
const text = (bytes: Uint8Array) => ({ toString: () => base64url(bytes) });

/** What the app uses of node:crypto: SHA-256, and always written as base64url. */
export const createHash = () => {
	const hash = sha256.create();
	const self = {
		update(value: string) {
			hash.update(new TextEncoder().encode(value));
			return self;
		},
		digest: () => base64url(hash.digest())
	};
	return self;
};
export const randomBytes = (length: number) => text(crypto.getRandomValues(new Uint8Array(length)));
export const randomInt = (max: number) =>
	Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * max);
export const randomUUID = () => crypto.randomUUID();
