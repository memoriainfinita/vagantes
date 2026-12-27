<script lang="ts">
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/index.ts';
	import { withParams } from '#lib/links.ts';

	let { current, total }: { current: number; total: number } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.list);
</script>

{#if total > 1}
	<nav class="pages" aria-label={m.pages}>
		{#if current > 1}
			<a class="button" href={withParams(page.url, { page: String(current - 1) })}>{m.previous}</a>
		{/if}
		<span>{current} / {total}</span>
		{#if current < total}
			<a class="button" href={withParams(page.url, { page: String(current + 1) })}>{m.next}</a>
		{/if}
	</nav>
{/if}
