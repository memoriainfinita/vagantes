<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getI18n } from '#lib/i18n/index.ts';
	import { withParams } from '#lib/links.ts';

	export interface Filter {
		name: string;
		label: string;
		value: string;
		options: readonly (readonly [key: string, name: string])[];
		/** Text of the choice that filters nothing. */
		all?: string;
		/** The value when nothing is chosen, if it is not empty. */
		usual?: string;
	}
	/** `kept` are other parameters of the address that a form without JavaScript must send. */
	let { filters, kept = {} }: { filters: Filter[]; kept?: Record<string, string> } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.filters);
	let open = $state(false);
	const active = $derived(filters.filter((f) => f.value !== (f.usual ?? '')).length);

	function change(filter: Filter, value: string) {
		void goto(withParams(page.url, { [filter.name]: value === filter.usual ? null : value }), {
			reset: false,
			replace: true
		});
	}
</script>

<div class="filter-box">
	<button
		type="button"
		class="filter-toggle"
		aria-expanded={open}
		aria-controls="filters"
		onclick={() => (open = !open)}
	>
		{active ? m.count(active) : m.title}
	</button>
	<form id="filters" class={['filters', { open }]} aria-label={m.title}>
		{#each Object.entries(kept) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		{#each filters as filter (filter.name)}
			<label>
				<span>{filter.label}</span><select
					name={filter.name}
					value={filter.value}
					onchange={(e) => change(filter, e.currentTarget.value)}
				>
					{#if filter.all}<option value="">{filter.all}</option>{/if}
					{#each filter.options as [key, text] (key)}<option value={key}>{text}</option>{/each}
				</select>
			</label>
		{/each}
		<noscript><button>{m.apply}</button></noscript>
	</form>
</div>
