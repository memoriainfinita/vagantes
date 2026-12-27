<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';

	interface Props extends HTMLInputAttributes {
		name: string;
		label: string;
		/** What is wrong with it, or nothing. */
		problem?: string | null;
	}
	let { name, label, problem, ...rest }: Props = $props();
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
	/>
	<!-- Always there, so that screen readers announce the text when it arrives. -->
	<p id="{name}-problem" class="problem" role="alert">{problem ?? ''}</p>
</div>
