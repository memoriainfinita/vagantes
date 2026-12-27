<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import Seats from '#lib/components/Seats.svelte';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import type { Person } from '#lib/server/jams.ts';
	import type { Revision } from '#lib/server/venues.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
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
		jam.ended
			? m.jam.ended
			: jam.cancelled
				? m.jam.cancelled
				: jam.past
					? m.jam.past
					: jam.hidden
						? m.jam.hidden
						: ''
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
		if (jam.confirmedAt === null) {
			if (!jam.people) list.push([f.going, m.jam.people(jam.taken)]);
			else {
				if (jam.people.organizer) list.push([f.organizer, jam.people.organizer.name]);
				// Whoever organises has the list below, with what can be done.
				if (jam.people.going.length && jam.role !== 'organizer')
					list.push([f.going, i18n.list(jam.people.going.map((p) => p.name))]);
			}
		} else {
			const ago = capital(i18n.ago(jam.confirmedAt, data.now));
			list.push([f.confirmed, jam.doubted ? `${ago}. ${m.jam.doubts}` : ago]);
		}
		if (!notice) list.push([f.status, m.jam.status[jam.status]]);
		return list;
	});

	/** The action of a form, on the date that is open. */
	const act = (name: string) => `?/${name}${jam.recurrence ? `&date=${jam.seriesDate}` : ''}`;
	const signIn = $derived(
		`${resolve('/login')}?back=${encodeURIComponent(page.url.pathname + page.url.search)}`
	);
	const here = $derived(resolve('/j/[id=id]', { id: jam.id }));
	const takes = $derived(jam.kind === 'user' && !notice);
	const mayEdit = $derived(
		data.signedIn && !data.closed && (jam.kind === 'venue' || jam.role === 'organizer')
	);
	const seriesDay = (date: string) => i18n.date(date, { day: 'numeric', month: 'long' });
	const what = (r: Revision) => {
		if (r.kind === 'edited') return capital(i18n.list(r.fields.map((f) => m.history.fields[f])));
		if (r.kind === 'date') return m.history.date(r.date ? seriesDay(r.date) : '');
		return m.history[r.kind];
	};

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
		{#if jam.role === 'organizer'}
			{#if jam.requests.length}
				{@render people(m.jam.requests, jam.requests, true)}
			{/if}
			{#if jam.people?.going.length}
				{@render people(m.jam.fields.going, jam.people.going, false)}
			{/if}
		{/if}

		<p class="said" role="status">{form?.said ? m.jam.said[form.said] : ''}</p>
		<div class="buttons">
			{#if takes && !jam.role}
				{#if jam.status === 'full'}
					<p>{m.jam.noSeats}</p>
				{:else if data.signedIn}
					<form method="POST" action={act('join')} {@attach enhance()}>
						<button class="primary">{jam.approval && !jam.trusted ? m.jam.ask : m.jam.join}</button>
					</form>
				{:else}
					<a class="button primary" href={signIn}>{jam.approval ? m.jam.ask : m.jam.join}</a>
				{/if}
			{:else if takes && jam.role === 'declined'}
				<p>{m.jam.notApproved}</p>
			{:else if takes && jam.role !== 'organizer'}
				<form method="POST" action={act('leave')} {@attach enhance()}>
					<button>{jam.role === 'requested' ? m.jam.withdraw : m.jam.leave}</button>
				</form>
			{/if}
			{#if data.signedIn && jam.kind === 'venue' && !data.closed}
				<form method="POST" action={act('confirm')} {@attach enhance()}>
					<button class="primary">{m.jam.confirm}</button>
				</form>
				<form method="POST" action={act('doubt')} {@attach enhance()}>
					<button>{m.jam.doubt}</button>
				</form>
			{/if}
			{#if mayEdit}
				<a class={['button', { primary: jam.role === 'organizer' }]} href="{here}/edit">
					{jam.kind === 'venue' ? m.form.correct : m.jam.edit}
				</a>
			{/if}
		</div>
		<div class="buttons">
			{#if data.signedIn && jam.role !== 'organizer'}
				<form method="POST" action={act('save')} {@attach enhance()}>
					<button aria-pressed={jam.saved}>{jam.saved ? m.jam.saved : m.jam.save}</button>
				</form>
			{:else if !data.signedIn}
				<a class="button" href={signIn}>{m.jam.save}</a>
			{/if}
			<button type="button" onclick={copy}>{m.jam.copy}</button>
			<a
				class="button"
				href="{resolve('/c/[city]/map', { city: data.city.slug })}?when=month&jam={jam.id}"
			>
				{m.jam.onMap}
			</a>
		</div>
		<p class="said" role="status">{copied}</p>

		{#if mayEdit && !jam.past}
			{#if jam.recurrence}
				<details>
					<summary>{m.jam.thisDate(seriesDay(jam.seriesDate))}</summary>
					<div class="buttons">
						<a class="button" href="{here}/date?date={jam.seriesDate}">{m.form.changeDate}</a>
						{@render cancelling()}
					</div>
				</details>
			{:else if jam.cancelled}
				<div class="buttons">{@render cancelling()}</div>
			{/if}
			{#if jam.role === 'organizer' && !(jam.cancelled && !jam.recurrence)}
				<details>
					<summary>{m.jam.cancelJam}</summary>
					<p>{jam.recurrence ? m.jam.cancelSeriesNote : m.jam.cancelNote}</p>
					<form
						method="POST"
						action={act(jam.recurrence ? 'cancelAll' : 'cancel')}
						{@attach enhance()}
					>
						<button class="primary">{m.jam.cancelYes}</button>
					</form>
				</details>
			{/if}
		{/if}
		{#if data.similar.length}
			<details>
				<summary>{m.jam.similar(data.similar.length)}</summary>
				<p>{m.jam.mergeNote}</p>
				<ul class="rows">
					{#each data.similar as other (other.id)}
						<li class="session">
							<a href={resolve('/j/[id=id]', { id: other.id })}>
								<b>{other.title}</b> <span class="soft">{other.address}</span>
							</a>
							<form method="POST" action={act('merge')} {@attach enhance()}>
								<input type="hidden" name="jam" value={other.id} />
								<button aria-label={m.jam.mergeWith(other.title)}>{m.jam.merge}</button>
							</form>
						</li>
					{/each}
				</ul>
			</details>
		{/if}
		{#if data.history.length}
			<details>
				<summary>{m.history.title}</summary>
				<ul class="rows">
					{#each data.history as change (change.id)}
						<li class="session">
							<div>
								{what(change)}
								<span class="soft">
									{change.who ?? m.history.nobody}, {i18n.ago(change.at, data.now)}
								</span>
							</div>
							{#if change.canUndo}
								<form method="POST" action={act('undo')} {@attach enhance()}>
									<input type="hidden" name="revision" value={change.id} />
									<button aria-label={m.history.undoOf(what(change))}>{m.history.undo}</button>
								</form>
							{/if}
						</li>
					{/each}
				</ul>
				<p class="soft">{m.history.note}</p>
			</details>
		{/if}
	</div>
</article>

{#snippet people(title: string, list: Person[], asking: boolean)}
	<section class="people">
		<h2>{title}</h2>
		<ul class="rows">
			{#each list as person (person.id)}
				<li class="session">
					<b>{person.name}</b>
					<div class="buttons">
						{#if asking}
							<form method="POST" action={act('approve')} {@attach enhance()}>
								<input type="hidden" name="user" value={person.id} />
								<button aria-label={m.jam.approveOf(person.name)} disabled={jam.status === 'full'}>
									{m.jam.approve}
								</button>
							</form>
						{/if}
						<form method="POST" action={act('decline')} {@attach enhance()}>
							<input type="hidden" name="user" value={person.id} />
							<button
								aria-label={asking ? m.jam.declineOf(person.name) : m.jam.removeOf(person.name)}
							>
								{asking ? m.jam.decline : m.jam.remove}
							</button>
						</form>
					</div>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

{#snippet cancelling()}
	<form method="POST" action={act(jam.cancelled ? 'restore' : 'cancel')} {@attach enhance()}>
		<button>{jam.cancelled ? m.jam.restoreDate : m.jam.cancelDate}</button>
	</form>
{/snippet}
