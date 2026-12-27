<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';
	import type { Trip } from '#lib/server/musicians.ts';

	let { trip }: { trip: Pick<Trip, 'city' | 'first' | 'last' | 'note'> } = $props();
	const i18n = getI18n();
</script>

<p class="trip">
	<b>{i18n.m.musicians.trip(trip.city, i18n.range(trip.first, trip.last))}</b>
	{trip.note}
</p>
