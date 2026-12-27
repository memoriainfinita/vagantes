<script lang="ts">
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const day = (local: string) =>
		i18n.date(local.slice(0, 10), { weekday: 'long', day: 'numeric', month: 'long' });
</script>

<svelte:head><title>{m.offline.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.offline.title}</h1>
<div class="offline">
	<p>
		{data.at ? m.offline.saved(m.notices.at(day(data.at), data.at.slice(11, 16))) : m.offline.none}
	</p>
	<!-- The address is the one that could not be opened. -->
	<!-- svelte-ignore a11y_invalid_attribute -->
	<p><a class="button" href="">{m.offline.again}</a></p>
	{#each data.jams as jam (jam.occurrenceId)}
		<article class="sheet g-{jam.genres[0]}">
			<div class="headline">
				<p class="time"><time datetime={jam.starts}>{jam.starts.slice(11)}</time></p>
				<h2>{jam.title}</h2>
				<p class="date">
					{capital(day(jam.starts))}{jam.ends ? `, ${m.jam.until(jam.ends.slice(11))}` : ''}, {m.jam.cityTime(
						jam.city.name
					)}
				</p>
			</div>
			<div class="body">
				<dl>
					<div>
						<dt>{m.jam.fields.place}</dt>
						<dd>{[jam.address, jam.area, jam.city.name].filter(Boolean).join(', ')}</dd>
					</div>
					{#if jam.equipment.length}
						<div>
							<dt>{m.jam.fields.equipment}</dt>
							<dd>{jam.equipment.map((key) => m.equipment[key]).join(', ')}</dd>
						</div>
					{/if}
					<div>
						<dt>{m.jam.fields.cost}</dt>
						<dd>{m.costs[jam.cost]}</dd>
					</div>
				</dl>
				{#if jam.description}<p class="text">{jam.description}</p>{/if}
			</div>
		</article>
	{/each}
</div>
