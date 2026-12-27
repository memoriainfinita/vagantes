<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Seats from '#lib/components/Seats.svelte';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const jam = $derived(data.jam);
	const day = $derived(jam.starts.slice(0, 10));
	const dayName = $derived(
		(day === data.today ? `${m.jam.today}, ` : '') +
			i18n.date(day, { weekday: 'long', day: 'numeric', month: 'long' })
	);
	const until = $derived(jam.ends && !jam.now ? `, ${m.jam.until(jam.ends.slice(11))}` : '');
	const notice = $derived(
		jam.cancelled ? m.jam.cancelled : jam.past ? m.jam.past : jam.hidden ? m.jam.hidden : ''
	);
	const names = (keys: string[], all: Record<string, string>) => keys.map((k) => all[k]).join(', ');

	const rows = $derived.by(() => {
		const f = m.jam.fields;
		const list: [string, string][] = [[f.genres, names(jam.genres, m.genres)]];
		if (jam.needs.length) list.push([f.needs, names(jam.needs, m.instruments)]);
		list.push(
			[f.level, m.levels[jam.level]],
			[
				f.place,
				jam.address === null ? m.jam.addressHidden(jam.area) : `${jam.address}, ${jam.area}`
			]
		);
		if (jam.equipment.length) list.push([f.equipment, names(jam.equipment, m.equipment)]);
		if (jam.languages.length)
			list.push([f.languages, capital(jam.languages.map((l) => i18n.language(l)).join(', '))]);
		list.push([f.cost, m.costs[jam.cost]]);
		if (jam.confirmedAt === null) list.push([f.going, m.jam.people(jam.taken)]);
		else {
			const ago = capital(i18n.ago(jam.confirmedAt, data.now));
			list.push([f.confirmed, jam.doubts ? `${ago}. ${m.jam.doubts}` : ago]);
		}
		if (!notice) list.push([f.status, m.jam.status[jam.status]]);
		return list;
	});

	let copied = $state('');
	async function copy() {
		try {
			await navigator.clipboard.writeText(page.url.href);
			copied = m.jam.copied;
		} catch {
			copied = m.jam.copyFailed;
		}
	}
</script>

<svelte:head>
	<title>{jam.title} · {data.city.name} · Vagantes</title>
	<meta name="description" content={jam.description} />
	<meta property="og:title" content={jam.title} />
	<meta
		property="og:description"
		content="{capital(dayName)}, {jam.starts.slice(11)}. {jam.area}"
	/>
</svelte:head>

<a class="back" href={resolve('/c/[city]', { city: data.city.slug })}>{m.jam.back}</a>
<article class="sheet g-{jam.genres[0]}">
	<div class="headline">
		<p class="time">
			<time datetime={jam.starts}>{jam.starts.slice(11)}</time>
			{#if jam.now && !jam.cancelled}<span class="now">
					{jam.ends ? m.jam.nowUntil(jam.ends.slice(11)) : m.jam.now}
				</span>{/if}
		</p>
		<h1>{jam.title}</h1>
		<p class="date">{capital(dayName)}{until}, {m.jam.cityTime(data.city.name)}</p>
		{#if jam.recurrence}<p>{i18n.recurrence(jam.recurrence, jam.seriesDate)}</p>{/if}
	</div>
	<Seats capacity={jam.capacity} taken={jam.taken} />
	<div class="body">
		{#if notice}<p class="notice">{notice}</p>{/if}
		{#if jam.description}<p class="text">{jam.description}</p>{/if}
		<dl>
			{#each rows as [name, value] (name)}
				<div>
					<dt>{name}</dt>
					<dd>{value}</dd>
				</div>
			{/each}
			{#if jam.otherDates.length}
				<div>
					<dt>{m.jam.fields.dates}</dt>
					<dd class="dates">
						{#each jam.otherDates as date (date)}
							<a href="?date={date}">{i18n.date(date, { day: 'numeric', month: 'long' })}</a>
						{/each}
					</dd>
				</div>
			{/if}
		</dl>
		<div class="buttons">
			<button type="button" onclick={copy}>{m.jam.copy}</button>
			<a
				class="button"
				href="{resolve('/c/[city]/map', { city: data.city.slug })}?when=month&jam={jam.id}"
			>
				{m.jam.onMap}
			</a>
		</div>
		<p class="problem" role="status">{copied}</p>
	</div>
</article>
