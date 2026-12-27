<script lang="ts">
	import { resolve } from '$app/paths';
	import TripBand from '#lib/components/TripBand.svelte';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import { jamPath } from '#lib/links.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const who = $derived(data.musician);
	const profile = $derived(who.profile);
	const rows = $derived.by(() => {
		const list: [string, string][] = [];
		if (profile.genres.length)
			list.push([m.jam.fields.genres, profile.genres.map((k) => m.genres[k]).join(', ')]);
		if (profile.level) list.push([m.jam.fields.level, m.levels[profile.level]]);
		if (profile.languages.length)
			list.push([
				m.jam.fields.languages,
				capital(profile.languages.map((l) => i18n.language(l)).join(', '))
			]);
		if (who.city)
			list.push([m.profile.city, `${who.city.name}, ${i18n.country(who.city.country)}`]);
		return list;
	});
	const short = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
</script>

<svelte:head><title>{who.name} · Vagantes</title></svelte:head>

{#if data.back}
	<a class="back" href={resolve('/c/[city]/musicians', { city: data.back })}>{m.musicians.back}</a>
{/if}
<article class="musician">
	<h1 class="title">{who.name}</h1>
	{#if profile.instruments.length}
		<p class="trade">{profile.instruments.map((k) => m.instruments[k]).join(', ')}</p>
	{:else}
		<p>{data.own ? m.profile.unlisted : m.musicians.noProfile}</p>
	{/if}
	{#each who.trips as trip (trip.id)}<TripBand {trip} />{/each}
	{#if profile.bio}<p class="text">{profile.bio}</p>{/if}
	<dl>
		{#each rows as [name, value] (name)}
			<div>
				<dt>{name}</dt>
				<dd>{value}</dd>
			</div>
		{/each}
		{#if profile.links.length}
			<div>
				<dt>{m.profile.links}</dt>
				<dd class="dates">
					{#each profile.links as link (link)}
						<a class="url" href={link} rel="nofollow ugc noreferrer">{short(link)}</a>
					{/each}
				</dd>
			</div>
		{/if}
		{#if who.going.length}
			<div>
				<dt>{m.musicians.goesTo}</dt>
				<dd class="dates">
					{#each who.going as jam (jam.id)}<a href={jamPath(jam)}>{jam.title}</a>{/each}
				</dd>
			</div>
		{/if}
	</dl>
	{#if data.own}
		<div class="buttons">
			<a class="button primary" href={resolve('/account/profile')}>{m.profile.edit}</a>
		</div>
	{/if}
</article>
