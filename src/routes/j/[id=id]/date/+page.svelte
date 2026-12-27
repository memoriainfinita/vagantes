<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import Field from '#lib/components/Field.svelte';
	import { focusProblem } from '#lib/focus.ts';
	import { capital, getI18n } from '#lib/i18n/index.ts';
	import type { JamField } from '#lib/jam-form.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m);
	const values = $derived(form?.values ?? data.values);
	const problem = (field: JamField) => {
		const found = form?.problems[field];
		return found ? m.form.problems[found] : '';
	};
	const day = $derived(
		i18n.date(data.seriesDate, { weekday: 'long', day: 'numeric', month: 'long' })
	);
</script>

<svelte:head><title>{m.form.changeDate} · Vagantes</title></svelte:head>

<h1 class="title">{m.form.changeDate}</h1>
<form
	method="POST"
	class="stack"
	novalidate
	{@attach enhance(({ formElement }) => async ({ result, update }) => {
		await update({ reset: false });
		if (result.type === 'failure') await focusProblem(formElement);
	})}
>
	<p>{m.form.onlyDate(data.title, day)}</p>
	<Field
		name="day"
		type="date"
		label={m.form.day}
		min={data.today}
		value={values.day}
		problem={problem('day')}
	/>
	<Field
		name="time"
		type="time"
		label={m.form.time}
		value={values.time}
		problem={problem('time')}
	/>
	<Field
		name="end"
		type="time"
		label={m.form.endOptional}
		required={false}
		value={values.end}
		problem={problem('end')}
	/>
	<p class="soft">{capital(m.jam.cityTime(data.city.name))}</p>
	<div class="buttons">
		<button class="primary">{m.form.save}</button>
		<a class="button" href="{resolve('/j/[id=id]', { id: data.id })}?date={data.seriesDate}">
			{m.form.discard}
		</a>
	</div>
</form>
