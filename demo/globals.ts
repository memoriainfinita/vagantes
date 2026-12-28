// What the app expects to find in a server. It has to be loaded before the app.
const settings: Record<string, string> = {
	ORIGIN: self.location.origin,
	DATABASE_FILE: ':memory:',
	SMTP_URL: 'demo',
	MAIL_FROM: 'demo',
	OPERATOR_NAME: 'Demo',
	OPERATOR_EMAIL: 'demo@example.org',
	SOURCE_URL: 'https://github.com/memoriainfinita/vagantes'
};
Object.assign(globalThis, {
	process: { env: settings, once: () => {} },
	setImmediate: (then: () => void) => setTimeout(then)
});
for (const name of ['setTimeout', 'setInterval'] as const) {
	const original = globalThis[name] as (...values: unknown[]) => number;
	Object.assign(globalThis, {
		[name]: (...values: unknown[]) => {
			const id = original(...values);
			// It still works to cancel it, which reads it as a number.
			return { unref() {}, valueOf: () => id };
		}
	});
}

/**
 * The browser hides cookies from service workers, both those that arrive and those that are sent.
 * With headers that nobody guards, SvelteKit sees them, and worker.ts keeps them.
 */
const Guarded = globalThis.Response;
export { Guarded };
const own = new WeakMap<Response, Headers>();
Object.assign(globalThis, {
	Response: class extends Guarded {
		constructor(body?: BodyInit | null, init?: ResponseInit) {
			super(body, init);
			const headers = new Headers(init?.headers);
			for (const [name, value] of super.headers) if (!headers.has(name)) headers.set(name, value);
			own.set(this, headers);
		}
		override get headers(): Headers {
			return own.get(this) ?? super.headers;
		}
		static override json(value: unknown, init?: ResponseInit) {
			const headers = new Headers(init?.headers);
			if (!headers.has('content-type')) headers.set('content-type', 'application/json');
			return new globalThis.Response(JSON.stringify(value), { ...init, headers });
		}
	}
});
