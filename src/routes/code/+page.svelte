<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import Field from '#lib/components/Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.access);
</script>

<svelte:head><title>{m.codeTitle} · Vagantes</title></svelte:head>

<h1 class="title">{m.codeTitle}</h1>
<div class="stack">
	<p>{m.sentTo(data.email)}</p>
	<form method="POST" action="?/confirm" class="stack" novalidate {@attach enhance()}>
		<Field
			name="code"
			label={m.code}
			inputmode="numeric"
			autocomplete="one-time-code"
			maxlength={12}
			class="code"
			problem={form?.problem && m.problems[form.problem]}
		/>
		<button class="primary">{m.confirm}</button>
	</form>
	<form method="POST" action="?/again" class="stack" {@attach enhance()}>
		<p class="soft">{m.wait}</p>
		<button>{m.again}</button>
		<p class="problem" role="status">{form?.sent ? m.sentAgain : ''}</p>
	</form>
</div>
