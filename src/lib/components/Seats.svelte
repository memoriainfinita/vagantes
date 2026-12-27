<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';

	let { capacity, taken }: { capacity: number | null; taken: number } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.jam);
</script>

<div class="seats">
	{#if capacity === null}
		<p>{m.noLimit}</p>
	{:else}
		<p>{m.seats(capacity - taken, capacity)}</p>
		<div class={['tabs', { many: capacity > 10 }]} aria-hidden="true">
			{#each { length: capacity }, i (i)}
				<i class={i < taken ? 'taken' : 'free'}><b>{m.seat}</b></i>
			{/each}
		</div>
	{/if}
</div>
