<script lang="ts">
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.privacy);
	const AUTHORITIES = 'https://www.edpb.europa.eu/about-edpb/about-edpb/members_en';
</script>

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.title}</h1>
<div class="sections">
	<section>
		<h2>{m.who}</h2>
		{#if data.operator}
			<p>{m.whoText(data.operator.name)}</p>
			<p>
				{m.contact} <a href="mailto:{data.operator.email}">{data.operator.email}</a>.
				{#if data.langs.length}
					{m.contactLangs(i18n.list(data.langs.map((code) => i18n.language(code))))}
				{/if}
			</p>
		{:else}
			<p>{m.nobody}</p>
		{/if}
		<p>{m.independent}</p>
	</section>
	<section>
		<h2>{m.kept}</h2>
		<ul class="points">
			{#each m.keptList as [name, text] (name)}<li><b>{name}.</b> {text}</li>{/each}
		</ul>
		{#if data.copies}<p>{m.copies}</p>{/if}
	</section>
	<section>
		<h2>{m.seen}</h2>
		<ul class="points">
			{#each m.seenList as line (line)}<li>{line}</li>{/each}
		</ul>
	</section>
	<section>
		<h2>{m.others}</h2>
		<ul class="points">
			{#if data.host}<li>{m.hostText(data.host)}</li>{/if}
			<li>{data.mail ? m.mailText(data.mail) : m.mailOther}</li>
			<li>{m.mapText(i18n.list(data.maps))}</li>
			<li>{m.pushText}</li>
		</ul>
		<p>{m.noSale}</p>
	</section>
	<section>
		<h2>{m.why}</h2>
		<ul class="points">
			{#each m.whyList as line (line)}<li>{line}</li>{/each}
		</ul>
	</section>
	<section>
		<h2>{m.cookies}</h2>
		<p>{m.cookiesText}</p>
	</section>
	<section>
		<h2>{m.rights}</h2>
		<ul class="points">
			{#each m.rightsList as line (line)}<li>{line}</li>{/each}
			<li><a href={AUTHORITIES} rel="noreferrer">{m.complain}</a></li>
		</ul>
	</section>
</div>
