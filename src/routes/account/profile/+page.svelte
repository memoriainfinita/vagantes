<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Choices from '#lib/components/Choices.svelte';
	import CityField from '#lib/components/CityField.svelte';
	import Field from '#lib/components/Field.svelte';
	import MusicianCard from '#lib/components/MusicianCard.svelte';
	import TripBand from '#lib/components/TripBand.svelte';
	import { focusProblem } from '#lib/focus.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import { GENRES, INSTRUMENTS, LEVELS, SPOKEN, type Genre, type Instrument } from '#lib/keys.ts';
	import { BIO_LENGTH, MAX_TRIPS, NOTE_LENGTH } from '#lib/profile-form.ts';
	import type { MusicianCard as Card } from '#lib/server/musicians.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	// What is being written belongs to this form from here on.
	// svelte-ignore state_referenced_locally
	let v = $state(structuredClone($state.snapshot(form?.values ?? data.initial)));

	const problem = (field: 'name' | 'city' | 'links') => {
		const found = form?.problems?.[field];
		return found ? m.profile.problems[found] : '';
	};
	const tripProblem = (field: 'tripCity' | 'first' | 'last') => {
		const found = form?.tripProblems?.[field];
		return found ? m.profile.problems[found] : '';
	};
	const preview = $derived<Card>({
		id: data.id,
		name: v.name.trim() || m.profile.name,
		instruments: v.instruments as Instrument[],
		genres: v.genres as Genre[],
		level: LEVELS.find((l) => l === v.level) ?? null,
		bio: v.bio.trim(),
		city: v.city.trim() || null,
		km: null,
		trip: data.trips.at(0) ?? null
	});
</script>

<svelte:head><title>{m.profile.title} · Vagantes</title></svelte:head>

<h1 class="title">{m.profile.title}</h1>
<div class="beside">
	<div class="long">
		<form
			method="POST"
			action="?/save"
			class="long"
			novalidate
			{@attach enhance(({ formElement }) => async ({ result, update }) => {
				await update({ reset: false });
				if (result.type === 'failure') await focusProblem(formElement);
			})}
		>
			<fieldset>
				<legend>{m.profile.shown}</legend>
				<p class="soft">{m.profile.who}</p>
				<Field
					name="name"
					label={m.profile.name}
					maxlength={40}
					autocomplete="nickname"
					bind:value={v.name}
					problem={problem('name')}
				/>
				<Choices
					name="instruments"
					label={m.profile.instruments}
					options={i18n.byName(INSTRUMENTS, m.instruments)}
					bind:chosen={v.instruments}
				/>
				<Choices
					name="genres"
					label={m.jam.fields.genres}
					options={i18n.byName(GENRES, m.genres)}
					bind:chosen={v.genres}
				/>
				<Choices
					name="languages"
					label={m.jam.fields.languages}
					options={i18n.byName(SPOKEN, i18n.spoken)}
					bind:chosen={v.languages}
				/>
				<div class="field">
					<label for="level">{m.jam.fields.level}</label>
					<select id="level" name="level" bind:value={v.level}>
						<option value="">{m.profile.noLevel}</option>
						{#each LEVELS as key (key)}<option value={key}>{m.levels[key]}</option>{/each}
					</select>
				</div>
				<CityField
					name="city"
					label={m.profile.city}
					bind:value={v.city}
					options={form?.cities ?? []}
					problem={problem('city')}
				/>
				<div class="field">
					<label for="bio">{m.profile.bio}</label>
					<textarea id="bio" name="bio" rows="3" maxlength={BIO_LENGTH} bind:value={v.bio}
					></textarea>
				</div>
				<div class="field">
					<label for="links">{m.profile.linksLabel}</label>
					<textarea
						id="links"
						name="links"
						rows="2"
						bind:value={v.links}
						aria-invalid={problem('links') ? 'true' : undefined}
						aria-describedby="links-problem"></textarea>
					<p id="links-problem" class="problem" role="alert">{problem('links')}</p>
				</div>
			</fieldset>
			<p class="said" role="status">{data.saved && !form ? m.profile.saved : ''}</p>
			<div class="buttons">
				<button class="primary">{m.form.save}</button>
				<a class="button" href={resolve('/m/[id=id]', { id: data.id })}>{m.profile.see}</a>
			</div>
		</form>

		<section class="long">
			<h2 class="legend">{m.profile.trips}</h2>
			<p class="soft">{m.profile.tripsNote}</p>
			{#if data.trips.length}
				<ul class="rows">
					{#each data.trips as trip (trip.id)}
						<li class="session">
							<TripBand {trip} />
							<form method="POST" action="?/untrip" {@attach enhance()}>
								<input type="hidden" name="id" value={trip.id} />
								<button aria-label={m.jam.removeOf(trip.city)}>{m.jam.remove}</button>
							</form>
						</li>
					{/each}
				</ul>
			{/if}
			{#if data.trips.length < MAX_TRIPS}
				<form
					method="POST"
					action="?/trip"
					class="fields"
					novalidate
					{@attach enhance(({ formElement }) => async ({ result, update }) => {
						await update({ reset: result.type === 'success' });
						if (result.type === 'failure') await focusProblem(formElement);
					})}
				>
					<CityField
						name="tripCity"
						label={m.profile.city}
						required
						value={form?.trip?.tripCity ?? ''}
						options={form?.tripCities ?? []}
						problem={tripProblem('tripCity')}
					/>
					<div class="pair">
						<Field
							name="first"
							type="date"
							label={m.profile.first}
							value={form?.trip?.first ?? ''}
							problem={tripProblem('first')}
						/>
						<Field
							name="last"
							type="date"
							label={m.profile.last}
							value={form?.trip?.last ?? ''}
							problem={tripProblem('last')}
						/>
					</div>
					<Field
						name="note"
						label={m.profile.note}
						required={false}
						maxlength={NOTE_LENGTH}
						autocomplete="off"
						value={form?.trip?.note ?? ''}
					/>
					<button>{m.profile.addTrip}</button>
				</form>
			{/if}
		</section>
	</div>
	<aside class="preview" aria-label={m.profile.preview} inert>
		<MusicianCard person={preview} linked={false} />
	</aside>
</div>
