<script lang="ts">
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import { jamPath } from '#lib/links.ts';
	import type { JamCard } from '#lib/server/jams.ts';
	import Seats from './Seats.svelte';

	interface Props {
		jam: Omit<JamCard, 'km'> & { km?: number };
		today: string;
		/** Shown instead of the distance, where jams of several cities are together. */
		city?: string;
		/** People waiting for an answer. */
		waiting?: number;
	}
	let { jam, today, city, waiting = 0 }: Props = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const day = $derived(jam.starts.slice(0, 10));
	const shortDay = $derived(day === today ? m.jam.today : capital(i18n.weekday(day)));
	const note = $derived(
		waiting
			? m.mine.waiting(waiting)
			: jam.needs.length
				? m.jam.needs(
						i18n.list(jam.needs.map((k) => m.instruments[k].toLocaleLowerCase(i18n.lang)))
					)
				: jam.recurrence
					? i18n.recurrence(jam.recurrence, jam.seriesDate)
					: ''
	);
</script>

<article class="jam g-{jam.genres[0]} {jam.status}">
	<p class="time">
		<time datetime={jam.starts}>
			<span class="day">{shortDay},</span>
			{jam.starts.slice(11)}
		</time>{#if jam.now}<span class="now">{m.jam.now}</span>{/if}
	</p>
	<h3><a href={jamPath(jam)}>{jam.title}</a></h3>
	<p class="genres">{jam.genres.map((k) => m.genres[k]).join(', ')}</p>
	{#if note}<p class="note">{note}</p>{/if}
	<p class="place">{city ? `${jam.area}, ${city}` : m.jam.place(jam.area, jam.km ?? 0)}</p>
	<p class="status">{m.jam.status[jam.status]}</p>
	<Seats capacity={jam.capacity} taken={jam.taken} />
</article>
