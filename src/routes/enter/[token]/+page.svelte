<script lang="ts">
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.access);
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
{#if data.email}
	<form method="POST" class="stack">
		<p>{m.enterAs(data.email)}</p>
		<button class="primary">{m.confirm}</button>
	</form>
{:else}
	<div class="stack">
		<p>{m.linkExpired}</p>
		<a class="button primary" href={resolve('/login')}>{m.askAnother}</a>
	</div>
{/if}
