import type { Lang, Theme, View } from '#lib/keys.ts';

declare global {
	namespace App {
		interface Locals {
			lang: Lang;
			theme: Theme;
			view: View;
		}
	}
}

export {};
