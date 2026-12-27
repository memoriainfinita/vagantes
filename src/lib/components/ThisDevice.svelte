<script lang="ts">
	import { onMount } from 'svelte';
	import { refreshAll } from '$app/navigation';
	import { getI18n } from '#lib/i18n/index.ts';

	/** `here`: the server sends them to this session. `key` is the one of the instance. */
	let { key, here }: { key: string; here: boolean } = $props();
	const i18n = getI18n();
	const m = $derived(i18n.m.notices);

	const DEVICE = '/account/notices/device';
	let can = $state<'unknown' | 'unsupported' | 'home' | 'denied' | 'yes'>('unknown');
	let receiving = $state(false);
	let busy = $state(false);
	let failed = $state(false);
	const on = $derived(here && receiving);

	const current = async () =>
		(await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ??
		null;

	onMount(async () => {
		if (!('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window)) {
			const apple =
				/iPhone|iPad/.test(navigator.userAgent) ||
				(navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1);
			can = apple ? 'home' : 'unsupported';
			return;
		}
		receiving = Notification.permission === 'granted' && (await current()) !== null;
		can = Notification.permission === 'denied' ? 'denied' : 'yes';
	});

	const bytes = (text: string) =>
		Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));

	async function turnOn() {
		const answer = await Notification.requestPermission();
		if (answer === 'denied') can = 'denied';
		if (answer !== 'granted') return;
		// One made with other keys could not be used.
		await (await current())?.unsubscribe();
		const { pushManager } = await navigator.serviceWorker.ready;
		const subscription = await pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: bytes(key)
		});
		const { ok } = await fetch(DEVICE, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(subscription)
		});
		if (!ok) {
			await subscription.unsubscribe();
			throw new Error('Not accepted');
		}
		receiving = true;
	}
	async function turnOff() {
		const { ok } = await fetch(DEVICE, { method: 'DELETE' });
		if (!ok) throw new Error('Not accepted');
		await (await current())?.unsubscribe();
		receiving = false;
	}
	async function toggle() {
		busy = true;
		failed = false;
		try {
			await (on ? turnOff() : turnOn());
			await refreshAll();
		} catch {
			failed = true;
		} finally {
			busy = false;
		}
	}
</script>

<p role="status">
	{#if can === 'home'}{m.home}
	{:else if can === 'unsupported'}{m.unsupported}
	{:else if can === 'denied'}{m.denied}
	{:else if can === 'yes'}{on ? m.on : m.off}{/if}
</p>
{#if can === 'yes'}
	<button type="button" class={{ primary: !on }} disabled={busy} onclick={toggle}>
		{on ? m.turnOff : m.turnOn}
	</button>
{/if}
<p class="problem" role="alert">{failed ? m.failed : ''}</p>
