<script lang="ts">
	/** `of` is the answer it belongs to, so that the same text is said again with a new one. */
	let { text, of }: { text: string; of: unknown } = $props();
</script>

<p class="said" role="status">
	{#key of}<span>{text}</span>{/key}
</p>
