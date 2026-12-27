import 'maplibre-gl/dist/maplibre-gl.css';
import type { Map as GlMap } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Messages } from '#lib/i18n/es.ts';

export type Gl = typeof import('maplibre-gl');
export interface MapStyles {
	light: string;
	dark: string;
}
interface Options {
	center: { lat: number; lon: number };
	zoom: number;
	styles: MapStyles;
	text: Messages['map'];
	label: string;
	created: (gl: Gl, map: GlMap) => void;
	/** Each time a style is loaded, without our layers. */
	styled?: () => void;
	failed: () => void;
}

/** Opens a map in the appearance of the page and follows its changes. Returns how to close it. */
export function openMap(box: HTMLElement, options: Options): () => void {
	const { center, zoom, styles, text, label, created, styled, failed } = options;
	let map: GlMap | undefined;
	let gone = false;
	let ready = false;
	const dark = matchMedia('(prefers-color-scheme: dark)');
	const style = () => {
		const { theme } = document.documentElement.dataset;
		return theme === 'dark' || (theme !== 'light' && dark.matches) ? styles.dark : styles.light;
	};
	const restyle = () => map?.setStyle(style());
	const start = async () => {
		const gl = await import('maplibre-gl');
		if (gone) return;
		gl.setWorkerUrl(workerUrl);
		map = new gl.Map({
			container: box,
			style: style(),
			center: [center.lon, center.lat],
			zoom,
			attributionControl: { compact: false },
			locale: {
				'Map.Title': label,
				'NavigationControl.ZoomIn': text.zoomIn,
				'NavigationControl.ZoomOut': text.zoomOut
			}
		});
		map.addControl(new gl.NavigationControl({ showCompass: false }), 'top-right');
		map.on('style.load', () => {
			ready = true;
			styled?.();
		});
		map.on('error', () => {
			if (!ready) failed();
		});
		dark.addEventListener('change', restyle);
		created(gl, map);
	};
	start().catch((error: unknown) => {
		console.error(error);
		failed();
	});
	return () => {
		gone = true;
		dark.removeEventListener('change', restyle);
		map?.remove();
	};
}
