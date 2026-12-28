<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';
	import { RULES } from '#lib/reports.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.rules);
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
<div class="sections">
	<section>
		<p>{m.intro}</p>
		<ol class="points">
			{#each RULES as rule (rule)}<li><b>{m.list[rule].name}.</b> {m.list[rule].text}</li>{/each}
		</ol>
	</section>
	<section>
		<h2>{m.decide}</h2>
		<ul class="points">
			{#each m.how as line (line)}<li>{line}</li>{/each}
		</ul>
	</section>
	<section>
		<h2>{m.venue}</h2>
		<p>{m.venueText}</p>
	</section>
	<section>
		<h2>{m.limits}</h2>
		<p>{m.limitsText(data.limits.days, data.limits.jams, data.limits.venues)}</p>
	</section>
</div>
