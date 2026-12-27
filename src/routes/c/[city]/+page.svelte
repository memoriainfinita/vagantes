<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import CityHead from '#lib/components/CityHead.svelte';
	import Filters from '#lib/components/Filters.svelte';
	import Pages from '#lib/components/Pages.svelte';
	import JamCard from '#lib/components/JamCard.svelte';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import { VIEWS } from '#lib/keys.ts';
	import { withParams } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const byDate = $derived(data.filters.order === 'date');
	const days = $derived([...new Set(data.jams.map((j) => j.starts.slice(0, 10)))]);
	const dayName = (day: string) =>
		(day === data.today ? `${m.jam.today}, ` : '') +
		i18n.date(day, { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<svelte:head>
	<title>Jams · {data.city.name} · Vagantes</title>
	<meta name="description" content="{data.city.name}. {m.tagline}" />
</svelte:head>

{#snippet choice(changes: Record<string, string | null>, text: string, chosen: boolean)}
	<a
		href={withParams(page.url, changes)}
		data-sveltekit-reset="false"
		data-sveltekit-replacestate
		data-sveltekit-preload-data="false"
		aria-current={chosen ? 'true' : undefined}
	>
		{text}
	</a>
{/snippet}

<CityHead city={data.city} measured={data.measured}>
	<form method="POST" action="?/follow" {@attach enhance()}>
		<button aria-pressed={data.following}>
			{data.following ? m.notices.following : m.notices.followIt}
		</button>
	</form>
</CityHead>
<p class="said" role="status">
	{#if form?.followed}
		{m.notices.followed} <a href={resolve('/account/notices')}>{m.notices.choose}</a>
	{:else if form?.tooMany}
		{m.notices.tooMany}
	{/if}
</p>
<Filters filters={data.filters} />
<div class="modes">
	<div class="segment" role="group" aria-label={m.order.label}>
		{@render choice({ order: null }, m.order.date, byDate)}
		{@render choice({ order: 'near' }, m.order.near, !byDate)}
	</div>
	<p class="count" role="status">{m.list.results(data.total)}</p>
	<div class="segment" role="group" aria-label={m.view.label}>
		{#each VIEWS as view (view)}
			{@render choice({ view }, m.view[view], data.view === view)}
		{/each}
	</div>
</div>

{#if data.jams.length}
	<div class="jams {data.view} by-{data.filters.order}">
		{#if byDate}
			{#each days as day (day)}
				<section>
					<h2>{capital(dayName(day))}</h2>
					{#each data.jams.filter((j) => j.starts.startsWith(day)) as jam (jam.occurrenceId)}
						<JamCard {jam} today={data.today} />
					{/each}
				</section>
			{/each}
		{:else}
			<section>
				<h2 class="hidden">{m.order.near}</h2>
				{#each data.jams as jam (jam.occurrenceId)}<JamCard {jam} today={data.today} />{/each}
			</section>
		{/if}
	</div>
{:else}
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
<Pages current={data.filters.page} total={data.pages} />
