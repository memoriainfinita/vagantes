<script lang="ts">
	import { enhance } from '#lib/forms.ts';
	import { resolve } from '$app/paths';
	import CopyButton from '#lib/components/CopyButton.svelte';
	import Field from '#lib/components/Field.svelte';
	import InstallApp from '#lib/components/InstallApp.svelte';
	import Said from '#lib/components/Said.svelte';
	import { getI18n } from '#lib/i18n/index.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.account);
	const problem = $derived.by(() => {
		if (!form || !('problem' in form) || !form.problem) return null;
		return form.problem === 'same' ? m.sameEmail : i18n.m.access.problems[form.problem];
	});
	const done = $derived(form && 'done' in form ? form.done : undefined);
	const day = (at: number) =>
		i18n.date(new Date(at).toISOString().slice(0, 10), { day: 'numeric', month: 'long' });
</script>

{#snippet said(about: (keyof typeof m.done)[])}
	<Said of={form} text={done && about.includes(done) ? m.done[done] : ''} />
{/snippet}

<svelte:head><title>{m.title} · Vagantes</title></svelte:head>

<h1 class="title">{data.name}</h1>
{#if data.suspended}
	<p class="notice"><a href={resolve('/reports')}>{i18n.m.report.suspended}</a></p>
{/if}
<div class="sections">
	{#if data.admin}
		<section>
			<h2>{i18n.m.admin.title}</h2>
			<p>{i18n.m.admin.waiting(data.waiting)}</p>
			<div class="buttons">
				<a class="button" href={resolve('/admin/reports')}>{i18n.m.admin.open}</a>
			</div>
		</section>
	{/if}
	<section>
		<h2>{i18n.m.profile.title}</h2>
		<p>{data.listed ? i18n.m.profile.listed : i18n.m.profile.unlisted}</p>
		<div class="buttons">
			<a class="button primary" href={resolve('/account/profile')}>{i18n.m.profile.edit}</a>
			<a class="button" href={resolve('/m/[id=id]', { id: data.id })}>{i18n.m.profile.see}</a>
		</div>
	</section>

	<section>
		<h2>{i18n.m.notices.title}</h2>
		<p>{i18n.m.notices.summary}</p>
		<div class="buttons">
			<a class="button" href={resolve('/account/notices')}>{i18n.m.notices.choose}</a>
		</div>
	</section>

	<InstallApp />

	<section>
		<h2>{m.email}</h2>
		<p>{m.emailNow(data.email)}</p>
		<form method="POST" action="?/email" class="stack" novalidate {@attach enhance()}>
			<Field
				name="email"
				label={m.newEmail}
				type="email"
				autocomplete="email"
				value={problem && form && 'email' in form ? form.email : ''}
				{problem}
			/>
			<button>{m.changeEmail}</button>
		</form>
	</section>

	<section>
		<h2>{m.invites}</h2>
		{@render said(['invited', 'withdrawn'])}
		{#if data.newUntil}
			<p>{m.newUntil(day(data.newUntil), data.invitesTotal)}</p>
		{:else}
			<p>{data.invitesLeft === null ? m.noLimit : `${m.left(data.invitesLeft)} ${m.inviteNote}`}</p>
			{#if data.invites.length}
				<ul class="rows">
					{#each data.invites as invite (invite.id)}
						<li>
							<span class="url">{invite.url}</span>
							<span class="soft">{m.until(day(invite.expiresAt))}</span>
							<div class="buttons">
								<form method="POST" action="?/cancel" {@attach enhance()}>
									<input type="hidden" name="id" value={invite.id} />
									<button>{m.cancel}</button>
								</form>
								<CopyButton text={invite.url} />
							</div>
						</li>
					{/each}
				</ul>
			{/if}
			{#if data.invitesLeft !== 0}
				<form method="POST" action="?/invite" {@attach enhance()}>
					<button class="primary">{m.invite}</button>
				</form>
			{/if}
		{/if}
	</section>

	{#if data.newUntil}
		<section>
			<h2>{m.newAccount}</h2>
			<p>{i18n.m.form.limits(day(data.newUntil), data.limits.jams, data.limits.venues)}</p>
			<p>{m.newVenues}</p>
		</section>
	{/if}

	<section>
		<h2>{m.sessions}</h2>
		{@render said(['closed', 'othersClosed'])}
		<ul class="rows">
			{#each data.sessions as session (session.id)}
				{const device = $derived(session.device || m.unknownDevice)}
				{const here = $derived(session.id === data.sessionId)}
				<li class="session">
					<div>
						<b>{device}</b>
						<span class="soft">
							{here ? m.thisOne : m.used(i18n.ago(session.seenAt, data.now))}
						</span>
					</div>
					{#if here}
						<form method="POST" action="?/leave"><button>{m.leave}</button></form>
					{:else}
						<form method="POST" action="?/close" {@attach enhance()}>
							<input type="hidden" name="id" value={session.id} />
							<button aria-label={m.closeOf(device)}>{m.close}</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
		{#if data.sessions.length > 1}
			<form method="POST" action="?/closeOthers" {@attach enhance()}>
				<button>{m.closeOthers}</button>
			</form>
		{/if}
	</section>

	<section>
		<h2>{i18n.m.blocks.title}</h2>
		{@render said(['unblocked'])}
		{#if data.blocked.length}
			<ul class="rows">
				{#each data.blocked as person (person.id)}
					<li class="session">
						<b>{person.name}</b>
						<form method="POST" action="?/unblock" {@attach enhance()}>
							<input type="hidden" name="id" value={person.id} />
							<button aria-label={i18n.m.blocks.unblockOf(person.name)}>
								{i18n.m.blocks.unblock}
							</button>
						</form>
					</li>
				{/each}
			</ul>
		{:else}
			<p>{i18n.m.blocks.none}</p>
		{/if}
		<p><a href={resolve('/reports')}>{i18n.m.report.list}</a></p>
	</section>
	<section>
		<h2>{m.data}</h2>
		<p>{m.dataNote}</p>
		<div class="buttons">
			<a class="button" href={resolve('/account/export')} download data-sveltekit-reload>
				{m.export}
			</a>
			<a class="button" href={resolve('/account/erase')}>{m.erase}</a>
		</div>
	</section>
</div>
