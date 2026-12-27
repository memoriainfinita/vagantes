<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Choices from '#lib/components/Choices.svelte';
	import CityField from '#lib/components/CityField.svelte';
	import ThisDevice from '#lib/components/ThisDevice.svelte';
	import { focusProblem } from '#lib/focus.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import { GENRES } from '#lib/keys.ts';
	import { NOTICES } from '#lib/notices.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.notices);
	// svelte-ignore state_referenced_locally
	let genres = $state<string[]>([...data.genres]);
	const problem = $derived.by(() => {
		if (!form?.problem) return '';
		return form.problem === 'tooMany' ? m.tooMany : i18n.m.profile.problems[form.problem];
	});
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
<div class="sections">
	<section>
		<h2>{m.here}</h2>
		<p>{m.byMail(data.email)}</p>
		<ThisDevice key={data.key} here={data.here} />
		<noscript><p>{m.noScript}</p></noscript>
	</section>

	<section>
		<h2>{m.follow}</h2>
		<p>{m.followNote}</p>
		{#if data.cities.length}
			<ul class="rows">
				{#each data.cities as city (city.id)}
					<li class="session">
						<a href={resolve('/c/[city]', { city: city.slug })}>{city.name}</a>
						<form method="POST" action="?/unfollow" {@attach enhance()}>
							<input type="hidden" name="id" value={city.id} />
							<button aria-label={m.unfollowOf(city.name)}>{m.unfollow}</button>
						</form>
					</li>
				{/each}
			</ul>
		{/if}
		<form
			method="POST"
			action="?/follow"
			class="stack"
			novalidate
			{@attach enhance(({ formElement }) => async ({ result, update }) => {
				await update({ reset: result.type === 'success' });
				if (result.type === 'failure') await focusProblem(formElement);
			})}
		>
			<CityField
				name="city"
				label={i18n.m.profile.city}
				required
				value={form?.typed ?? ''}
				options={form?.cities ?? []}
				{problem}
			/>
			<button>{m.followIt}</button>
		</form>
	</section>

	<form
		method="POST"
		action="?/save"
		class="long"
		{@attach enhance(
			() =>
				({ update }) =>
					update({ reset: false })
		)}
	>
		<fieldset>
			<legend>{m.which}</legend>
			<div class="ticks">
				{#each NOTICES as kind (kind)}
					<label>
						<input type="checkbox" name="kinds" value={kind} checked={data.wants[kind]} />
						<span><b>{m.kinds[kind].name}</b> {m.kinds[kind].note}</span>
					</label>
				{/each}
			</div>
			<Choices
				name="genres"
				label={m.genres}
				options={i18n.byName(GENRES, i18n.m.genres)}
				bind:chosen={genres}
			/>
		</fieldset>
		<p class="said" role="status">{data.saved && !form ? i18n.m.profile.saved : ''}</p>
		<button class="primary">{i18n.m.form.save}</button>
	</form>
</div>
