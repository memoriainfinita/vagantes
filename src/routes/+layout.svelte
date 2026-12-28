<script lang="ts">
	import '../app.css';
	import { onMount, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { page } from '$app/state';
	import { asset, resolve } from '$app/paths';
	import { app, listenForInstall } from '#lib/browser.svelte.ts';
	import { keepFilled } from '#lib/forms.ts';
	import { createI18n, setI18n } from '#lib/i18n/index.ts';
	import { LANGS, THEMES } from '#lib/keys.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const i18n = createI18n(() => data.lang);
	setI18n(i18n);
	const m = $derived(i18n.m);

	const LANGUAGE_NAMES = { es: 'Español', en: 'English' };
	const city = $derived(page.params.city ?? data.lastCity);
	const ACCESS = ['/login', '/code', '/enter/[token]', '/join/[code]'];
	const signIn = $derived(
		resolve('/login') +
			(ACCESS.includes(page.route.id ?? '')
				? ''
				: `?back=${encodeURIComponent(page.url.pathname + page.url.search)}`)
	);
	/** Nothing else opens without a connection, so it links to nothing. */
	const offline = $derived(page.route.id === '/offline');
	const WALLS = { light: '#c9ccc6', dark: '#141617' };
	let preferences = $state<HTMLFormElement>();
	// Something may have been chosen while the page was still loading.
	const early = untrack(() =>
		browser && !app.started
			? (['theme', 'lang'] as const).flatMap((name) => {
					const select = document.querySelector<HTMLSelectElement>(`footer select[name=${name}]`);
					return select && select.value !== data[name] ? [{ name, value: select.value }] : [];
				})
			: []
	);
	const fill = browser && !app.started ? keepFilled() : undefined;
	onMount(() => {
		fill?.();
		for (const { name, value } of early)
			preferences!.querySelector<HTMLSelectElement>(`select[name=${name}]`)!.value = value;
		if (early.length) preferences!.requestSubmit();
		app.started = true;
		return listenForInstall();
	});
	const onMap = $derived(page.route.id === '/c/[city]/map');
</script>

<svelte:head>
	<link rel="icon" href={asset('icon.svg')} type="image/svg+xml" />
	<link rel="apple-touch-icon" href={asset('apple-touch-icon.png')} />
	<link rel="manifest" href={resolve('/manifest.webmanifest')} crossorigin="use-credentials" />
	{#if data.theme === 'system'}
		<meta name="theme-color" content={WALLS.light} media="(prefers-color-scheme: light)" />
		<meta name="theme-color" content={WALLS.dark} media="(prefers-color-scheme: dark)" />
	{:else}
		<meta name="theme-color" content={WALLS[data.theme]} />
	{/if}
</svelte:head>

<a class="skip" href="#main">{m.nav.skip}</a>
<header class="top">
	<a class="brand" href={resolve('/')}>Vagantes</a>
	{#if !offline}<nav aria-label={m.nav.label}>
			{#if city}
				<a
					href={resolve('/c/[city]', { city })}
					aria-current={page.route.id === '/c/[city]' ? 'page' : undefined}
				>
					{m.nav.listing}
				</a>
				<a
					class="wide"
					href={resolve('/c/[city]/map', { city })}
					aria-current={onMap ? 'page' : undefined}
				>
					{m.nav.map}
				</a>
				{#if data.signedIn}
					<a
						href={resolve('/c/[city]/musicians', { city })}
						aria-current={page.route.id === '/c/[city]/musicians' ? 'page' : undefined}
					>
						{m.nav.musicians}
					</a>
				{/if}
			{/if}
			{#if data.signedIn}
				<a href={resolve('/jams')} aria-current={page.route.id === '/jams' ? 'page' : undefined}>
					{m.nav.mine}
				</a>
				<a
					href={resolve('/chats')}
					aria-current={page.route.id?.startsWith('/chats') ? 'page' : undefined}
				>
					<span class="counted">
						{m.nav.chats}{#if data.unread}<span class="unread">
								{data.unread}<span class="hidden">{m.chats.unreadChats(data.unread)}</span>
							</span>{/if}
					</span>
				</a>
				<a
					href={resolve('/account')}
					aria-current={page.route.id === '/account' ? 'page' : undefined}
				>
					{m.nav.account}
				</a>
			{:else}
				<a href={signIn} aria-current={page.route.id === '/login' ? 'page' : undefined}>
					{m.nav.signIn}
				</a>
			{/if}
		</nav>{/if}
</header>
<main id="main" tabindex="-1">
	{@render children()}
</main>
{#if !offline}<footer>
		<!-- Otherwise some browsers bring back what was chosen before. -->
		<form
			method="POST"
			action={resolve('/preferences')}
			autocomplete="off"
			data-sveltekit-reload
			bind:this={preferences}
		>
			<input type="hidden" name="back" value={page.url.pathname + page.url.search} />
			<label>
				<span>{m.settings.theme}</span><select
					name="theme"
					value={data.theme}
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
				>
					{#each THEMES as theme (theme)}<option value={theme}>
							{m.settings.themes[theme]}
						</option>{/each}
				</select>
			</label>
			<label>
				<span>{m.settings.language}</span><select
					name="lang"
					value={data.lang}
					onchange={(e) => e.currentTarget.form?.requestSubmit()}
				>
					{#each LANGS as lang (lang)}<option value={lang}>{LANGUAGE_NAMES[lang]}</option>{/each}
				</select>
			</label>
			<noscript><button>{m.settings.save}</button></noscript>
		</form>
		<p>
			<a href={resolve('/privacy')}>{m.footer.privacy}</a>
			<a href={resolve('/rules')}>{m.rules.title}</a>
			<a href="https://www.geonames.org" rel="noreferrer">{m.footer.cities}</a>
			{#if data.sourceUrl}<a href={data.sourceUrl} rel="noreferrer">{m.footer.source}</a>{/if}
		</p>
	</footer>{/if}
