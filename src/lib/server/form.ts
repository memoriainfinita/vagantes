import { resolve } from '$app/paths';
/** A path of this site, or '/'. Resolving it catches '//other.example' and similar. */
export function localPath(value: unknown, here: URL): string {
	const target = URL.parse(typeof value === 'string' ? value : '/', here);
	return target?.origin === here.origin ? target.pathname + target.search : resolve('/');
}

/** What was typed in a field. Empty when it is missing or is a file. */
export function textOf(form: FormData, name: string): string {
	const value = form.get(name);
	return typeof value === 'string' ? value : '';
}
