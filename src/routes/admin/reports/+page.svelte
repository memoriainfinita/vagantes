<script lang="ts">
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.admin);
	const r = $derived(i18n.m.report);
	const GROUPS = ['yours', 'others', 'done'] as const;
	const groups = $derived(
		GROUPS.map((group) => ({
			group,
			reports: data.reports.filter((x) => x.group === group)
		})).filter((g) => g.reports.length)
	);
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
<div class="sections">
	{#each groups as { group, reports } (group)}
		<section>
			<h2>{m.groups[group]}</h2>
			{#if group === 'others'}<p class="soft">{m.othersNote}</p>{/if}
			<ul class="rows">
				{#each reports as report (report.id)}
					<li class="session">
						<div>
							<a href={resolve('/admin/reports/[id=id]', { id: report.id })}>
								<b>{report.about ?? r.gone}</b>
							</a>
							<span class="soft">
								{r.reasons[report.reason]}, {i18n.ago(report.at, data.now)}{report.state ===
								'appealed'
									? `. ${m.appealed}`
									: ''}
							</span>
						</div>
					</li>
				{/each}
			</ul>
		</section>
	{:else}
		<p>{m.none}</p>
	{/each}
</div>
