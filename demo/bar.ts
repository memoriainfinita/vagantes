import type { RequestEvent } from '@sveltejs/kit';
import { asset, resolve } from '$app/paths';
import type { Lang } from '#lib/keys.ts';
import { db } from '#lib/server/db.ts';
import { INVENTED } from './people.ts';
import { demo } from './state.ts';

const texts = {
	es: {
		label: 'Demo',
		note: 'Es una demo: las personas y las jams son inventadas, y lo que hagas se queda en este navegador.',
		short: 'Demo: personas y jams inventadas.',
		more: 'Opciones',
		see: 'Ver como',
		nobody: 'Visitante, sin cuenta',
		admin: 'administra',
		fresh: 'Crear una cuenta nueva…',
		change: 'Cambiar',
		mail: (n: number) => `Correos (${n})`,
		none: 'Aquí llegan los correos que la app enviaría a quien estás viendo.',
		again: 'Empezar de nuevo'
	},
	en: {
		label: 'Demo',
		note: 'This is a demo: people and jams are invented, and what you do stays in this browser.',
		short: 'Demo: invented people and jams.',
		more: 'Options',
		see: 'See it as',
		nobody: 'Visitor, without an account',
		admin: 'runs the instance',
		fresh: 'Create a new account…',
		change: 'Change',
		mail: (n: number) => `Emails (${n})`,
		none: 'Emails that the app would send to whoever you are seeing it as arrive here.',
		again: 'Start again'
	}
} satisfies Record<Lang, unknown>;

const escaped = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const linked = (text: string, origin: string) =>
	escaped(text).replace(/https?:\/\/[^\s<]+/g, (url) =>
		url.startsWith(origin) ? `<a href="${url}">${url}</a>` : url
	);

/** What the demo adds over the app. */
export function bar({ locals, url }: RequestEvent): string {
	const m = texts[locals.lang];
	const root = resolve('/');
	const me = locals.session?.user;
	const people = db()
		.prepare<[], { id: number; name: string; role: string }>(
			`SELECT id, name, role FROM user WHERE email IS NOT NULL ORDER BY role, name`
		)
		.all();
	const mails = demo.saved.mails.filter(({ to }) => to === me?.email || !to.endsWith(INVENTED));
	const option = (value: string | number, text: string, on: boolean) =>
		`<option value="${value}"${on ? ' selected' : ''}>${escaped(text)}</option>`;
	return `<aside class="demo" aria-label="${m.label}">
<link rel="stylesheet" href="${asset('demo.css' as 'icon.svg')}">
<script src="${asset('demo.js' as 'icon.svg')}" data-bar="${root}demo/bar"></script>
<p class="note">${m.note}</p>
<p class="short">${m.short}</p>
<button type="button" class="more" aria-expanded="false">${m.more}</button>
<form method="POST" action="${root}demo/be" autocomplete="off">
<label for="demo-who">${m.see}</label>
<select id="demo-who" name="who">
${option(0, m.nobody, !me)}
${people.map(({ id, name, role }) => option(id, role === 'admin' ? `${name} (${m.admin})` : name, id === me?.id)).join('\n')}
${option('new', m.fresh, false)}
</select>
<button>${m.change}</button>
</form>
<details><summary>${m.mail(mails.length)}</summary>
${mails.length ? '' : `<p>${m.none}</p>`}<ul>
${mails.map(({ to, subject, text }) => `<li><p><strong>${escaped(subject)}</strong> <span>${escaped(to)}</span></p><p class="text">${linked(text, url.origin)}</p></li>`).join('\n')}
</ul></details>
<form method="POST" action="${root}demo/again"><button>${m.again}</button></form>
</aside>`;
}
