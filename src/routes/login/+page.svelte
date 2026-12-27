<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import Field from '#lib/components/Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.access);
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
<form method="POST" class="stack" novalidate {@attach enhance()}>
	<input type="hidden" name="back" value={data.back} />
	<p>{m.how}</p>
	<Field
		name="email"
		label={m.email}
		type="email"
		autocomplete="email"
		value={form?.email ?? ''}
		problem={form && m.problems[form.problem]}
	/>
	<button class="primary">{m.send}</button>
	<p class="soft">{m.inviteOnly}</p>
</form>
