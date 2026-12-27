import type { User } from '#lib/server/accounts.ts';
import type { Lang, Theme, View } from '#lib/keys.ts';

declare global {
	namespace App {
		interface Locals {
			lang: Lang;
			theme: Theme;
			view: View;
			/** Null when nobody is signed in. */
			session: { user: User; sessionId: number; suspended: boolean } | null;
		}
	}
}

export {};
