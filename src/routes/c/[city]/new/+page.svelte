<script lang="ts">
	import { resolve } from '$app/paths';
	import JamForm from '#lib/components/JamForm.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const until = $derived(
		data.limits &&
			i18n.date(new Date(data.limits.until).toISOString().slice(0, 10), {
				day: 'numeric',
				month: 'long'
			})
	);
	const KINDS = ['user', 'venue'] as const;
</script>

<svelte:head><title>{m.form.create} · {data.city.name} · Vagantes</title></svelte:head>

<h1 class="title">{m.form.create}</h1>
<div class="intro">
	<p>{m.form.inCity(data.city.name)}</p>
	<div class="segment" role="group" aria-label={m.form.who}>
		{#each KINDS as kind (kind)}
			<a
				href={kind === 'user' ? '?' : '?kind=venue'}
				data-sveltekit-reset="false"
				data-sveltekit-replacestate
				aria-current={data.kind === kind ? 'true' : undefined}
			>
				{m.form.kinds[kind]}
			</a>
		{/each}
	</div>
	{#if data.kind === 'venue'}<p class="soft">{m.form.venueNote}</p>{/if}
	{#if data.limits && until}
		<p class="soft">{m.form.limits(until, data.limits.jams, data.limits.venues)}</p>
	{/if}
</div>
{#if data.mayPublish}
	<JamForm
		kind={data.kind}
		city={data.city}
		initial={form?.values ?? data.initial}
		today={data.today}
		clock={data.clock}
		styles={data.styles}
		problems={form?.problems}
		general={form?.withdrawn
			? m.form.withdrawn
			: form?.limit
				? m.form.limitReached
				: form?.problems
					? m.form.review
					: ''}
		warned={!!form?.similar}
		submit={form?.similar ? m.form.publishAnyway : m.form.publish}
		cancel={resolve('/c/[city]', { city: data.city.slug })}
		{extra}
	/>
{:else}
	<p class="notice">{m.form.limitReached}</p>
{/if}

{#snippet extra()}
	{#if form?.similar}
		<div class="notice similar" role="alert">
			<p>{m.form.similar}</p>
			<ul class="places">
				{#each form.similar as jam (jam.id)}
					<li>
						<a href={resolve('/j/[id=id]', { id: jam.id })}>
							<b>{jam.title}</b> <span>{jam.address}</span>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}
