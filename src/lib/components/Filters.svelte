<script lang="ts">
	import FilterBox from './FilterBox.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import { GENRES, INSTRUMENTS, LEVELS, RADII, WHENS } from '#lib/keys.ts';
	import type { Filters } from '#lib/server/jams.ts';

	let { filters }: { filters: Filters } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
</script>

<FilterBox
	kept={filters.order === 'near' ? { order: 'near' } : {}}
	filters={[
		{
			name: 'when',
			label: m.filters.when,
			value: filters.when,
			options: WHENS.map((k) => [k, m.filters.whens[k]] as const),
			usual: 'week'
		},
		{
			name: 'km',
			label: m.filters.distance,
			value: String(filters.km),
			options: RADII.map((km) => [String(km), m.filters.upTo(km)] as const),
			usual: '25'
		},
		{
			name: 'genre',
			label: m.filters.genre,
			value: filters.genre ?? '',
			options: i18n.byName(GENRES, m.genres),
			all: m.filters.all
		},
		{
			name: 'need',
			label: m.filters.need,
			value: filters.need ?? '',
			options: i18n.byName(INSTRUMENTS, m.instruments),
			all: m.filters.any
		},
		{
			name: 'level',
			label: m.filters.level,
			value: filters.level ?? '',
			options: LEVELS.map((k) => [k, m.levels[k]] as const),
			all: m.filters.all
		}
	]}
/>
