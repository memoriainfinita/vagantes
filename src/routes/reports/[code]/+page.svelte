<script lang="ts">
	import ReportStatus from '#lib/components/ReportStatus.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.report);
</script>

<svelte:head><title>{m.one} · Vagantes</title></svelte:head>

<h1 class="title">{m.one}</h1>
<p class="said" role="status">{data.sent ? m.sent : ''}</p>
<p>{data.email ? m.byMail : m.keepLink}</p>
<div class="reports"><ReportStatus report={data.report} by="reporter" now={data.now} /></div>
