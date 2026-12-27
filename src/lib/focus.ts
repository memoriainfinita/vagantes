import { tick } from 'svelte';

/** Moves to the first field with a problem, so that it is not missed in a long form. */
export async function focusProblem(form: HTMLFormElement) {
	await tick();
	// In a group of options, its first one.
	form
		.querySelector<HTMLElement>(
			':is(input, select, textarea)[aria-invalid=true], [role=radiogroup][aria-invalid=true] input'
		)
		?.focus();
}
