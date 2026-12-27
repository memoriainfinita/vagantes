import { expect, test } from 'vitest';
import { datesOf, endOf, localNow, rangeOf, toInstant } from './dates.ts';

test('21:00 stays 21:00 across the clock change', () => {
	const before = toInstant('2027-03-25T21:00', 'Europe/Madrid');
	const after = toInstant('2027-04-01T21:00', 'Europe/Madrid');
	expect((after - before) / 3_600_000).toBe(7 * 24 - 1);
	expect(localNow('Europe/Madrid', after)).toBe('2027-04-01T21:00');
});

test('a time skipped by the clock change moves forward', () => {
	const at = toInstant('2027-03-28T02:30', 'Europe/Madrid');
	expect(localNow('Europe/Madrid', at)).toBe('2027-03-28T03:30');
});

test('an end before the start is the next day', () => {
	expect(endOf('2027-12-31T22:00', '01:00')).toBe('2028-01-01T01:00');
	expect(endOf('2027-12-31T22:00', '23:30')).toBe('2027-12-31T23:30');
});

test('weekend', () => {
	expect(rangeOf('weekend', '2027-01-14')).toEqual(['2027-01-16', '2027-01-17']);
	expect(rangeOf('weekend', '2027-01-16')).toEqual(['2027-01-16', '2027-01-17']);
	expect(rangeOf('weekend', '2027-01-17')).toEqual(['2027-01-17', '2027-01-17']);
});

test('recurring dates', () => {
	expect(datesOf('2026-12-03', 'weekly', '2027-01-14', '2027-01-28')).toEqual([
		'2027-01-14',
		'2027-01-21',
		'2027-01-28'
	]);
	expect(datesOf('2026-12-31', 'biweekly', '2027-01-10', '2027-02-01')).toEqual([
		'2027-01-14',
		'2027-01-28'
	]);
	// Not before the first one.
	expect(datesOf('2027-02-04', 'weekly', '2027-01-14', '2027-02-10')).toEqual(['2027-02-04']);
	// Second Thursday of each month.
	expect(datesOf('2027-01-14', 'monthly', '2027-01-15', '2027-04-30')).toEqual([
		'2027-02-11',
		'2027-03-11',
		'2027-04-08'
	]);
	// Fifth Sunday, or the last one.
	expect(datesOf('2027-01-31', 'monthly', '2027-01-01', '2027-03-31')).toEqual([
		'2027-01-31',
		'2027-02-28',
		'2027-03-28'
	]);
});
