<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { resolve } from '$app/paths';
	import Field from '#lib/components/Field.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.access);
	const problem = (field: string) =>
		form?.problem === field ? m.problems[form.problem] : undefined;
	const other = $derived(
		form && !['name', 'email', 'age'].includes(form.problem) ? m.problems[form.problem] : ''
	);
</script>

<svelte:head>
	<title>{m.joinTitle} · Vagantes</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<h1 class="title">{m.joinTitle}</h1>
{#if data.signedIn}
	<div class="stack">
		<p>{m.alreadyIn}</p>
		<a class="button" href={resolve('/')}>{i18n.m.errors.home}</a>
	</div>
{:else if data.valid && !data.open}
	<p class="stack">{m.problems.closed}</p>
{:else if data.valid}
	<form method="POST" class="stack" novalidate {@attach enhance()}>
		<p>{data.inviter ? m.invitedBy(data.inviter) : m.invited}</p>
		<Field
			name="name"
			label={m.name}
			autocomplete="nickname"
			maxlength={40}
			value={form?.name ?? ''}
			problem={problem('name')}
		/>
		<Field
			name="email"
			label={m.email}
			type="email"
			autocomplete="email"
			value={form?.email ?? ''}
			problem={problem('email')}
		/>
		<div class="field">
			<label class="check">
				<input
					type="checkbox"
					name="adult"
					aria-required="true"
					checked={form?.adult ?? false}
					aria-invalid={problem('age') ? 'true' : undefined}
					aria-describedby="adult-note adult-problem"
				/>
				{m.adult}
			</label>
			<p id="adult-note" class="soft">{m.adultNote}</p>
			<p id="adult-problem" class="problem">{problem('age') ?? ''}</p>
		</div>
		<p>
			{m.before}
			<a href={resolve('/rules')} target="_blank">{i18n.m.rules.title}</a>,
			<a href={resolve('/privacy')} target="_blank">{i18n.m.privacy.title}</a>
		</p>
		<button class="primary">{m.create}</button>
		<p class="problem" role="alert">{other}</p>
	</form>
{:else}
	<p class="stack">{m.inviteExpired}</p>
{/if}
