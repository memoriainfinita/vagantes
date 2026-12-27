<script lang="ts">
	import { resolve } from '$app/paths';
	import JamCard from '#lib/components/JamCard.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const PARTS = ['organizer', 'approved', 'requested', 'invited', 'saved'] as const;
	const groups = $derived(
		PARTS.map((part) => ({ part, jams: data.jams.filter((j) => j.part === part) })).filter(
			(group) => group.jams.length
		)
	);
</script>

<svelte:head><title>{m.mine.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.mine.title}</h1>
{#if groups.length}
	<div class="jams lines by-near">
		{#each groups as { part, jams } (part)}
			<section>
				<h2>{m.mine.parts[part]}</h2>
				{#each jams as jam (jam.occurrenceId)}
					<JamCard {jam} today={jam.today} city={jam.city} waiting={jam.waiting} />
				{/each}
			</section>
		{/each}
	</div>
{:else}
	<div class="empty">
		<p>{m.mine.empty}</p>
		<a class="button primary" href={resolve('/')}>{m.errors.home}</a>
	</div>
{/if}
