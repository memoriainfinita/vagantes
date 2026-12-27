import type { Messages } from './es.ts';

export const en: Messages = {
	tagline: 'Jams for musicians, in any city',
	nav: { label: 'Main', skip: 'Skip to content', listing: 'Listings', map: 'Map' },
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
