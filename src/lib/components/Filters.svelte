<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/index.ts';
	import { GENRES, INSTRUMENTS, LEVELS, RADII, WHENS } from '#lib/keys.ts';
	import { withParams } from '#lib/links.ts';
	import type { Filters } from '#lib/server/jams.ts';

	let { filters }: { filters: Filters } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	let open = $state(false);

	const active = $derived(
		[filters.when !== 'week', filters.km !== 25, filters.genre, filters.need, filters.level].filter(
			Boolean
		).length
	);
	type Option = readonly [key: string, name: string];
	const byName = (keys: readonly string[], names: Record<string, string>): Option[] =>
		keys
			.map((key) => [key, names[key]] as const)
			.sort((a, b) => a[1].localeCompare(b[1], i18n.lang));

	const DEFAULTS: Record<string, string> = { when: 'week', km: '25' };
	function change(e: Event & { currentTarget: HTMLSelectElement }) {
		const { name, value } = e.currentTarget;
		void goto(withParams(page.url, { [name]: value === DEFAULTS[name] ? null : value }), {
			reset: false,
			replace: true
		});
	}
</script>

{#snippet field(name: string, label: string, value: string, options: Option[], all?: string)}
	<label>
		<span>{label}</span><select {name} {value} onchange={change}>
			{#if all}<option value="">{all}</option>{/if}
			{#each options as [key, text] (key)}<option value={key}>{text}</option>{/each}
		</select>
	</label>
{/snippet}

<div class="filter-box">
	<button
		type="button"
		class="filter-toggle"
		aria-expanded={open}
		aria-controls="filters"
		onclick={() => (open = !open)}
	>
		{active ? m.filters.count(active) : m.filters.title}
	</button>
	<form id="filters" class={['filters', { open }]} aria-label={m.filters.title}>
		{#if filters.order === 'near'}<input type="hidden" name="order" value="near" />{/if}
		{@render field(
			'when',
			m.filters.when,
			filters.when,
			WHENS.map((k) => [k, m.filters.whens[k]] as const)
		)}
		{@render field(
			'km',
			m.filters.distance,
			String(filters.km),
			RADII.map((km) => [String(km), m.filters.upTo(km)] as const)
		)}
		{@render field(
			'genre',
			m.filters.genre,
			filters.genre ?? '',
			byName(GENRES, m.genres),
			m.filters.all
		)}
		{@render field(
			'need',
			m.filters.need,
			filters.need ?? '',
			byName(INSTRUMENTS, m.instruments),
			m.filters.any
		)}
		{@render field(
			'level',
			m.filters.level,
			filters.level ?? '',
			LEVELS.map((k) => [k, m.levels[k]] as const),
			m.filters.all
		)}
		<noscript><button>{m.filters.apply}</button></noscript>
	</form>
</div>
