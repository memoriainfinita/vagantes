<script lang="ts">
	import { resolve } from '$app/paths';
	import ReportStatus from '#lib/components/ReportStatus.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.report);
</script>

<svelte:head><title>{m.list} · Vagantes</title></svelte:head>

<h1 class="title">{m.list}</h1>
<p class="said" role="status">{data.sent ? m.sent : ''}</p>
{#if data.suspended}
	<div class="empty">
		<p><b>{m.suspended}</b></p>
		<p>{m.suspendedNote}</p>
		<a class="button" href={resolve('/account')}>{i18n.m.account.data}</a>
	</div>
{/if}
<div class="reports">
	{#if data.about.length}
		<section>
			<h2>{m.aboutYou}</h2>
			{#each data.about as report (report.id)}
				<ReportStatus {report} by="reported" now={data.now} />
			{/each}
		</section>
	{/if}
	{#if data.by.length}
		<section>
			<h2>{m.byYou}</h2>
			{#each data.by as report (report.id)}
				<ReportStatus {report} by="reporter" now={data.now} />
			{/each}
		</section>
	{/if}
</div>
{#if !data.by.length && !data.about.length && !data.suspended}<p>{m.nothing}</p>{/if}
