// A fixed grid of roughly 1 km. Anything approximate is shown as its cell,
// so repeated requests reveal nothing beyond the cell itself.
const KM_PER_DEGREE = 111.195;
const LAT_STEP = 0.009;

export interface Cell {
	south: number;
	west: number;
	north: number;
	east: number;
	lat: number;
	lon: number;
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export function cellOf(lat: number, lon: number): Cell {
	const row = Math.floor(lat / LAT_STEP);
	const middle = (row + 0.5) * LAT_STEP;
	// Whole number of columns around the globe, so the grid closes at 180 degrees.
	const columns = Math.max(1, Math.round((360 * Math.cos((middle * Math.PI) / 180)) / LAT_STEP));
	const step = 360 / columns;
	const column = Math.floor((lon + 180) / step);
	const west = -180 + column * step;
	return {
		south: round(row * LAT_STEP),
		north: round((row + 1) * LAT_STEP),
		west: round(west),
		east: round(west + step),
		lat: round(middle),
		lon: round(west + step / 2)
	};
}

export interface Point {
	lat: number;
	lon: number;
}

export function kmBetween(a: Point, b: Point): number {
	const rad = Math.PI / 180;
	const h =
		Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
		Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
	return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Bounding boxes of a circle: two when it crosses the 180 degree meridian. */
export function boxesAround(p: Point, km: number): Omit<Cell, 'lat' | 'lon'>[] {
	const dLat = km / KM_PER_DEGREE;
	const south = Math.max(-90, p.lat - dLat);
	const north = Math.min(90, p.lat + dLat);
	const widest = Math.max(Math.abs(south), Math.abs(north));
	const dLon = widest >= 89 ? 180 : dLat / Math.cos((widest * Math.PI) / 180);
	if (dLon >= 180) return [{ south, north, west: -180, east: 180 }];
	const west = p.lon - dLon;
	const east = p.lon + dLon;
	if (west < -180)
		return [
			{ south, north, west: west + 360, east: 180 },
			{ south, north, west: -180, east }
		];
	if (east > 180)
		return [
			{ south, north, west, east: 180 },
			{ south, north, west: -180, east: east - 360 }
		];
	return [{ south, north, west, east }];
}
