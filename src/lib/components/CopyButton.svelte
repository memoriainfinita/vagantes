<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';

	let { text }: { text: string } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.jam);
	let said = $state('');
	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			said = m.copied;
		} catch {
			said = m.copyFailed;
		}
	}
</script>

<button type="button" onclick={copy}>{m.copy}</button>
<span class="said" role="status">{said}</span>
