<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { resolve } from '$app/paths';
	import Thread from '#lib/components/Thread.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.chats);
	const room = $derived(data.room);
</script>

<svelte:head><title>{room.name} · Vagantes</title></svelte:head>

{#key room.id}
	<Thread
		name={room.name}
		href={room.jamId === null
			? resolve('/m/[id=id]', { id: room.otherId! })
			: resolve('/j/[id=id]', { id: room.jamId })}
		group={room.jamId !== null}
		messages={room.messages}
		older={room.older ? `?before=${room.messages[0].id}` : null}
		tz={data.tz}
		now={data.now}
		refusal={room.refusal}
		{form}
		action="?/send"
	>
		{#snippet actions()}
			<form method="POST" action="?/mute" {@attach enhance()}>
				<button aria-pressed={room.muted}>{room.muted ? m.muted : m.mute}</button>
			</form>
			{#if room.jamId !== null}
				<form method="POST" action="?/leave" {@attach enhance()}><button>{m.leave}</button></form>
			{/if}
			<a class="button" href="{resolve('/report')}?chat={room.id}">{i18n.m.report.do}</a>
		{/snippet}
	</Thread>
{/key}
