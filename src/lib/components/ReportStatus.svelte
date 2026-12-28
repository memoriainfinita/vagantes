<script lang="ts">
	import { page } from '$app/state';
	import { enhance } from '#lib/forms.ts';
	import { getI18n } from '#lib/i18n/index.ts';
	import { REPORT_LENGTH } from '#lib/reports.ts';
	import type { Report } from '#lib/server/reports.ts';

	/** What the server lets each side know. */
	type Shown = Pick<Report, 'id' | 'reason' | 'at' | 'state' | 'appeal' | 'jam'> & {
		about: string | null;
		text: string | null;
		decisions: Pick<Report['decisions'][number], 'action' | 'rule' | 'explanation' | 'at'>[];
	};
	let { report, by, now }: { report: Shown; by: 'reporter' | 'reported'; now: number } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.report);
	const refused = $derived((page.form as { refused?: number } | null)?.refused === report.id);
	const name = $derived(report.about ?? m.gone);
</script>

<article class="paper">
	<h3>{name}</h3>
	<p class="soft">{m.reasons[report.reason]}, {i18n.ago(report.at, now)}</p>
	{#if report.text}<p class="text">{report.text}</p>{/if}
	{#each report.decisions as decision, i (i)}
		<h4>{i ? m.second : m.decision}: {m.done[decision.action]}</h4>
		{#if decision.rule}<p><b>{i18n.rule(decision.rule)}</b></p>{/if}
		<p class="text">{decision.explanation}</p>
	{/each}
	{#if report.state === 'open'}<p><b>{m.states.open}</b></p>{/if}
	{#if report.state === 'closed'}<p><b>{m.states.closed}</b></p>{/if}
	{#if report.state === 'appealed'}
		<p><b>{report.appeal?.by === by ? m.states.appealedByYou : m.states.appealed}</b></p>
	{/if}
	{#if report.state === 'decided'}
		<details open={refused}>
			<summary>{m.appeal}</summary>
			<form method="POST" action="?/appeal" class="fields" novalidate {@attach enhance()}>
				<input type="hidden" name="id" value={report.id} />
				<div class="field">
					<label for="appeal-{report.id}">{m.appealText}</label>
					<textarea
						id="appeal-{report.id}"
						name="text"
						rows="3"
						aria-required="true"
						maxlength={REPORT_LENGTH}
						aria-invalid={refused ? 'true' : undefined}
						aria-describedby="appeal-{report.id}-problem"></textarea>
					<p id="appeal-{report.id}-problem" class="problem">{refused ? m.appealEmpty : ''}</p>
				</div>
				<p class="soft">{m.appealNote}</p>
				<button>{m.appealSend}</button>
			</form>
		</details>
	{/if}
</article>
