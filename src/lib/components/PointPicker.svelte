<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import type { Map as GlMap } from 'maplibre-gl';
	import Field from './Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import { parsePoint, writePoint } from '#lib/jam-form.ts';
	import { openMap, type MapStyles } from '#lib/map.ts';

	interface Props {
		value: string;
		center: { lat: number; lon: number };
		styles: MapStyles;
		problem: string;
	}
	let { value = $bindable(), center, styles, problem }: Props = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	let status = $state<'closed' | 'loading' | 'ready' | 'failed'>('closed');
	let box = $state<HTMLDivElement>();
	let map: GlMap | undefined;
	let close: (() => void) | undefined;
	onDestroy(() => close?.());

	async function open() {
		status = 'loading';
		await tick();
		if (!box) return;
		const start = parsePoint(value);
		close = openMap(box, {
			center: start ?? center,
			zoom: start ? 15 : 13,
			styles,
			text: m.map,
			label: m.form.pointMap,
			created(_, created) {
				map = created;
				created.getCanvas().focus();
				created.on('moveend', () => {
					const { lat, lng } = created.getCenter();
					value = writePoint({ lat, lon: lng });
				});
			},
			styled: () => (status = 'ready'),
			failed: () => (status = 'failed')
		});
	}
	/** What is typed moves the map, and the map writes it with its usual form. */
	function typed() {
		const point = parsePoint(value);
		if (point) map?.jumpTo({ center: [point.lon, point.lat], zoom: 15 });
	}
</script>

{#if status === 'closed'}
	<button type="button" class="needs-js" onclick={open}>{m.form.openMap}</button>
{:else}
	<p class="soft">{status === 'failed' ? m.form.mapFailed : m.form.mapHow}</p>
	<div class={['target', { failed: status === 'failed' }]}>
		<div class="map" bind:this={box}></div>
		{#if status === 'loading'}<p role="status">{m.map.loading}</p>{/if}
	</div>
{/if}
<Field
	name="point"
	label={m.form.point}
	bind:value
	onchange={typed}
	placeholder={writePoint(center)}
	autocomplete="off"
	{problem}
/>
