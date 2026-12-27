<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		value?: string;
		name: string;
		label: string;
		/** What is wrong with it, or nothing. */
		problem?: string | null;
	}
	let { name, label, problem, required = true, value = $bindable(), ...rest }: Props = $props();
</script>

<!-- Not `required`: an empty field would be read as invalid before anything is written. -->
<div class="field">
	<label for={name}>{label}</label>
	<input
		id={name}
		{name}
		aria-required={required}
		aria-invalid={problem ? 'true' : undefined}
		aria-describedby={problem ? `${name}-problem` : undefined}
		{...rest}
		bind:value
	/>
	<p id="{name}-problem" class="problem">{problem ?? ''}</p>
</div>
