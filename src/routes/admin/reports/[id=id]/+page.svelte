<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { resolve } from '$app/paths';
	import { getI18n } from '#lib/i18n/index.ts';
	import { needsRule, REPORT_LENGTH, RULES, type Action } from '#lib/reports.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.admin);
	const r = $derived(i18n.m.report);
	const report = $derived(data.report);
	const noRule = $derived(
		form !== null && !form.late && needsRule(form.typed.action as Action) && !form.typed.rule
	);
	const title = $derived(report.jam?.title ?? report.person?.name ?? r.gone);
</script>

<svelte:head><title>{title} · Vagantes</title></svelte:head>

<a class="back" href={resolve('/admin/reports')}>{m.back}</a>
<article class="long">
	<div>
		<h1 class="title">{title}</h1>
		<p class="trade">{r.reasons[report.reason]}</p>
	</div>
	<p class="text">{report.text}</p>
	<dl>
		<div>
			<dt>{m.from}</dt>
			<dd>
				{report.reporter?.name ?? report.email ?? m.anonymous}, {i18n.ago(report.at, data.now)}
			</dd>
		</div>
		{#if report.person}
			<div>
				<dt>{m.about}</dt>
				<dd>
					<a href={resolve('/m/[id=id]', { id: report.person.id })}>{report.person.name}</a>
				</dd>
			</div>
		{/if}
		{#if report.jam && data.jam}
			<div>
				<dt>{m.jam}</dt>
				<dd>
					<a href={resolve('/j/[id=id]', { id: report.jam.id })}>{report.jam.title}</a>,
					{[data.jam.address, data.jam.area].filter(Boolean).join(', ')}
					{#if data.jam.description}<p class="text">{data.jam.description}</p>{/if}
				</dd>
			</div>
		{/if}
	</dl>
	{#if data.messages.length}
		<section class="fields">
			<h2 class="legend">{m.messages}</h2>
			{#each data.messages as message (message.id)}
				<blockquote class="paper">{message.text}</blockquote>
			{/each}
		</section>
	{/if}
	{#each report.decisions as decision, i (i)}
		<section class="paper">
			<h2 class="legend">{i ? r.second : r.decision}: {r.done[decision.action]}</h2>
			{#if decision.rule}<p><b>{i18n.rule(decision.rule)}</b></p>{/if}
			<p class="text">{decision.explanation}</p>
		</section>
		{#if i === 0 && report.appeal}
			<section class="paper">
				<h2 class="legend">{m.appealFrom[report.appeal.by]}</h2>
				<p class="text">{report.appeal.text}</p>
			</section>
		{/if}
	{/each}
	{#if data.mayDecide}
		<form method="POST" class="long" novalidate {@attach enhance()}>
			<fieldset>
				<legend id="decision-label">{r.decision}</legend>
				{#if report.appeal}<p>{m.replaces}</p>{/if}
				<div class="ticks" role="radiogroup" aria-required="true" aria-labelledby="decision-label">
					{#each data.actions as action (action)}
						<label>
							<input
								type="radio"
								name="action"
								value={action}
								checked={form?.typed.action === action}
							/>
							<span><b>{m.actions[action].name}</b> {m.actions[action].note}</span>
						</label>
					{/each}
				</div>
				<div class="field">
					<label for="rule">{m.rule}</label>
					<select
						id="rule"
						name="rule"
						value={form?.typed.rule ?? ''}
						aria-invalid={noRule ? 'true' : undefined}
						aria-describedby="rule-note"
					>
						<option value="">{m.noRule}</option>
						{#each RULES as rule (rule)}<option value={rule}>{i18n.rule(rule)}</option>{/each}
					</select>
					<p id="rule-note" class="soft">{m.ruleNote}</p>
				</div>
				<div class="field">
					<label for="explanation">{m.explanation}</label>
					<textarea
						id="explanation"
						name="explanation"
						rows="4"
						aria-required="true"
						maxlength={REPORT_LENGTH}
						value={form?.typed.explanation ?? ''}></textarea>
				</div>
				<p class="soft">{m.explanationNote}</p>
				<p class="problem" role="alert">{form ? (form.late ? m.late : m.incomplete) : ''}</p>
			</fieldset>
			<div class="buttons"><button class="primary">{m.decide}</button></div>
		</form>
	{:else if report.state === 'open' || report.state === 'appealed'}
		<p><b>{m.othersNote}</b></p>
	{/if}
</article>
