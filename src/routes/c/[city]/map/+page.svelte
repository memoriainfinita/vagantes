<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import CityHead from '#lib/components/CityHead.svelte';
	import Filters from '#lib/components/Filters.svelte';
	import JamMap from '#lib/components/JamMap.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import { jamPath } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const focus = $derived(data.jams.find((j) => String(j.id) === page.url.searchParams.get('jam')));
	const when = (starts: string) =>
		`${i18n.weekday(starts.slice(0, 10), 'short')}, ${starts.slice(11)}`;
</script>

<svelte:head><title>{m.map.title(data.city.name)} · Vagantes</title></svelte:head>

<CityHead onMap city={data.city} measured={data.measured} />
<Filters filters={data.filters} />
<div class="split">
	<div>
		{#key data.city.id}
			<JamMap
				jams={data.jams}
				center={focus ?? data.city}
				zoom={focus ? 14 : 12}
				styles={data.styles}
			/>
		{/key}
	</div>
	<div>
		<p class="count" role="status">{m.list.results(data.total)}</p>
		<ul class="places">
			{#each data.jams as jam (jam.occurrenceId)}
				<li>
					<a href={jamPath(jam)}>
						<b>{jam.title}</b>
						<span>
							{when(jam.starts)}. {jam.area}{jam.cell ? `, ${m.map.approximate}` : ''}
						</span>
					</a>
				</li>
			{/each}
		</ul>
		{#if !data.total}
			<div class="empty">
				<p>{m.list.empty(data.city.name)}</p>
				<div class="buttons">
					<a class="button primary" href={resolve('/c/[city]/new', { city: data.city.slug })}>
						{m.form.createFirst}
					</a>
					<a class="button" href={page.url.pathname}>{m.filters.clear}</a>
				</div>
			</div>
		{/if}
	</div>
</div>
