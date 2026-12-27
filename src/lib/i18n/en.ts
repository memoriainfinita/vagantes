import type { Messages } from './es.ts';

export const en: Messages = {
	tagline: 'Jams for musicians, in any city',
	nav: {
		label: 'Main',
		skip: 'Skip to content',
		listing: 'Listings',
		map: 'Map',
		signIn: 'Sign in',
		account: 'Account'
	},
	cities: {
		title: 'Where do you want to play?',
		label: 'City',
		search: 'Search',
		none: (q) => `No city is called “${q}”.`,
		tooShort: 'Type at least two letters.',
		change: 'Another city'
	},
	near: {
		use: 'Measure from here',
		stop: 'Measure from the centre',
		failed: 'Your position could not be found',
		far: 'You are too far from this city'
	},
	filters: {
		title: 'Filters',
		count: (n) => `Filters (${n})`,
		apply: 'Apply',
		clear: 'Clear filters',
		when: 'When',
		whens: { today: 'Today', weekend: 'Weekend', week: 'Next 7 days', month: 'Next 30 days' },
		distance: 'Distance',
		upTo: (km) => `Up to ${km} km`,
		genre: 'Genre',
		need: 'Looking for',
		level: 'Level',
		all: 'All',
		any: 'Any'
	},
	order: { label: 'Order', date: 'By date', near: 'By distance' },
	view: { label: 'View', posters: 'Posters', lines: 'Lines' },
	list: {
		results: (n) => (n === 1 ? '1 jam' : `${n} jams`),
		empty: (city) => `No jams like that in ${city}.`,
		previous: 'Previous',
		next: 'Next',
		pages: 'Pages'
	},
	jam: {
		today: 'Today',
		now: 'Now',
		nowUntil: (time) => `Now, until ${time}`,
		needs: (list) => `Looking for ${list}`,
		place: (area, km) => `${area}, ${km < 1 ? 'less than 1 km away' : `about ${km} km away`}`,
		noLimit: 'No seat limit',
		seat: 'seat',
		seats: (free, total) =>
			free <= 0 ? `All ${total} seats are taken` : `${free} of ${total} seats left`,
		status: { open: 'Open', nearlyFull: 'Nearly full', full: 'Full', unconfirmed: 'Unconfirmed' },
		back: 'Back to listings',
		cityTime: (city) => `${city} time`,
		until: (time) => `until ${time}`,
		cancelled: 'This date is cancelled',
		past: 'This date has passed',
		hidden: 'Not in the listings: nobody has confirmed it for a while',
		fields: {
			genres: 'Genres',
			needs: 'Looking for',
			level: 'Level',
			place: 'Place',
			equipment: 'There is',
			languages: 'Languages',
			cost: 'Price',
			confirmed: 'Confirmed',
			going: 'Going',
			status: 'Status',
			dates: 'More dates'
		},
		addressHidden: (area) =>
			`${area}, approximate area. The address shows once your seat is approved`,
		doubts: 'Someone reports that it no longer exists',
		people: (n) => (n === 1 ? '1 person' : `${n} people`),
		copy: 'Copy link',
		copied: 'Link copied',
		copyFailed: 'Could not copy',
		onMap: 'See on the map'
	},
	map: {
		title: (city) => `Map of ${city}`,
		region: 'Map of jams',
		loading: 'Loading the map…',
		failed: 'The map could not be loaded. The jams are in the list.',
		noScript: 'The map needs JavaScript. The jams are in the list.',
		approximate: 'approximate area',
		zoomIn: 'Zoom in',
		zoomOut: 'Zoom out'
	},
	genres: {
		jazz: 'Jazz',
		blues: 'Blues',
		funk: 'Funk',
		rock: 'Rock',
		folk: 'Folk',
		flamenco: 'Flamenco',
		son: 'Son',
		bossa: 'Bossa',
		electronic: 'Electronic',
		classical: 'Classical',
		other: 'Other'
	},
	instruments: {
		voice: 'Voice',
		guitar: 'Guitar',
		bass: 'Bass',
		doubleBass: 'Double bass',
		drums: 'Drums',
		percussion: 'Percussion',
		piano: 'Piano',
		keyboard: 'Keyboard',
		synth: 'Synth',
		drumMachine: 'Drum machine',
		violin: 'Violin',
		flute: 'Flute',
		sax: 'Sax',
		trumpet: 'Trumpet',
		other: 'Other'
	},
	levels: {
		all: 'All levels',
		beginner: 'Beginner',
		intermediate: 'Intermediate',
		advanced: 'Advanced'
	},
	equipment: {
		drums: 'Drums',
		piano: 'Piano',
		keyboard: 'Keyboard',
		guitarAmp: 'Guitar amp',
		bassAmp: 'Bass amp',
		pa: 'PA',
		mics: 'Microphones'
	},
	costs: { free: 'Free', drink: 'Buy a drink', paid: 'Paid' },
	recurrences: {
		weekly: (weekday) => `Every ${weekday}`,
		biweekly: (weekday) => `Every other ${weekday}`,
		monthly: (weekday, week) =>
			`${['First', 'Second', 'Third', 'Fourth', 'Last'][week - 1]} ${weekday} of the month`
	},
	access: {
		title: 'Sign in',
		how: 'You will get an email with a code and a link. There is no password.',
		email: 'Email',
		send: 'Send',
		inviteOnly: 'To create an account you need an invitation from someone who has one.',
		codeTitle: 'Check your email',
		sentTo: (email) => `We wrote to ${email}. Type here the code you received.`,
		code: '6-digit code',
		confirm: 'Confirm',
		wait: 'It can take a few minutes, and sometimes ends up in the spam folder.',
		again: 'Send another code',
		sentAgain: 'Sent. The previous code no longer works.',
		enterAs: (email) => `You are about to sign in as ${email}.`,
		linkExpired: 'This link no longer works: it lasts 15 minutes and can be used once.',
		askAnother: 'Ask for another',
		joinTitle: 'Create account',
		invited: 'You have an invitation.',
		invitedBy: (name) => `${name} is inviting you.`,
		inviteExpired:
			'This invitation no longer works: it lasts 30 days and can be used once. Ask whoever gave it to you for another.',
		alreadyIn: 'You are already signed in. This invitation is for someone else.',
		name: 'Name, as you want others to see it',
		adult: 'I am 18 or older',
		adultNote: 'We do not check it, so someone may have lied.',
		create: 'Create account',
		problems: {
			email: 'Type a complete email, like name@example.org',
			name: 'Type a name of up to 40 letters',
			age: 'Accounts are only for people aged 18 or older',
			tooMany: 'Too many attempts in a row. Try again in an hour.',
			mail: 'The email could not be sent. Try again in a while.',
			code: 'That code does not work. Check it or ask for another: after five mistakes it stops working.',
			invite: 'This invitation no longer works. Ask whoever gave it to you for another.'
		}
	},
	account: {
		title: 'Your account',
		email: 'Email',
		emailNow: (email) => `You sign in with ${email}. Others do not see it.`,
		newEmail: 'New email',
		changeEmail: 'Change',
		sameEmail: 'That is the email you already have',
		invites: 'Invitations',
		newUntil: (day, n) =>
			`You can invite ${n} people from ${day}, when your account is a month old. It is the same for every account.`,
		noLimit: 'You can invite without limit. Each link works for one person.',
		left: (n) =>
			n === 0
				? 'You have no invitations left.'
				: `You can invite ${n === 1 ? '1 more person' : `${n} more people`}.`,
		inviteNote: 'Each link works for one person. If you cancel it or it expires, you get it back.',
		invite: 'Create invitation',
		until: (day) => `Works until ${day}`,
		cancel: 'Cancel',
		sessions: 'Where you are signed in',
		unknownDevice: 'Unknown browser',
		thisOne: 'This browser',
		used: (when) => `Last used: ${when}`,
		leave: 'Sign out',
		close: 'Close',
		closeOf: (device) => `Close ${device}`,
		closeOthers: 'Close all the others'
	},
	settings: {
		theme: 'Appearance',
		themes: { system: 'Same as system', light: 'Light', dark: 'Dark' },
		language: 'Language',
		save: 'Apply'
	},
	footer: { source: 'Source code', cities: 'Cities from GeoNames, CC BY 4.0' },
	errors: {
		404: 'This page does not exist',
		other: 'Something went wrong',
		home: 'Go to the listings'
	}
};
