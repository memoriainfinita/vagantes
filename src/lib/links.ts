import { resolve } from '$app/paths';

/** A recurring jam is linked with its date, so the link always opens the same one. */
export function jamPath(jam: { id: number; seriesDate: string; recurrence: unknown }) {
	const path = resolve('/j/[id=id]', { id: jam.id });
	return jam.recurrence ? `${path}?date=${jam.seriesDate}` : path;
}

/** The current address with some parameters changed; the page goes back to the first. */
export function withParams(url: { href: string }, changes: Record<string, string | null>): string {
	const next = new URL(url.href);
	next.searchParams.delete('page');
	next.searchParams.delete('view');
	for (const [key, value] of Object.entries(changes)) {
		if (value) next.searchParams.set(key, value);
		else next.searchParams.delete(key);
	}
	return next.pathname + next.search;
}
