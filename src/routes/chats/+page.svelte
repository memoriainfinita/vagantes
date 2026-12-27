<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';
	const i18n = getI18n();
</script>

<svelte:head><title>{i18n.m.chats.title} · Vagantes</title></svelte:head>

<p class="choose">{i18n.m.chats.choose}</p>
