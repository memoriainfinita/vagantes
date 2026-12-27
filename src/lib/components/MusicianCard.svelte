<script lang="ts">
	import { resolve } from '$app/paths';
	import TripBand from './TripBand.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { MusicianCard } from '#lib/server/musicians.ts';

	/** Without a link in the preview of the own profile. */
	let { person, linked = true }: { person: MusicianCard; linked?: boolean } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const title = $derived(
		person.instruments.map((k) => m.instruments[k]).join(', ') || m.profile.noInstrument
	);
	const plays = $derived(
		[
			person.genres.map((k) => m.genres[k]).join(', '),
			person.level && m.musicians.level(m.levels[person.level])
		].filter(Boolean)
	);
	const where = $derived(
		[
			person.city && m.musicians.from(person.city),
			// Of those passing by, the band says where they will be.
			!person.trip && person.km !== null && m.musicians.away(person.km)
		].filter(Boolean)
	);
</script>

<article class="notice-card">
	<h2>
		{#if linked}
			<a href={resolve('/m/[id=id]', { id: person.id })} aria-label="{person.name}, {title}">
				{title}
			</a>
		{:else}{title}{/if}
	</h2>
	<p class="name">{person.name}</p>
	{#if plays.length}<p>{plays.join('. ')}</p>{/if}
	{#if person.bio}<p class="bio">{person.bio}</p>{/if}
	{#if where.length}<p class="soft">{where.join('. ')}</p>{/if}
	{#if person.trip}<TripBand trip={person.trip} />{/if}
</article>
