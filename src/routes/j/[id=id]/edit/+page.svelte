<script lang="ts">
	import { resolve } from '$app/paths';
	import JamForm from '#lib/components/JamForm.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.form);
	const title = $derived(data.kind === 'venue' ? m.correct : m.edit);
</script>

<svelte:head><title>{title} · Vagantes</title></svelte:head>

<h1 class="title">{title}</h1>
{#if data.kind === 'venue'}<p class="intro soft">{m.correctNote}</p>{/if}
<JamForm
	editing
	kind={data.kind}
	city={data.city}
	initial={form?.values ?? data.initial}
	today={data.today}
	clock={data.clock}
	styles={data.styles}
	taken={data.taken}
	problems={form?.problems}
	general={form?.withdrawn ? m.withdrawn : form?.problems ? m.review : ''}
	submit={m.save}
	cancel={resolve('/j/[id=id]', { id: data.id })}
/>
