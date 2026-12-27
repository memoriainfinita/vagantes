// Read when needed and not when building, so each instance sets its own.
const DEFAULT_STYLES = 'https://tiles.openfreemap.org/styles';

export const mapStyles = () => ({
	light: process.env.MAP_STYLE_LIGHT || `${DEFAULT_STYLES}/positron`,
	dark: process.env.MAP_STYLE_DARK || `${DEFAULT_STYLES}/dark`
});

/** Origins the page may ask for map data. Add those a style uses besides its own. */
export const mapOrigins = () => [
	...new Set([
		...Object.values(mapStyles()).map((url) => new URL(url).origin),
		...(process.env.MAP_ORIGINS ?? '').split(/\s+/).filter(Boolean)
	])
];

export const sourceUrl = () => process.env.SOURCE_URL || null;
