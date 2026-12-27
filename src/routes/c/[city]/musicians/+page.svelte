<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import FilterBox from '#lib/components/FilterBox.svelte';
	import MusicianCard from '#lib/components/MusicianCard.svelte';
	import Pages from '#lib/components/Pages.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import { GENRES, INSTRUMENTS, LEVELS, RADII } from '#lib/keys.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const title = $derived(m.musicians.title(data.city.name));
</script>

<svelte:head><title>{title} · Vagantes</title></svelte:head>

<h1 class="title">{title}</h1>
{#if !data.listed}
	<p>
		{m.profile.unlisted}
		<a href={resolve('/account/profile')}>{m.profile.edit}</a>
	</p>
{/if}
<FilterBox
	filters={[
		{
			name: 'instrument',
			label: m.musicians.instrument,
			value: data.filters.instrument ?? '',
			options: i18n.byName(INSTRUMENTS, m.instruments),
			all: m.filters.any
		},
		{
			name: 'genre',
			label: m.filters.genre,
			value: data.filters.genre ?? '',
			options: i18n.byName(GENRES, m.genres),
			all: m.filters.all
		},
		{
			name: 'level',
			label: m.filters.level,
			value: data.filters.level ?? '',
			options: LEVELS.map((k) => [k, m.levels[k]] as const),
			all: m.filters.all
		},
		{
			name: 'km',
			label: m.filters.distance,
			value: String(data.filters.km),
			options: RADII.map((km) => [String(km), m.filters.upTo(km)] as const),
			usual: '25'
		},
		{
			name: 'show',
			label: m.musicians.show,
			value: data.filters.passing ? 'passing' : '',
			options: [['passing', m.musicians.passing]],
			all: m.filters.all
		}
	]}
/>
<p class="hidden" role="status">{m.musicians.results(data.total)}</p>
{#if data.people.length}
	<div class="notices">
		{#each data.people as person (person.id)}<MusicianCard {person} />{/each}
	</div>
{:else}
	<div class="empty">
		<p>{m.musicians.empty(data.city.name)}</p>
		<a class="button" href={page.url.pathname}>{m.filters.clear}</a>
	</div>
{/if}
<Pages current={data.filters.page} total={data.pages} />
