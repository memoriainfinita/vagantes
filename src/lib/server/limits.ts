const HOUR = 3_600_000;

/** Counts in memory: addresses of visitors are never written to the database. */
export function limiter(max: number, length: number) {
	const windows = new Map<string, { count: number; until: number }>();
	return (key: string, now = Date.now()): boolean => {
		const current = windows.get(key);
		if (!current || current.until <= now) {
			const window = { count: 1, until: now + length };
			windows.set(key, window);
			// The app says that addresses are forgotten, so they are, whether or not someone comes back.
			setTimeout(() => {
				if (windows.get(key) === window) windows.delete(key);
			}, length).unref();
			return true;
		}
		current.count++;
		return current.count <= max;
	};
}

/** One person usually has a whole /64 in IPv6, so that is what counts as one address. */
export function network(address: string): string {
	if (!address.includes(':') || address.includes('.')) return address.replace(/^.*:/, '');
	const [head, tail] = address.split('::');
	const start = head ? head.split(':') : [];
	const end = tail ? tail.split(':') : [];
	const middle = tail === undefined ? [] : Array<string>(8 - start.length - end.length).fill('0');
	return [...start, ...middle, ...end]
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}

const mailsPerPair = limiter(5, HOUR);
const mailsPerEmail = limiter(15, HOUR);
export const mailsPerNetwork = limiter(30, HOUR);
/**
 * Whether one more email may go to an address. Those asked for from one network never use up all
 * that it may receive, or anyone could keep someone else from signing in.
 */
export const mayMail = (email: string, from: string): boolean =>
	mailsPerPair(`${from} ${email}`) && mailsPerEmail(email);
/** Reports without an account. */
export const reportsPerNetwork = limiter(5, HOUR);
export const reportsPerUser = limiter(20, HOUR);
export const messagesPerUser = limiter(30, 60_000);
/** Each one is told to whoever is invited. */
export const invitesPerUser = limiter(50, 24 * HOUR);
export const codesPerNetwork = limiter(60, HOUR);
