import { expect, test, vi } from 'vitest';
import { localPath } from './form.ts';
import { deviceName } from './device.ts';
import { limiter, mayMail, network } from './limits.ts';

test('a limit per key that starts again when its time passes', () => {
	const allow = limiter(2, 1000);
	expect([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2)]).toEqual([
		true,
		true,
		false,
		true
	]);
	expect(allow('a', 1000)).toBe(true);
});

test('what was counted is forgotten even if nobody comes back', () => {
	vi.useFakeTimers();
	const forget = vi.spyOn(Map.prototype, 'delete');
	limiter(2, 1000)('a');
	vi.advanceTimersByTime(999);
	expect(forget).not.toHaveBeenCalled();
	vi.advanceTimersByTime(1);
	expect(forget).toHaveBeenCalledWith('a');
	vi.restoreAllMocks();
	vi.useRealTimers();
});

test('one network does not use up what an address may receive', () => {
	const from = (net: string, times: number) =>
		Array.from({ length: times }, () => mayMail('ana@example.org', net)).filter(Boolean).length;
	expect(from('203.0.113.7', 50)).toBe(5);
	expect(from('198.51.100.1', 6)).toBe(5);
	// But there is a limit for all of them together.
	expect(from('198.51.100.2', 6)).toBe(5);
	expect(from('198.51.100.3', 1)).toBe(0);
});

test('networks', () => {
	expect(network('203.0.113.7')).toBe('203.0.113.7');
	expect(network('::ffff:203.0.113.7')).toBe('203.0.113.7');
	expect(network('2001:db8:0:12::1')).toBe('2001:db8:0:12');
	expect(network('2001:0db8:0000:0012:a:b:c:d')).toBe('2001:db8:0:12');
	expect(network('2001:db8::1')).toBe('2001:db8:0:0');
	expect(network('::1')).toBe('0:0:0:0');
});

test('only paths of this site', () => {
	const here = new URL('https://jams.example/login');
	expect(localPath('/c/x-1?genre=jazz', here)).toBe('/c/x-1?genre=jazz');
	for (const bad of [
		'https://example.org/',
		'//example.org',
		'/\\example.org',
		'javascript:1',
		null
	])
		expect(localPath(bad, here)).toBe('/');
});

test('devices', () => {
	const agent = (rest: string) => `Mozilla/5.0 ${rest}`;
	expect(deviceName(agent('(Windows NT 10.0; Win64; x64; rv:150.0) Gecko Firefox/150.0'))).toBe(
		'Firefox, Windows'
	);
	expect(
		deviceName(agent('(iPhone; CPU iPhone OS 19_0 like Mac OS X) Version/19.0 Mobile Safari/604.1'))
	).toBe('Safari, iPhone');
	expect(
		deviceName(agent('(Linux; Android 16) Chrome/150.0 Mobile Safari/537.36 EdgA/150.0'))
	).toBe('Edge, Android');
	expect(deviceName(null)).toBe('');
});
