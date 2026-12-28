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

/** Who answers for the instance. Without both, nobody can create an account. */
export function operator(): { name: string; email: string } | null {
	const { OPERATOR_NAME: name, OPERATOR_EMAIL: email } = process.env;
	return name && email ? { name, email } : null;
}
/** Languages in which it can be written to, as codes. */
export const operatorLangs = () =>
	(process.env.OPERATOR_LANGS ?? '').split(/\s+/).filter((code) => /^[a-z]{2,3}$/.test(code));
/** Companies that keep or carry data for the instance, as they are to be read. */
export const providers = () => ({
	host: process.env.HOST_PROVIDER || null,
	mail: process.env.MAIL_PROVIDER || null
});
