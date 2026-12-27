<script lang="ts">
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
</script>

<svelte:head>
	<title>{m.cities.title} · Vagantes</title>
	<meta name="description" content={m.tagline} />
</svelte:head>

<h1 class="title">{m.cities.title}</h1>
<form class="city-search" role="search" data-sveltekit-reset="false">
	<label>
		<span>{m.cities.label}</span><input
			type="search"
			name="q"
			value={data.query}
			aria-required="true"
			maxlength="80"
			autocomplete="off"
		/>
	</label>
	<button class="primary">{m.cities.search}</button>
</form>
<!-- How many: the whole list would be too much to hear. -->
<p class={{ hidden: data.cities.length }} role="status">
	{#if data.cities.length}
		{m.cities.found(data.cities.length)}
	{:else if data.asked}
		{data.query.length < 2 ? m.cities.tooShort : m.cities.none(data.query)}
	{/if}
</p>
{#if data.cities.length}
	<ul class="places">
		{#each data.cities as city (city.id)}
			<li>
				<a href={resolve('/c/[city]', { city: city.slug })}>
					<b>{city.name}</b>
					<span>{[city.region, i18n.country(city.country)].filter(Boolean).join(', ')}</span>
				</a>
			</li>
		{/each}
	</ul>
{/if}
