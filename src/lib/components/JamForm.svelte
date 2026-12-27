<script lang="ts">
	import type { Snippet } from 'svelte';
	import { enhance } from '$app/forms';
	import Choices from './Choices.svelte';
	import Field from './Field.svelte';
	import JamCard from './JamCard.svelte';
	import PointPicker from './PointPicker.svelte';
	import { focusProblem } from '#lib/focus.ts';
	import { cellOf, kmBetween } from '#lib/grid.ts';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import {
		ADDRESS_LENGTH,
		AREA_LENGTH,
		DESCRIPTION_LENGTH,
		MAX_SEATS,
		TITLE_LENGTH,
		parsePoint,
		type JamField,
		type JamProblems,
		type JamValues
	} from '#lib/jam-form.ts';
	import {
		COSTS,
		EQUIPMENT,
		GENRES,
		INSTRUMENTS,
		LEVELS,
		RECURRENCES,
		SPOKEN,
		type Genre,
		type Instrument,
		type Recurrence
	} from '#lib/keys.ts';
	import type { City } from '#lib/server/cities.ts';
	import type { JamCard as Card } from '#lib/server/jams.ts';
	import type { MapStyles } from '#lib/map.ts';

	interface Props {
		kind: 'user' | 'venue';
		city: City;
		initial: JamValues;
		today: string;
		/** Local time in the city, for one that starts now. */
		clock: string;
		styles: MapStyles;
		editing?: boolean;
		problems?: JamProblems;
		/** Something that is not about one field. */
		general?: string;
		submit: string;
		cancel: string;
		/** People that already go, whoever organises included. */
		taken?: number;
		/** Similar venue jams were shown: sending it again publishes it. */
		warned?: boolean;
		/** Shown next to the button. */
		extra?: Snippet;
	}
	let {
		kind,
		city,
		initial,
		today,
		clock,
		styles,
		editing = false,
		problems = {},
		general = '',
		submit,
		cancel,
		taken = 1,
		warned = false,
		extra
	}: Props = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	// What is being written belongs to this form from here on.
	// svelte-ignore state_referenced_locally
	let v = $state(structuredClone($state.snapshot(initial)));

	const improvised = $derived(kind === 'user' && !editing && v.when === 'now');
	const problem = (field: JamField) => {
		const found = problems[field];
		return found ? m.form.problems[found] : '';
	};
	const spoken = $derived(i18n.byName(SPOKEN, i18n.spoken));

	const preview = $derived.by((): Card => {
		const day = improvised || !v.day ? today : v.day;
		const time = improvised ? clock : v.time || '00:00';
		const point = parsePoint(v.point) ?? city;
		const approval = kind === 'user' && v.approval;
		const capacity =
			kind === 'venue' || v.unlimited
				? null
				: Math.min(MAX_SEATS, Math.max(2, Math.trunc(Number(v.capacity)) || 2));
		const free = capacity === null ? 2 : capacity - taken;
		return {
			id: 0,
			occurrenceId: 0,
			kind,
			title: v.title.trim() || m.form.untitled,
			area: v.area.trim() || m.form.someArea,
			seriesDate: day,
			starts: `${day}T${time}`,
			ends: null,
			now: improvised,
			recurrence: improvised ? null : ((v.recurrence || null) as Recurrence | null),
			genres: (v.genres.length ? v.genres : ['other']) as Genre[],
			needs: v.needs as Instrument[],
			capacity,
			taken,
			status: free <= 0 ? 'full' : free === 1 ? 'nearlyFull' : 'open',
			km: Math.round(kmBetween(city, approval ? cellOf(point.lat, point.lon) : point)),
			lat: 0,
			lon: 0,
			cell: null
		};
	});
</script>

<div class="beside">
	<form
		method="POST"
		class="long"
		novalidate
		{@attach enhance(({ formElement }) => async ({ result, update }) => {
			await update({ reset: false });
			if (result.type === 'failure') await focusProblem(formElement);
		})}
	>
		<input type="hidden" name="order" value={v.genres.join(',')} />
		{#if warned}<input type="hidden" name="anyway" value="1" />{/if}
		<fieldset>
			<legend>{m.form.what}</legend>
			<Field
				name="title"
				label={m.form.title}
				maxlength={TITLE_LENGTH}
				autocomplete="off"
				bind:value={v.title}
				problem={problem('title')}
			/>
			<div class="field">
				<label for="description">{m.form.description}</label>
				<textarea
					id="description"
					name="description"
					rows="4"
					maxlength={DESCRIPTION_LENGTH}
					bind:value={v.description}></textarea>
			</div>
			<Choices
				name="genres"
				label={m.form.genres}
				options={i18n.byName(GENRES, m.genres)}
				bind:chosen={v.genres}
				problem={problem('genres')}
			/>
			<Choices
				name="needs"
				label={m.form.needs}
				options={i18n.byName(INSTRUMENTS, m.instruments)}
				bind:chosen={v.needs}
			/>
			<div class="pair">
				<div class="field">
					<label for="level">{m.jam.fields.level}</label>
					<select id="level" name="level" bind:value={v.level}>
						<option value="all">{m.levels.all}</option>
						{#each LEVELS as key (key)}<option value={key}>{m.levels[key]}</option>{/each}
					</select>
				</div>
				<div class="field">
					<label for="cost">{m.jam.fields.cost}</label>
					<select id="cost" name="cost" bind:value={v.cost}>
						{#each COSTS as key (key)}<option value={key}>{m.costs[key]}</option>{/each}
					</select>
				</div>
			</div>
			<Choices
				name="equipment"
				label={m.form.equipment}
				options={i18n.byName(EQUIPMENT, m.equipment)}
				bind:chosen={v.equipment}
			/>
			<Choices
				name="languages"
				label={m.jam.fields.languages}
				options={spoken}
				bind:chosen={v.languages}
			/>
		</fieldset>

		<fieldset>
			<legend>{m.form.when}</legend>
			{#if kind === 'user' && !editing}
				<div class="choices" role="radiogroup" aria-label={m.form.when}>
					{#each ['date', 'now'] as const as key (key)}
						<label>
							<input type="radio" name="when" value={key} bind:group={v.when} />
							<span>{m.form.whens[key]}</span>
						</label>
					{/each}
				</div>
			{/if}
			<div class="pair">
				{#if !improvised}
					<Field
						name="day"
						type="date"
						label={v.recurrence ? m.form.firstDay : m.form.day}
						min={editing ? undefined : today}
						bind:value={v.day}
						problem={problem('day')}
					/>
					<Field
						name="time"
						type="time"
						label={m.form.time}
						bind:value={v.time}
						problem={problem('time')}
					/>
				{/if}
				<Field
					name="end"
					type="time"
					label={improvised ? m.form.end : m.form.endOptional}
					required={improvised}
					bind:value={v.end}
					problem={problem('end')}
				/>
			</div>
			{#if improvised}
				<p class="soft">{m.form.improvised}</p>
			{:else}
				<div class="field">
					<label for="recurrence">{m.form.recurrence}</label>
					<select id="recurrence" name="recurrence" bind:value={v.recurrence}>
						<option value="">{m.form.once}</option>
						{#each RECURRENCES as key (key)}
							<option value={key}>{m.form.recurrences[key]}</option>
						{/each}
					</select>
				</div>
				{#if editing && v.recurrence}<p class="soft">{m.form.allDates}</p>{/if}
			{/if}
			<p class="soft">{capital(m.jam.cityTime(city.name))}</p>
		</fieldset>

		<fieldset>
			<legend>{m.form.where}</legend>
			<Field
				name="area"
				label={m.form.area}
				maxlength={AREA_LENGTH}
				autocomplete="off"
				bind:value={v.area}
				problem={problem('area')}
			/>
			<Field
				name="address"
				label={kind === 'venue' ? m.form.venueAddress : m.form.address}
				maxlength={ADDRESS_LENGTH}
				autocomplete="off"
				bind:value={v.address}
				problem={problem('address')}
			/>
			<PointPicker bind:value={v.point} center={city} {styles} problem={problem('point')} />
		</fieldset>

		{#if kind === 'user'}
			<fieldset>
				<legend>{m.form.seats}</legend>
				{#if !v.unlimited}
					<Field
						name="capacity"
						type="number"
						label={m.form.capacity}
						min={2}
						max={MAX_SEATS}
						bind:value={v.capacity}
						problem={problem('capacity')}
					/>
				{/if}
				<label class="check">
					<input type="checkbox" name="unlimited" bind:checked={v.unlimited} />
					{m.jam.noLimit}
				</label>
				<label class="check">
					<input type="checkbox" name="approval" bind:checked={v.approval} />
					{m.form.approval}
				</label>
				<p class="soft">
					{v.approval
						? m.form.addressHidden
						: v.visibility === 'list'
							? m.form.addressToGuests
							: m.form.addressShown}
				</p>
				<div class="field">
					<span id="visibility-label" class="label">{m.form.visibility}</span>
					<div class="choices" role="radiogroup" aria-labelledby="visibility-label">
						{#each ['public', 'list'] as const as key (key)}
							<label>
								<input type="radio" name="visibility" value={key} bind:group={v.visibility} />
								<span>{m.form.visibilities[key]}</span>
							</label>
						{/each}
					</div>
				</div>
				{#if v.visibility === 'list'}<p class="soft">{m.form.guestsLater}</p>{/if}
			</fieldset>
		{/if}

		<p class="problem" role="alert">{general}</p>
		{@render extra?.()}
		<div class="buttons">
			<button class="primary">{submit}</button>
			<a class="button" href={cancel}>{m.form.discard}</a>
		</div>
	</form>
	<aside class="preview posters" aria-label={m.form.preview} inert>
		<JamCard jam={preview} {today} />
	</aside>
</div>
