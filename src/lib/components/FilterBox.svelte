<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { browser } from '$app/env';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { app } from '#lib/browser.svelte.ts';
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

	// Something may have been chosen while the page was still loading.
	const early = untrack(() =>
		browser && !app.started
			? filters.flatMap((filter) => {
					const select = document.querySelector<HTMLSelectElement>(
						`#filters select[name=${filter.name}]`
					);
					return select && select.value !== filter.value ? [{ filter, value: select.value }] : [];
				})
			: []
	);
	onMount(() => {
		if (!early.length) return;
		const params: Record<string, string | null> = {};
		for (const { filter, value } of early)
			params[filter.name] = value === filter.usual ? null : value;
		void goto(withParams(page.url, params), { reset: false, replace: true });
	});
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
	<!-- Otherwise some browsers bring back what was chosen in another visit. -->
	<form id="filters" autocomplete="off" class={['filters', { open }]} aria-label={m.title}>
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
