<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { MESSAGE_LENGTH } from '#lib/chat.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { Message, Refusal } from '#lib/server/rooms.ts';

	interface Props {
		name: string;
		/** The page of the jam or the person. */
		href: string;
		group: boolean;
		messages: Message[];
		older?: string | null;
		tz: string;
		now: number;
		refusal: Refusal | null;
		form: { typed: string; refusal: Refusal | 'empty' | 'tooFast' } | null;
		action: string;
		/** What else can be done with it. */
		actions: Snippet;
	}
	let { name, href, group, messages, older, tz, now, refusal, form, action, actions }: Props =
		$props();
	const i18n = getI18n();
	const m = $derived(i18n.m.chats);

	// The server only guesses the zone, from the city that was last looked at.
	let own = $state('');
	onMount(() => {
		own = Intl.DateTimeFormat().resolvedOptions().timeZone;
	});
	const zone = $derived(own || tz);
	const latest = $derived(messages.at(-1)?.id);
	const problem = $derived(form ? m.refusals[form.refusal] : refusal ? m.refusals[refusal] : '');
</script>

<section class="thread" aria-label={m.with(name)}>
	<a class="back" href={resolve('/chats')}>{m.all}</a>
	<header>
		<h1><a {href}>{name}</a></h1>
		<div class="buttons">{@render actions()}</div>
	</header>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="messages"
		role="log"
		tabindex="0"
		aria-label={m.messages}
		{@attach (box: HTMLElement) => {
			if (latest) box.scrollTop = box.scrollHeight;
		}}
	>
		{#if older}<a class="button" href={older}>{m.older}</a>{/if}
		<ol>
			{#each messages as message (message.id)}
				<li class={{ mine: message.mine }}>
					<p class="who">
						{#if message.mine}<span class="hidden">{m.you}, </span>{:else if group}<a
								href={resolve('/m/[id=id]', { id: message.userId })}
							>
								{message.who}
							</a>,
						{/if}
						<time datetime={new Date(message.at).toISOString()}>
							{i18n.moment(message.at, now, zone)}
						</time>
					</p>
					<p class="said-text">{message.text}</p>
				</li>
			{/each}
		</ol>
	</div>
	<p class="problem" id="refusal" role="alert">{problem}</p>
	{#if !refusal}
		<form method="POST" {action} class="write" {@attach enhance()}>
			<label class="hidden" for="text">{m.message}</label>
			<input
				id="text"
				name="text"
				required
				autocomplete="off"
				maxlength={MESSAGE_LENGTH}
				placeholder={m.message}
				value={form?.typed ?? ''}
				aria-describedby="refusal"
			/>
			<button class="primary">{m.send}</button>
		</form>
	{/if}
	<p class="soft">{m.privacy}</p>
</section>
