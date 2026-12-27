<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.chats);
	const open = $derived(page.route.id !== '/chats');

	$effect(() => {
		const events = new EventSource(resolve('/chats/events'));
		let lost = false;
		events.onmessage = () => void refreshAll();
		events.onerror = () => {
			lost = true;
		};
		// What arrived while there was no connection.
		events.onopen = () => {
			if (lost) void refreshAll();
			lost = false;
		};
		return () => events.close();
	});
</script>

<div class={['chats', { open }]}>
	{#if open}<p class="title">{m.title}</p>{:else}<h1 class="title">{m.title}</h1>{/if}
	<div class="two">
		<!-- Opening one marks it as read, so it is not loaded before it is pressed. -->
		<nav class="rooms" aria-label={m.title} data-sveltekit-preload-data="false">
			{#if data.rooms.length}
				<ul>
					{#each data.rooms as room (room.id)}
						<li>
							<a
								href={resolve('/chats/[id=id]', { id: room.id })}
								aria-current={page.route.id === '/chats/[id=id]' && page.params.id === room.id
									? 'page'
									: undefined}
							>
								<b>{room.name}</b>
								{#if room.unread && !room.muted}
									<span class="unread">
										{room.unread}<span class="hidden">{m.unread(room.unread)}</span>
									</span>
								{/if}
								<span class="last">
									{room.last.mine ? `${m.you}: ` : room.jamId ? `${room.last.who}: ` : ''}{room.last
										.text}
								</span>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<p>{m.none}</p>
			{/if}
		</nav>
		{@render children()}
	</div>
</div>
