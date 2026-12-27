import { expect, test } from 'vitest';
import { boxesAround, cellOf, kmBetween } from './grid.ts';

test('a cell measures about 1 km at any latitude and contains the point', () => {
	for (const [lat, lon] of [
		[38.7171, -9.1664],
		[-33.87, 151.2],
		[64.147, -21.94],
		[0, 0],
		[1.3, 179.9999],
		[1.3, -180]
	]) {
		const c = cellOf(lat, lon);
		expect(c.south <= lat && lat <= c.north && c.west <= lon && lon <= c.east).toBe(true);
		const width = kmBetween({ lat: c.lat, lon: c.west }, { lat: c.lat, lon: c.east });
		const height = kmBetween({ lat: c.south, lon }, { lat: c.north, lon });
		expect(Math.abs(width - 1)).toBeLessThan(0.02);
		expect(Math.abs(height - 1)).toBeLessThan(0.02);
	}
});

test('every point of a cell gives the same cell, so the exact one cannot be deduced', () => {
	const c = cellOf(38.7171, -9.1664);
	for (let i = 1; i < 10; i++)
		for (let j = 1; j < 10; j++)
			expect(
				cellOf(c.south + ((c.north - c.south) * i) / 10, c.west + ((c.east - c.west) * j) / 10)
			).toEqual(c);
	expect(cellOf(c.lat, c.lon)).toEqual(c);
});

test('a circle across the 180 degree meridian is split in two', () => {
	const boxes = boxesAround({ lat: -17.7, lon: 179.95 }, 25);
	expect(boxes).toHaveLength(2);
	expect(boxes[0].east).toBe(180);
	expect(boxes[1].west).toBe(-180);
	expect(boxes[1].east).toBeLessThan(-179.7);
});
