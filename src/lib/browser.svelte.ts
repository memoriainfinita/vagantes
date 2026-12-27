/** iPhones and iPads, where an app is added by hand from Share. */
export const isApplePhone = () =>
	/iPhone|iPad/.test(navigator.userAgent) ||
	(navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);

/** False until the page that the server sent responds to what is done in it. */
export const app = { started: false };

interface InstallPrompt extends Event {
	prompt(): Promise<unknown>;
}
/** What the browser offers when the app can be installed and is not yet. */
export const install = $state<{ offer: InstallPrompt | null }>({ offer: null });
export function listenForInstall() {
	const keep = (event: Event) => {
		install.offer = event as InstallPrompt;
	};
	const forget = () => {
		install.offer = null;
	};
	addEventListener('beforeinstallprompt', keep);
	addEventListener('appinstalled', forget);
	return () => {
		removeEventListener('beforeinstallprompt', keep);
		removeEventListener('appinstalled', forget);
	};
}
