<script lang="ts">
	import { onMount } from 'svelte';
	import { install, isApplePhone } from '#lib/browser.svelte.ts';
	import { getI18n } from '#lib/i18n/index.ts';

	const i18n = getI18n();
	const m = $derived(i18n.m.install);
	let byHand = $state(false);
	onMount(() => {
		byHand = isApplePhone() && !matchMedia('(display-mode: standalone)').matches;
	});
	async function ask() {
		const { offer } = install;
		// Each offer can be used once.
		install.offer = null;
		await offer?.prompt();
	}
</script>

{#if install.offer || byHand}
	<section>
		<h2>{m.title}</h2>
		<p>{byHand ? m.byHand : m.note}</p>
		{#if install.offer}<button type="button" onclick={ask}>{m.do}</button>{/if}
	</section>
{/if}
