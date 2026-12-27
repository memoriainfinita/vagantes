<script lang="ts">
	import type { Snippet } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { cellOf, kmBetween } from '#lib/grid.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { City } from '#lib/server/cities.ts';

	let {
		city,
		measured,
		onMap = false,
		children
	}: { city: City; measured: boolean; onMap?: boolean; children?: Snippet } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	let problem = $state('');

	function measure() {
		problem = '';
		if (measured) {
			document.cookie = 'near=; path=/; max-age=0; samesite=strict';
			void refreshAll();
			return;
		}
		if (!('geolocation' in navigator)) {
			problem = m.near.failed;
			return;
		}
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				// Only the cell leaves the browser, in a cookie that ends with the session.
				const cell = cellOf(coords.latitude, coords.longitude);
				if (kmBetween(cell, city) > 50) {
					problem = m.near.far;
					return;
				}
				document.cookie = `near=${cell.lat},${cell.lon}; path=/; samesite=strict`;
				void refreshAll();
			},
			() => (problem = m.near.failed),
			{ enableHighAccuracy: false, maximumAge: 600_000, timeout: 15_000 }
		);
	}
</script>

<div class="city">
	<h1>{city.name}</h1>
	<div class="buttons">
		<a
			class="button narrow"
			href={resolve(onMap ? '/c/[city]' : '/c/[city]/map', { city: city.slug })}
		>
			{onMap ? m.nav.listing : m.nav.map}
		</a>
		<button type="button" onclick={measure}>{measured ? m.near.stop : m.near.use}</button>
		{@render children?.()}
		<a class="button" href={resolve('/cities')}>{m.cities.change}</a>
		<a class="button primary" href={resolve('/c/[city]/new', { city: city.slug })}>
			{m.form.create}
		</a>
	</div>
</div>
<p class="problem" role="status">{problem}</p>
