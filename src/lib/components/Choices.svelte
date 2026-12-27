<script lang="ts">
	interface Props {
		name: string;
		label: string;
		options: readonly (readonly [key: string, text: string])[];
		/** In the order in which they were chosen. */
		chosen: string[];
		problem?: string;
	}
	let { name, label, options, chosen = $bindable(), problem }: Props = $props();
	const toggle = (key: string, on: boolean) => {
		const others = chosen.filter((k) => k !== key);
		chosen = on ? [...others, key] : others;
	};
</script>

<div class="field">
	<span id="{name}-label" class="label">{label}</span>
	<div role="group" aria-labelledby="{name}-label" class="choices">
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
