<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';

	const i18n = getI18n();
	const text = $derived(page.status === 404 ? i18n.m.errors[404] : i18n.m.errors.other);
</script>

<svelte:head><title>{text} · Vagantes</title></svelte:head>
<h1 class="title">{text}</h1>
<a class="button primary" href={resolve('/')}>{i18n.m.errors.home}</a>
