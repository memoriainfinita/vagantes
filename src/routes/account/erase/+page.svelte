<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { resolve } from '$app/paths';
	import Field from '#lib/components/Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
</script>

<svelte:head><title>{m.account.erase} · Vagantes</title></svelte:head>

<h1 class="title">{m.account.erase}</h1>
<form method="POST" class="stack" novalidate {@attach enhance()}>
	{#each m.account.eraseNotes as note (note)}<p>{note}</p>{/each}
	<Field
		name="email"
		type="email"
		label={m.account.eraseConfirm(data.email)}
		autocomplete="off"
		problem={form?.wrong ? m.account.eraseWrong : ''}
	/>
	<div class="buttons">
		<button class="primary">{m.account.eraseYes}</button>
		<a class="button" href={resolve('/account')}>{m.form.discard}</a>
	</div>
</form>
