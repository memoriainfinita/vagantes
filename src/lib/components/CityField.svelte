<script lang="ts">
	import Field from './Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { City } from '#lib/server/cities.ts';

	interface Props {
		name: string;
		label: string;
		value?: string;
		problem: string;
		/** When several have that name, to choose one. */
		options: City[];
		required?: boolean;
	}
	let { name, label, value = $bindable(''), problem, options, required = false }: Props = $props();
	const i18n = getI18n();
</script>

<Field {name} {label} {required} maxlength={80} autocomplete="off" bind:value {problem} />
{#if options.length}
	<div class="field">
		<label for="{name}-id">{i18n.m.profile.which}</label>
		<select id="{name}-id" name="{name}Id">
			{#each options as city (city.id)}
				<option value={city.id}>
					{[city.name, city.region, i18n.country(city.country)].filter(Boolean).join(', ')}
				</option>
			{/each}
		</select>
	</div>
{/if}
