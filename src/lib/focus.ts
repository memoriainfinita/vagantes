import { tick } from 'svelte';

/** Moves to the first field with a problem, so that it is not missed in a long form. */
export async function focusProblem(form: HTMLFormElement) {
	await tick();
	form.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
}
