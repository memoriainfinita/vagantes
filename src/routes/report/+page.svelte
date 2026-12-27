<script lang="ts">
	import { enhance } from '$app/forms';
	import Field from '#lib/components/Field.svelte';
	import { focusProblem } from '#lib/focus.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import { REASONS, REPORT_LENGTH } from '#lib/reports.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.report);
	const venue = $derived(data.kind === 'venue');
	const title = $derived(venue ? m.venueTitle : m.title);
	const typed = $derived(form?.typed);
	const problems = $derived(form?.problems);
</script>

<svelte:head><title>{title} · Vagantes</title></svelte:head>

<h1 class="title">{title}</h1>
<form
	method="POST"
	class="long report"
	novalidate
	{@attach enhance(({ formElement }) => async ({ result, update }) => {
		await update({ reset: false });
		if (result.type === 'failure') await focusProblem(formElement);
	})}
>
	<p class="trade">{data.kind === 'chat' ? m.chatOf(data.name) : data.name}</p>
	{#if venue}
		<p>{m.venueNote}</p>
	{:else}
		<fieldset>
			<legend id="reason-label">{m.reason}</legend>
			<div
				class="ticks"
				role="radiogroup"
				aria-labelledby="reason-label"
				aria-invalid={problems?.reason ? 'true' : undefined}
				aria-describedby="reason-problem"
			>
				{#each REASONS as reason (reason)}
					<label>
						<input
							type="radio"
							name="reason"
							value={reason}
							required
							checked={typed?.reason === reason}
						/>
						<span>{m.reasons[reason]}</span>
					</label>
				{/each}
			</div>
			<p id="reason-problem" class="problem" role="alert">
				{problems?.reason ? m.problems.reason : ''}
			</p>
		</fieldset>
	{/if}
	<div class="field">
		<label for="text">{venue ? m.venueText : m.text}</label>
		<textarea
			id="text"
			name="text"
			rows="4"
			required
			maxlength={REPORT_LENGTH}
			value={typed?.text ?? ''}
			aria-invalid={problems?.text ? 'true' : undefined}
			aria-describedby="text-problem"></textarea>
		<p id="text-problem" class="problem" role="alert">{problems?.text ? m.problems.text : ''}</p>
	</div>
	{#if data.messages.length}
		<fieldset>
			<legend>{m.messages}</legend>
			<p class="soft">{data.kind === 'chat' ? m.messagesOfOne : m.messagesNote}</p>
			<div class="ticks">
				{#each data.messages as message (message.id)}
					<label>
						<input
							type="checkbox"
							name="message"
							value={message.id}
							checked={typed?.messages.includes(message.id)}
							aria-invalid={problems?.messages ? 'true' : undefined}
							aria-describedby="messages-problem"
						/>
						<span>
							{#if data.kind === 'chat'}<b>{message.who}:</b>{/if}
							{message.text}
						</span>
					</label>
				{/each}
			</div>
		</fieldset>
	{/if}
	<p id="messages-problem" class="problem" role="alert">
		{problems?.messages ? m.problems.messages : problems?.tooMany ? m.problems.tooMany : ''}
	</p>
	{#if data.signedIn && data.kind === 'person'}
		<div class="ticks">
			<label>
				<input type="checkbox" name="block" checked={typed?.block} /><span>{m.block}</span>
			</label>
		</div>
	{/if}
	{#if !data.signedIn}
		<Field
			name="email"
			type="email"
			label={venue ? m.venueEmail : m.email}
			required={venue}
			autocomplete="email"
			value={typed?.email ?? ''}
			problem={problems?.email ? m.problems.email : ''}
		/>
	{/if}
	<p class="soft">{m.what}</p>
	<div class="buttons">
		<button class="primary">{venue ? m.venueSend : m.send}</button>
		<a class="button" href={data.back}>{i18n.m.form.discard}</a>
	</div>
</form>
