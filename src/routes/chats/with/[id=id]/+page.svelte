<script lang="ts">
	import { resolve } from '$app/paths';
	import Thread from '#lib/components/Thread.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
</script>

<svelte:head><title>{data.other.name} · Vagantes</title></svelte:head>

<Thread
	name={data.other.name}
	href={resolve('/m/[id=id]', { id: data.other.id })}
	group={false}
	messages={[]}
	tz={data.tz}
	now={data.now}
	refusal={data.refusal}
	{form}
	action=""
>
	{#snippet actions()}<p class="soft">{i18n.m.chats.first}</p>{/snippet}
</Thread>
