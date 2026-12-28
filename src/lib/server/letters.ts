import type { Lang } from '#lib/keys.ts';
import type { Issued } from './accounts.ts';
import type { Letter } from './mail.ts';

const paragraphs = (...parts: string[]) => parts.join('\n\n') + '\n';
const spaced = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

export interface Letters {
	/** The answer to someone who typed an email in the app. */
	challenge: (issued: Issued, origin: string) => Letter;
	/** To the old address, once it is no longer the one of the account. */
	replaced: () => Letter;
	erased: () => Letter;
	/** To whoever attends reports. Without what it says, which stays in the app. */
	reportWaiting: (link: string) => Letter;
	/** To whoever reports without an account and leaves an email. */
	received: (about: { venue: boolean; link: string }) => Letter;
	decided: (about: { reported: boolean; link: string }) => Letter;
}

const es: Letters = {
	challenge({ purpose, code, link }, origin) {
		const ignore = 'Si no lo has pedido tú, no hace falta que hagas nada.';
		const how = `Escríbelo donde lo has pedido. También puedes abrir este enlace y confirmar:\n${origin}/enter/${link}`;
		const lasts = 'Valen 15 minutos.';
		switch (purpose) {
			case 'login':
				return {
					subject: `${spaced(code)} es tu código para entrar en Vagantes`,
					text: paragraphs(`Tu código es ${spaced(code)}`, how, lasts, ignore)
				};
			case 'signup':
				return {
					subject: `${spaced(code)} es tu código para crear tu cuenta en Vagantes`,
					text: paragraphs(`Tu código es ${spaced(code)}`, how, lasts, ignore)
				};
			case 'change':
				return {
					subject: `${spaced(code)} es tu código para cambiar de correo en Vagantes`,
					text: paragraphs(
						`Tu código es ${spaced(code)}`,
						'Escríbelo donde lo has pedido. Vale 15 minutos.',
						ignore
					)
				};
			case 'unknown':
				return {
					subject: 'No hay ninguna cuenta de Vagantes con este correo',
					text: paragraphs(
						'Alguien ha intentado entrar en Vagantes con esta dirección, y no tiene cuenta.',
						'Si has sido tú, prueba con otro correo. Para crear una cuenta hace falta una invitación de alguien que ya la tenga.',
						ignore
					)
				};
			case 'taken':
				return {
					subject: 'Este correo ya tiene cuenta en Vagantes',
					text: paragraphs(
						'Alguien ha intentado poner esta dirección en otra cuenta de Vagantes. No se ha cambiado nada: cada correo sirve para una sola cuenta.',
						ignore
					)
				};
		}
	},
	replaced: () => ({
		subject: 'Tu cuenta de Vagantes tiene otro correo',
		text: paragraphs(
			'Se ha cambiado el correo de tu cuenta. A partir de ahora se entra con el nuevo, y esta dirección ya no sirve.',
			'Si no has sido tú, avisa a quien administra esta instancia.'
		)
	}),
	erased: () => ({
		subject: 'Tu cuenta de Vagantes está borrada',
		text: paragraphs('Hemos borrado tu cuenta y tus datos. No recibirás más correos.')
	}),
	reportWaiting: (link) => ({
		subject: 'Hay una denuncia por revisar en Vagantes',
		text: paragraphs(`Puedes verla y decidir aquí:\n${link}`)
	}),
	received: ({ venue, link }) => ({
		subject: venue
			? 'Hemos recibido tu petición en Vagantes'
			: 'Hemos recibido tu denuncia en Vagantes',
		text: paragraphs(
			`La revisará una persona, y te escribiremos cuando decida. Puedes seguirla aquí:\n${link}`,
			'Si no la has enviado tú, no hace falta que hagas nada.'
		)
	}),
	decided: ({ reported, link }) => ({
		subject: reported
			? 'Decisión sobre una denuncia que te afecta en Vagantes'
			: 'Tu denuncia en Vagantes ya tiene decisión',
		text: paragraphs(`Aquí tienes la decisión, su explicación y cómo recurrirla:\n${link}`)
	})
};

const en: Letters = {
	challenge({ purpose, code, link }, origin) {
		const ignore = 'If you did not ask for this, there is nothing you need to do.';
		const how = `Type it where you asked for it. You can also open this link and confirm:\n${origin}/enter/${link}`;
		const lasts = 'They last 15 minutes.';
		switch (purpose) {
			case 'login':
				return {
					subject: `${spaced(code)} is your code to sign in to Vagantes`,
					text: paragraphs(`Your code is ${spaced(code)}`, how, lasts, ignore)
				};
			case 'signup':
				return {
					subject: `${spaced(code)} is your code to create your Vagantes account`,
					text: paragraphs(`Your code is ${spaced(code)}`, how, lasts, ignore)
				};
			case 'change':
				return {
					subject: `${spaced(code)} is your code to change your email in Vagantes`,
					text: paragraphs(
						`Your code is ${spaced(code)}`,
						'Type it where you asked for it. It lasts 15 minutes.',
						ignore
					)
				};
			case 'unknown':
				return {
					subject: 'There is no Vagantes account with this email',
					text: paragraphs(
						'Someone tried to sign in to Vagantes with this address, and it has no account.',
						'If it was you, try another email. To create an account you need an invitation from someone who has one.',
						ignore
					)
				};
			case 'taken':
				return {
					subject: 'This email already has a Vagantes account',
					text: paragraphs(
						'Someone tried to use this address for another Vagantes account. Nothing has changed: each email works for one account only.',
						ignore
					)
				};
		}
	},
	replaced: () => ({
		subject: 'Your Vagantes account has another email',
		text: paragraphs(
			'The email of your account has been changed. From now on you sign in with the new one, and this address no longer works.',
			'If it was not you, tell whoever runs this instance.'
		)
	}),
	erased: () => ({
		subject: 'Your Vagantes account is erased',
		text: paragraphs('We have erased your account and your data. You will not get more emails.')
	}),
	reportWaiting: (link) => ({
		subject: 'There is a report to review on Vagantes',
		text: paragraphs(`You can see it and decide here:\n${link}`)
	}),
	received: ({ venue, link }) => ({
		subject: venue
			? 'We have received your request on Vagantes'
			: 'We have received your report on Vagantes',
		text: paragraphs(
			`A person will review it, and we will write to you once it is decided. You can follow it here:\n${link}`,
			'If you did not send it, there is nothing you need to do.'
		)
	}),
	decided: ({ reported, link }) => ({
		subject: reported
			? 'A decision on a report that affects you on Vagantes'
			: 'Your report on Vagantes has a decision',
		text: paragraphs(`Here is the decision, its explanation and how to appeal:\n${link}`)
	})
};

export const letters: Record<Lang, Letters> = { es, en };
