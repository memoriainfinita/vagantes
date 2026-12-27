<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		name: string;
		label: string;
		options: readonly (readonly [key: string, text: string])[];
		/** In the order in which they were chosen. */
		chosen: string[];
		problem?: string;
	}
	let { name, label, options, chosen = $bindable(), problem }: Props = $props();
	// Checkboxes are sent in the order of the page: these go before, in the one chosen. Only once
	// there is JavaScript, or they would send what was unticked.
	let live = $state(false);
	onMount(() => {
		live = true;
	});
	const toggle = (key: string, on: boolean) => {
		const others = chosen.filter((k) => k !== key);
		chosen = on ? [...others, key] : others;
	};
</script>

<div class="field">
	<span id="{name}-label" class="label">{label}</span>
	<div role="group" aria-labelledby="{name}-label" class="choices">
		{#if live}
			{#each chosen as key (key)}<input type="hidden" {name} value={key} />{/each}
		{/if}
		{#each options as [key, text] (key)}
			<label>
				<input
					type="checkbox"
					{name}
					value={key}
					checked={chosen.includes(key)}
					onchange={(e) => toggle(key, e.currentTarget.checked)}
					aria-invalid={problem ? 'true' : undefined}
					aria-describedby={problem ? `${name}-problem` : undefined}
				/><span>{text}</span>
			</label>
		{/each}
	</div>
	{#if problem !== undefined}<p id="{name}-problem" class="problem" role="alert">{problem}</p>{/if}
</div>
