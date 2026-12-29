// Before the app starts, so that it finds a browser without what the demo does not have.
delete window.PushManager;
addEventListener('beforeinstallprompt', (event) => event.stopImmediatePropagation());

// Some browsers ask the site for downloads without going through the service worker.
addEventListener('click', async (event) => {
	const link = event.target.closest?.('a[download]');
	if (!link || link.protocol === 'blob:') return;
	event.preventDefault();
	const response = await fetch(link.href);
	const url = URL.createObjectURL(await response.blob());
	const [, name] = /filename="?([^";]+)/.exec(response.headers.get('content-disposition')) ?? [];
	Object.assign(document.createElement('a'), { href: url, download: name ?? '' }).click();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
});

const { bar } = document.currentScript.dataset;
const demo = document.currentScript.parentElement;
demo.addEventListener('click', ({ target }) => {
	const more = target.closest('.more');
	if (more) more.setAttribute('aria-expanded', demo.classList.toggle('open'));
});
let turn = Promise.resolve();
/** Emails that arrive, and who it is seen as after signing in or out. */
const refresh = async () => {
	const response = await fetch(bar);
	if (!response.ok) return;
	const next = new DOMParser().parseFromString(await response.text(), 'text/html');
	for (const part of ['summary', 'details ul', 'select']) {
		const [now, then] = [demo.querySelector(part), next.querySelector(part)];
		// What is being chosen or read does not change under anyone's hands.
		if (now.innerHTML !== then.innerHTML && !now.contains(document.activeElement))
			now.innerHTML = then.innerHTML;
	}
	const [note, wanted] = [demo.querySelector('details > p'), next.querySelector('details > p')];
	if (note && !wanted) note.remove();
};
navigator.serviceWorker?.addEventListener('message', ({ data }) => {
	if (data === 'news') turn = turn.then(refresh).catch(() => {});
});
navigator.serviceWorker?.startMessages();
