/**
 * Tells the open pages of someone that there is something new. It carries nothing: the page
 * asks again, and the server decides what it may see. One process serves everyone, so memory is enough.
 */
interface Page {
	tell(): void;
	close(): void;
}
const listeners = new Map<number, Set<Page>>();
const MOST = 20;

/** Null when someone already has too many pages open. */
export function listen(userId: number, page: Page): (() => void) | null {
	const own = listeners.get(userId) ?? new Set();
	if (own.size >= MOST) return null;
	own.add(page);
	listeners.set(userId, own);
	return () => {
		own.delete(page);
		if (!own.size && listeners.get(userId) === own) listeners.delete(userId);
	};
}

export function ring(userIds: Iterable<number>) {
	for (const id of userIds) for (const page of listeners.get(id) ?? []) page.tell();
}

/** So that the process can end without waiting for them. */
export function hangUp() {
	for (const pages of listeners.values()) for (const page of [...pages]) page.close();
}
