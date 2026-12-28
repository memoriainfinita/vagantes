import { tick } from 'svelte';
import { enhance as send } from '$app/forms';

const FOCUSABLE =
	'a[href], button:not(:disabled), summary, select, textarea, input:not([type=hidden])';

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const ticked = (field: Control) =>
	field instanceof HTMLInputElement && ['checkbox', 'radio'].includes(field.type)
		? field.checked
		: null;

/**
 * What was filled in while the page was still loading, which Svelte would put back as the server
 * sent it. Call it before the page starts, and what it returns once it has. The filters look
 * after themselves.
 */
export function keepFilled() {
	const fields = [
		...document.querySelectorAll<Control>(
			'main :is(input:not([type=hidden]), select, textarea):not(#filters *)'
		)
	].map((field) => ({ field, value: field.value, on: ticked(field) }));
	return () => {
		for (const { field, value, on } of fields) {
			if (!field.isConnected) continue;
			if (on === null) {
				if (field.value === value) continue;
				field.value = value;
			} else {
				// Ticking an option already unticks the others.
				if (field.type === 'radio' && !on) continue;
				if (ticked(field) === on) continue;
				(field as HTMLInputElement).checked = on;
			}
			field.dispatchEvent(new Event('input', { bubbles: true }));
			field.dispatchEvent(new Event('change', { bubbles: true }));
		}
	};
}

/** Moves to the first field with a problem, whose text is read with it. */
async function focusProblem(form: HTMLFormElement) {
	// In a group of options, its first one.
	const field = form.querySelector<HTMLElement>(
		':is(input, select, textarea)[aria-invalid=true], [role=radiogroup][aria-invalid=true] input'
	);
	if (field && field === document.activeElement) {
		// Screen readers say nothing if it was already there, nor if it comes back at once.
		field.blur();
		await new Promise((done) => setTimeout(done, 100));
		if (document.activeElement !== document.body) return;
	}
	field?.focus();
}

/** Where to go if a form disappears: what is left of its group, what followed it, or its page. */
function waysOut(form: HTMLFormElement) {
	const main = form.closest('main');
	const all = [...(main?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
	const next = all.filter(
		(e) => form.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING
	);
	const groups: Element[] = [];
	for (let e = form.parentElement; e && e !== main; e = e.parentElement)
		if (e.matches('.buttons, ul')) groups.push(e);
	return () => {
		for (const group of groups) {
			const left = group.isConnected && group.querySelector<HTMLElement>(FOCUSABLE);
			if (left) return left;
		}
		return (
			next.find((e) => !form.contains(e) && e.isConnected && e.checkVisibility()) ??
			main?.querySelector<HTMLElement>(FOCUSABLE)
		);
	};
}

/**
 * Sends a form without leaving the page, and keeps the focus, which SvelteKit takes back to the
 * page: on what has to be corrected, where it was or, if that is gone, on what is left next to it.
 */
export const enhance = ({ reset = true }: { reset?: boolean } = {}) =>
	send(({ formElement }) => {
		const wayOut = waysOut(formElement);
		const before = document.activeElement;
		return async ({ result, update }) => {
			await update({ reset });
			if (result.type === 'redirect') return;
			await tick();
			if (result.type === 'failure') await focusProblem(formElement);
			if (document.activeElement !== document.body) return;
			if (!formElement.isConnected) wayOut()?.focus();
			else if (before instanceof HTMLElement && formElement.contains(before)) before.focus();
		};
	});
