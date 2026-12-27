<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends Omit<HTMLInputAttributes, 'value'> {
		value?: string;
		name: string;
		label: string;
		/** What is wrong with it, or nothing. */
		problem?: string | null;
	}
	let { name, label, problem, value = $bindable(), ...rest }: Props = $props();
</script>

<div class="field">
	<label for={name}>{label}</label>
	<input
		id={name}
		{name}
		required
		aria-invalid={problem ? 'true' : undefined}
		aria-describedby={problem ? `${name}-problem` : undefined}
		{...rest}
		bind:value
	/>
	<!-- Always there, so that screen readers announce the text when it arrives. -->
	<p id="{name}-problem" class="problem" role="alert">{problem ?? ''}</p>
</div>
