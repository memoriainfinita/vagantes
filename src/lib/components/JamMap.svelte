<script lang="ts">
	import { onMount } from 'svelte';
	import type { GeoJSONSource, Map as GlMap, Marker } from 'maplibre-gl';
	import { getI18n } from '#lib/i18n/index.ts';
	import { jamPath } from '#lib/links.ts';
	import { openMap, type Gl, type MapStyles } from '#lib/map.ts';
	import type { JamCard } from '#lib/server/jams.ts';

	interface Props {
		jams: JamCard[];
		center: { lat: number; lon: number };
		zoom: number;
		styles: MapStyles;
	}
	let { jams, center, zoom, styles }: Props = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	let box: HTMLDivElement;
	let status = $state<'loading' | 'ready' | 'failed'>('loading');
	let gl = $state.raw<Gl>();
	let map = $state.raw<GlMap>();
	/** Counts styles loaded: each one starts without our layer. */
	let styled = $state(0);

	onMount(() =>
		openMap(box, {
			center,
			zoom,
			styles,
			text: m.map,
			label: m.map.region,
			created(lib, created) {
				gl = lib;
				map = created;
			},
			styled() {
				status = 'ready';
				styled++;
			},
			failed: () => (status = 'failed')
		})
	);

	const ring = (c: NonNullable<JamCard['cell']>) => [
		[c.west, c.south],
		[c.east, c.south],
		[c.east, c.north],
		[c.west, c.north],
		[c.west, c.south]
	];

	// Jams whose address is not public are drawn as their cell.
	$effect(() => {
		if (!map || !styled) return;
		const data = {
			type: 'FeatureCollection' as const,
			features: jams.flatMap(({ cell }) =>
				cell
					? {
							type: 'Feature' as const,
							properties: {},
							geometry: { type: 'Polygon' as const, coordinates: [ring(cell)] }
						}
					: []
			)
		};
		const source = map.getSource<GeoJSONSource>('cells');
		if (source) {
			void source.setData(data);
			return;
		}
		map.addSource('cells', { type: 'geojson', data });
		// The computed colour: the map does not understand light-dark().
		map.addLayer({
			id: 'cells',
			type: 'fill',
			source: 'cells',
			paint: { 'fill-color': getComputedStyle(box).color, 'fill-opacity': 0.2 }
		});
	});

	$effect(() => {
		if (!map || !gl) return;
		const markers: Marker[] = [];
		for (const jam of jams) {
			const time = jam.starts.slice(11);
			const day = i18n.weekday(jam.starts.slice(0, 10));
			const link = document.createElement('a');
			link.href = jamPath(jam);
			link.className = jam.cell ? 'pin approximate' : 'pin';
			const label = document.createElement('span');
			label.textContent = time;
			link.append(label);
			markers.push(new gl.Marker({ element: link }).setLngLat([jam.lon, jam.lat]).addTo(map));
			const name = [jam.title, day, time];
			if (jam.cell) name.push(m.map.approximate);
			link.setAttribute('aria-label', name.join(', '));
		}
		return () => markers.forEach((marker) => marker.remove());
	});
</script>

<div class="map-frame">
	<div class="map" bind:this={box}></div>
	{#if status !== 'ready'}
		<p role="status">{status === 'failed' ? m.map.failed : m.map.loading}</p>
	{/if}
</div>
<noscript><p>{m.map.noScript}</p></noscript>
