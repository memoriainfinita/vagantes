import type { Messages } from './es.ts';

export const en: Messages = {
	tagline: 'Jams for musicians, in any city',
	nav: {
		label: 'Main',
		skip: 'Skip to content',
		listing: 'Listings',
		map: 'Map',
		musicians: 'Musicians',
		mine: 'My jams',
		chats: 'Chats',
		signIn: 'Sign in',
		account: 'Account'
	},
	cities: {
		found: (n) => (n === 1 ? '1 city' : `${n} cities`),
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
		status: {
			open: 'Open',
			nearlyFull: 'Nearly full',
			full: 'Full',
			unconfirmed: 'Unconfirmed',
			cancelled: 'Cancelled'
		},
		back: 'Back to listings',
		cityTime: (city) => `${city} time`,
		until: (time) => `until ${time}`,
		cancelled: 'This date is cancelled',
		ended: 'This jam is cancelled',
		removed: 'This jam was taken down after a report',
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
			organizer: 'Organised by',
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
		onMap: 'See on the map',
		join: 'Join',
		ask: 'Ask for a seat',
		leave: 'Give up my seat',
		withdraw: 'Withdraw my request',
		noSeats: 'No seats left. Save it and we will tell you if there is one.',
		notApproved: 'The organiser has not approved your seat.',
		save: 'Save',
		saved: 'Saved',
		edit: 'Edit',
		confirm: 'It still exists',
		doubt: 'No longer exists',
		requests: 'Asking for a seat',
		approve: 'Approve',
		approveOf: (name) => `Approve ${name}`,
		decline: 'Turn down',
		declineOf: (name) => `Turn down ${name}`,
		remove: 'Remove',
		removeOf: (name) => `Remove ${name}`,
		thisDate: (day) => `Only ${day}`,
		cancelDate: 'Cancel this date',
		restoreDate: 'Bring this date back',
		cancelJam: 'Cancel the jam',
		cancelNote: 'We will tell those who are going. You can bring it back until its time passes.',
		cancelSeriesNote:
			'All its dates are cancelled and there will be no more. This cannot be undone. We will tell those who are going.',
		cancelYes: 'Yes, cancel it',
		similar: (n) =>
			n === 1 ? 'There is another jam at this place' : `There are ${n} other jams at this place`,
		mergeNote:
			'If it is the same one, join them: the other leaves the listings and its link leads here. It can be undone from the history.',
		merge: 'Same one',
		mergeWith: (title) => `Same one: ${title}`,
		said: {
			approved: 'You have a seat.',
			requested: 'Request sent. The answer will show here and in My jams.',
			full: 'No seats left.',
			tooManyInvites: 'You have reached the most invitations for today.',
			closed: 'It is no longer possible.',
			left: 'Done: you are no longer on the list.',
			saved: 'Saved in My jams.',
			unsaved: 'Removed from saved.',
			accepted: 'Approved: the address is now visible to them.',
			gone: 'That request is no longer there.',
			declined: 'Done: they have no seat.',
			cancelled: 'Cancelled.',
			restored: 'Back on.',
			confirmed: 'Confirmed. Thank you.',
			doubted: 'Noted. With three, from accounts over a month old, it leaves the listings.',
			undone: 'Undone.',
			withdrawn: 'Not possible: that venue asked not to be on Vagantes.',
			merged: 'Joined.',
			shared: 'Done: they can see it now.',
			unshared: 'Done: they can no longer see it.'
		}
	},
	mine: {
		title: 'My jams',
		parts: {
			organizer: 'You organise',
			approved: 'You are going',
			requested: 'You asked for a seat',
			invited: 'You are invited',
			saved: 'Saved'
		},
		waiting: (n) => (n === 1 ? '1 person asks for a seat' : `${n} people ask for a seat`),
		empty: 'The jams you organise, go to or save show up here.'
	},
	history: {
		title: 'History of changes',
		note: 'Undoing leaves the jam as it was before that change, including what came after.',
		undo: 'Undo',
		undoOf: (what) => `Undo: ${what}`,
		nobody: 'A deleted account',
		created: 'Published',
		merged: 'Joined with another',
		separated: 'Separated from another',
		date: (day) => `Date of ${day}`,
		fields: {
			title: 'title',
			description: 'description',
			genres: 'genres',
			needs: 'instruments',
			level: 'level',
			languages: 'languages',
			equipment: 'equipment',
			cost: 'price',
			schedule: 'schedule',
			area: 'area',
			address: 'address',
			point: 'point on the map',
			capacity: 'seats',
			approval: 'approval',
			visibility: 'who sees it'
		}
	},
	form: {
		create: 'Create jam',
		createFirst: 'Create the first one',
		edit: 'Edit jam',
		correct: 'Correct details',
		correctNote: 'Saving also confirms it. Changes stay in its history and can be undone.',
		inCity: (city) => `In ${city} or nearby.`,
		who: 'Who organises it',
		kinds: { user: 'I organise it', venue: 'It belongs to a bar or venue' },
		venueNote: 'Anyone with an account will be able to confirm and correct it.',
		limits: (day, jams, venues) =>
			`Your account is new until ${day}. Until then you can have ${jams} jams of yours at a time and publish ${venues} venue jams a week. It is the same for every account.`,
		withdrawn: 'This venue asked not to be on Vagantes, so nothing can be published here.',
		limitReached:
			'You have reached the limit of new accounts. You can publish another when one of yours passes or you cancel it, or, for venue jams, when the week passes.',
		what: 'What it is',
		title: 'Title',
		untitled: 'Untitled',
		description: 'Description',
		genres: 'Genres. The first one you tick gives the poster its colour',
		needs: 'Instruments missing',
		equipment: 'What is there',
		when: 'When',
		whens: { date: 'On a date', now: 'Right now' },
		day: 'Day',
		firstDay: 'First day',
		time: 'Starts',
		end: 'Ends',
		endOptional: 'Ends, if known',
		improvised: 'It leaves the listings by itself when it ends.',
		recurrence: 'Repeats',
		once: 'Does not repeat',
		recurrences: {
			weekly: 'Every week',
			biweekly: 'Every two weeks',
			monthly: 'Every month, on the same weekday'
		},
		allDates:
			'This changes all the remaining dates. If you change the day or how it repeats, those that already had people are cancelled.',
		where: 'Where',
		area: 'Neighbourhood or area, visible to anyone',
		someArea: 'Area',
		address: 'Address',
		venueAddress: 'Name and address of the venue',
		point: 'Point on the map, as latitude and longitude',
		pointMap: 'Map to mark the point',
		openMap: 'Mark the point on the map',
		mapHow: 'Move the map until the mark is on the place. The arrow keys work too.',
		mapFailed: 'The map could not be loaded. Type the coordinates below.',
		seats: 'Seats',
		capacity: 'In total, including you',
		approval: 'I approve each seat',
		addressHidden: 'Only the people you approve see the address. Everyone else sees the area.',
		addressShown: 'Anyone can join and see the address, even without an account.',
		addressToGuests: 'The people you choose can join and see the address.',
		visibility: 'Who sees it',
		visibilities: { public: 'Anyone', list: 'Only people I choose' },
		guestsLater: 'You choose them on the page of the jam, after saving it.',
		preview: 'How the poster looks',
		publish: 'Publish',
		publishAnyway: 'It is another one: publish',
		similar:
			'There are already jams at this place. If yours is one of these, confirm or correct it there.',
		save: 'Save changes',
		discard: 'Discard',
		changeDate: 'Change this date',
		onlyDate: (title, day) => `${title}. This changes only ${day}; the rest stay the same.`,
		review: 'Something is missing. Check the marked fields.',
		problems: {
			missing: 'This is needed',
			genres: 'Choose at least one',
			date: 'Not valid',
			past: 'It has already passed',
			farAhead: 'Within a year at most',
			needsEnd: 'Say when it ends',
			point: 'Mark it on the map or type it, like 38.71650, -9.13060',
			farAway: 'It is more than 50 km from this city',
			capacity: 'Between 2 and 40',
			taken: 'More people are already going. Remove someone first or leave more seats'
		}
	},
	chats: {
		title: 'Chats',
		none: 'No chats yet. Write to someone from their page, or join a jam to enter its chat.',
		choose: 'Choose a chat',
		all: 'All chats',
		with: (name) => `Chat with ${name}`,
		group: 'Jam chat',
		write: 'Write',
		you: 'You',
		message: 'Message',
		messages: 'Messages',
		send: 'Send',
		older: 'See earlier ones',
		mute: 'Silence',
		muted: 'Silenced',
		leave: 'Leave the chat',
		unread: (n) => (n === 1 ? ' new message' : ' new messages'),
		unreadChats: (n) => (n === 1 ? ' chat with new messages' : ' chats with new messages'),
		first: 'If you have not played together, you can only send one message until they answer.',
		privacy: 'Not end-to-end encrypted: whoever runs this server could read it.',
		refusals: {
			wait: 'You have already written to them. You can go on when they answer.',
			closed: 'You cannot write to this person.',
			tooMany: 'You have written to ten new people today, the most anyone can. Try tomorrow.',
			empty: 'Write something before sending.',
			tooFast: 'Too many messages in a row. Wait a minute.'
		}
	},
	blocks: {
		title: 'Blocked people',
		none: 'You have not blocked anyone.',
		block: 'Block',
		blockOf: (name) => `Block ${name}`,
		unblock: 'Unblock',
		unblockOf: (name) => `Unblock ${name}`,
		blocked: 'You have blocked this person.',
		note: 'They will not be able to write to you, see your page or join your jams, and they leave the ones to come. You stop seeing their jams in the listings and their messages in groups. Anyone can still see a public jam of yours, them included. They are not told.',
		jam: 'You have blocked whoever organises this jam. It is not in your listings; you see it because you opened its link.'
	},
	report: {
		do: 'Report',
		title: 'Report',
		chatOf: (name) => `Chat of ${name}`,
		reason: 'Reason',
		reasons: {
			harassment: 'Harassment',
			danger: 'Danger at a jam',
			impersonation: 'Pretending to be someone else',
			spam: 'Advertising',
			illegal: 'Illegal content',
			other: 'Other',
			venue: 'A venue asks not to be listed'
		},
		text: 'What happened',
		messages: 'Messages to attach',
		messagesNote: 'Only the ones you tick are sent.',
		messagesOfOne: 'Tick the ones to send, all from the same person. Only those are sent.',
		block: 'Block them too',
		email: 'Your email, if you want to be told of the decision',
		what: 'A person reviews it and explains the decision to you. You can appeal, and someone else reviews the appeal. Whoever you report is not told who did it.',
		trueNote:
			'By sending it you confirm that, as far as you know, what you say is true and complete.',
		send: 'Send report',
		venueLink: 'Is this your venue and you do not want it here?',
		venueTitle: 'Ask for a venue not to be listed',
		venueNote:
			'A person reviews it. If so, every jam of this venue is taken down and cannot be published again.',
		venueText: 'How you are related to the venue, and how we can check it',
		venueEmail: 'Email of the venue',
		venueSend: 'Send request',
		problems: {
			reason: 'Choose a reason',
			text: 'Tell us what happened',
			email: 'Write a valid email',
			messages: 'Tick at least one message, all from the same person',
			tooMany: 'Too many reports in a row. Try again in an hour.'
		},
		list: 'Reports',
		one: 'Your report',
		sent: 'Sent. You will see the decision here.',
		byMail:
			'We will write to you once it is decided. You can also come back to this page with its link.',
		keepLink: 'Keep the link to this page: it is the only way to see the decision.',
		aboutYou: 'About you',
		byYou: 'Sent by you',
		nothing: 'You have not sent any reports.',
		gone: 'No longer exists',
		decision: 'Decision',
		second: 'Decision on the appeal',
		done: {
			none: 'no action',
			warn: 'warning',
			remove: 'jam taken down',
			suspend: 'account suspended',
			withdraw: 'venue taken down'
		},
		states: {
			open: 'Waiting to be reviewed',
			appealed: 'The other side has appealed. Someone else will review it.',
			appealedByYou: 'You have appealed. Someone else will review it.',
			closed: 'Decided after the appeal. It is the last review.'
		},
		appeal: 'Appeal',
		appealText: 'Why you do not agree',
		appealEmpty: 'Say why',
		appealNote: 'It is reviewed by someone other than who decided. There is only one appeal.',
		appealSend: 'Send appeal',
		suspended: 'Your account is suspended',
		suspendedNote:
			'You cannot publish, join jams or write. The reason is below and you can appeal. You can also download your data or erase the account.'
	},
	admin: {
		title: 'Attend reports',
		open: 'See reports',
		waiting: (n) =>
			n === 0
				? 'None are waiting for you.'
				: n === 1
					? '1 is waiting for you.'
					: `${n} are waiting for you.`,
		none: 'There are no reports.',
		back: 'All reports',
		groups: { yours: 'Waiting', others: 'For someone else', done: 'Decided' },
		othersNote:
			'Another administrator has to decide: it involves you, or it is an appeal against your decision.',
		appealed: 'Appealed',
		from: 'Reported by',
		anonymous: 'No account or email',
		about: 'About',
		jam: 'Jam',
		messages: 'Attached messages',
		appealFrom: {
			reporter: 'Appeal from whoever reported',
			reported: 'Appeal from the person reported'
		},
		replaces:
			'Your decision replaces the previous one and undoes what it did. Lifting a suspension does not bring back the jams that were cancelled.',
		actions: {
			none: { name: 'No action.', note: 'The person reported is not told.' },
			warn: { name: 'Warning.', note: 'They get your explanation. Nothing else changes.' },
			remove: {
				name: 'Take down the jam.',
				note: 'It is no longer seen, except by those who were going.'
			},
			suspend: {
				name: 'Suspend the account.',
				note: 'They cannot publish, join or write. Their jams to come are cancelled.'
			},
			withdraw: {
				name: 'Take down the venue.',
				note: 'All its jams are removed and cannot be published there again.'
			}
		},
		explanation: 'Explanation',
		explanationNote:
			'Both whoever reported and the person reported read it. Do not say who reported or copy what they told.',
		rule: 'Rule that was broken',
		noRule: 'None',
		ruleNote:
			'Needed to warn, take down a jam or suspend. If it is something illegal, say in the explanation which law and why.',
		incomplete: 'Choose a decision, the rule if something is done, and explain it',
		late: 'This report is already decided',
		decide: 'Decide'
	},
	notices: {
		done: {
			followed: 'Done: you follow it now.',
			unfollowed: 'Done: you no longer follow it.'
		},
		title: 'Notices',
		summary: 'What we tell you outside the app, where, and the cities you follow.',
		choose: 'Choose notices',
		here: 'Where they go',
		byMail: (email) =>
			`To the devices where you turn them on. If there is none, by email to ${email}.`,
		on: 'On for this device.',
		off: 'Off for this device.',
		turnOn: 'Turn on here',
		turnOff: 'Turn off here',
		denied:
			'This browser blocks them for Vagantes. You can change it in the permissions of the page.',
		home: 'On iPhone and iPad, first add Vagantes to the home screen from Share, and open it from there.',
		unsupported: 'This browser cannot receive them.',
		failed: 'They could not be changed. Try again.',
		noScript: 'To turn them on here you need JavaScript.',
		follow: 'Cities you follow',
		followNote: 'We tell you of new jams within 25 km, twice a day at most.',
		followIt: 'Follow',
		following: 'Following',
		unfollow: 'Stop following',
		unfollowOf: (city) => `Stop following ${city}`,
		followed: 'We will tell you of new jams here.',
		tooMany: 'You already follow twenty cities, the most anyone can.',
		which: 'What we tell you',
		genres: 'Genres of new jams (none means all)',
		kinds: {
			reminder: { name: 'Reminders.', note: 'A day and two hours before a jam you go to.' },
			change: { name: 'Changes.', note: 'It is cancelled, or its time, place or price changes.' },
			seat: {
				name: 'Seats.',
				note: 'The answer to your request, and who joins and leaves your jams.'
			},
			free: { name: 'Free seats.', note: 'In a full jam that you saved.' },
			invite: { name: 'Invitations.', note: 'Someone shows you a private jam.' },
			jams: { name: 'New jams.', note: 'In the cities you follow.' },
			chat: { name: 'Messages.', note: 'Grouped by chat. You are not told of silenced ones.' }
		},
		welcome: 'Notices reach this device.',
		today: 'today',
		tomorrow: 'tomorrow',
		at: (day, time) => `${day} at ${time}`,
		andMore: (n) => ` (and ${n} more)`,
		cancelled: (days) => `Cancelled: ${days}`,
		restored: (days) => `On again: ${days}`,
		moved: (when) => `New time: ${when}`,
		place: (place) => `New place: ${place}`,
		cost: (cost) => `New price: ${cost}`,
		approved: (when) => `You have a seat. ${when}`,
		declined: (day) => `There is no seat for you: ${day}`,
		dropped: (day) => `You no longer have a seat from ${day}`,
		requested: (who, day) => `${who} asks for a seat: ${day}`,
		joined: (who, day) => `${who} joins: ${day}`,
		left: (who, day) => `${who} gives up their seat: ${day}`,
		free: (when) => `There is a free seat. ${when}`,
		invited: (who, when) => `${who} invites you. ${when}`,
		newJams: (n, cities) => (n === 1 ? `New jam in ${cities}` : `${n} new jams in ${cities}`),
		messages: (n) => `${n} new messages`,
		message: (who) => `${who} has written`,
		mailChat: (name) => `New messages on Vagantes: ${name}`,
		mailSubject: (title) => `Notice from Vagantes: ${title}`,
		mailWhy: 'To choose which notices you get, or get them on a device instead of by email:'
	},
	offline: {
		title: 'No connection',
		saved: (when) => `These are the jams you go to, as they were on ${when}.`,
		none: 'When you go to a jam, you will be able to see its address and time here without a connection.',
		again: 'Try again'
	},
	install: {
		description: 'Jams for musicians, in any city.',
		title: 'Install',
		note: 'It opens like any other app, and shows the jams you go to even without a connection.',
		byHand:
			'From Share, choose “Add to Home Screen”. It is needed to receive notices, and shows the jams you go to even without a connection.',
		do: 'Install Vagantes'
	},
	guests: {
		title: 'Who can see it',
		only: 'Only the people invited',
		none: 'You have not chosen anyone yet.',
		search: 'Search by name',
		nobody: (q) =>
			`Nobody called “${q}” shows up. Only people with instruments in their profile, or who have played with you, are listed.`,
		add: 'Invite',
		addOf: (name) => `Invite ${name}`,
		forget: 'Not interested'
	},
	musicians: {
		title: (city) => `Musicians in ${city}`,
		back: 'Back to musicians',
		instrument: 'Instrument',
		show: 'Show',
		passing: 'With dates announced',
		results: (n) => (n === 1 ? '1 musician' : `${n} musicians`),
		empty: (city) => `Nobody like that in ${city} right now.`,
		level: (level) => `${level} level`,
		from: (city) => `From ${city}`,
		away: (km) => (km < 1 ? 'In the city' : `About ${km} km away`),
		trip: (city, dates) => `In ${city}, ${dates}.`,
		noProfile: 'They have not written their profile.',
		goesTo: 'Going to'
	},
	profile: {
		done: {
			added: 'Dates added.',
			removed: 'Dates removed.'
		},
		title: 'Profile',
		edit: 'Edit profile',
		see: 'See how it looks',
		listed: 'You are listed among the musicians of your city and of those you visit.',
		unlisted: 'You are not listed among musicians: to be there, add an instrument and a city.',
		shown: 'How others see you',
		who: 'Only people with an account see it. To stay out of the list of musicians, leave the instruments unticked.',
		name: 'Name',
		instruments: 'Instruments. The first one you tick goes first',
		noInstrument: 'Instrument',
		noLevel: 'Not said',
		city: 'City',
		which: 'Which one?',
		bio: 'About you',
		links: 'Links',
		linksLabel: 'Links, one per line',
		saved: 'Saved.',
		preview: 'How others see you',
		trips: 'Where and when you want to play',
		tripsNote:
			'Travelling or in your own city. During those dates, and before them, you are listed among the musicians there. Erased once they pass.',
		first: 'From',
		last: 'Until',
		note: 'What you are looking for',
		addTrip: 'Add dates',
		problems: {
			name: 'Write a name of 40 letters at most',
			city: 'We cannot find that city',
			which: 'There are several with that name. Choose one below',
			links: 'Five at most, each one a web address, like example.org/me',
			date: 'Not valid',
			past: 'It has already passed',
			order: 'It must come after the first day',
			farAhead: 'Within a year at most'
		}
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
		before: 'Before creating it, you can read:',
		create: 'Create account',
		problems: {
			email: 'Type a complete email, like name@example.org',
			name: 'Type a name of up to 40 letters',
			age: 'Accounts are only for people aged 18 or older',
			tooMany: 'Too many attempts in a row. Try again in an hour.',
			mail: 'The email could not be sent. Try again in a while.',
			code: 'That code does not work. Check it or ask for another: after five mistakes it stops working.',
			invite: 'This invitation no longer works. Ask whoever gave it to you for another.',
			closed: 'Accounts cannot be created here yet: it does not say who runs this instance.'
		}
	},
	account: {
		done: {
			invited: 'Invitation created.',
			withdrawn: 'Invitation cancelled.',
			closed: 'Done: signed out there.',
			othersClosed: 'Done: signed out everywhere else.',
			unblocked: 'Done: no longer on this list.'
		},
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
		newAccount: 'New account',
		newVenues:
			'Your reports that a venue jam no longer exists do not count yet either, and you cannot join two repeated ones.',
		sessions: 'Where you are signed in',
		unknownDevice: 'Unknown browser',
		thisOne: 'This browser',
		used: (when) => `Last used: ${when}`,
		leave: 'Sign out',
		close: 'Close',
		closeOf: (device) => `Close ${device}`,
		closeOthers: 'Close all the others',
		data: 'Your data',
		dataNote: 'You can take everything kept about you, or erase it.',
		export: 'Download my data',
		erase: 'Erase the account',
		eraseNotes: [
			'It is erased right now and cannot be undone: your profile, dates, seats and what you have saved.',
			'Your jams are erased. If someone was going to one, they will see it cancelled, without description or address, until its date passes.',
			'Your chats and messages are erased for others too. A report about you that is not resolved is kept until it is decided.',
			'What you corrected in venue jams stays, without your name.',
			'Backups, which are encrypted, are kept for two weeks. If one has to be used, your account is erased again.'
		],
		eraseConfirm: (email) => `To confirm, write your email: ${email}`,
		eraseWrong: 'That is not the email of this account',
		eraseYes: 'Erase for good'
	},
	settings: {
		theme: 'Appearance',
		themes: { system: 'Same as system', light: 'Light', dark: 'Dark' },
		language: 'Language',
		save: 'Apply'
	},
	footer: {
		privacy: 'Privacy and contact',
		source: 'Source code',
		cities: 'Cities from GeoNames, CC BY 4.0'
	},
	rules: {
		title: 'Rules',
		intro: 'They apply to the jams, profiles and chats of this instance.',
		list: {
			respect: {
				name: 'Respect',
				text: 'Do not harass, threaten, insult or discriminate against anyone.'
			},
			danger: {
				name: 'Safety',
				text: 'Do not put those who go to a jam in danger, or use one to lure someone.'
			},
			honest: {
				name: 'No deceit',
				text: 'Do not pretend to be someone else or publish jams that do not exist.'
			},
			spam: {
				name: 'No advertising',
				text: 'Do not use jams or messages to sell or advertise something else.'
			},
			private: {
				name: 'Data of other people',
				text: 'Do not publish the address, phone number or other data of someone without their permission.'
			},
			adult: { name: 'Adults only', text: 'Accounts are only for people aged 18 or older.' },
			law: { name: 'Nothing illegal', text: 'Do not publish or organise anything the law forbids.' }
		},
		decide: 'What happens when someone reports',
		how: [
			'Anyone can report a jam, also without an account. A person or a message, from their page or the chat.',
			'A person always reviews it. No program decides or takes anything down by itself.',
			'They may take no action, warn, take down the jam or suspend the account. A suspension has no end date: it lasts until another decision lifts it.',
			'Whoever reported and the person affected get the decision and its explanation. If something is done, it says which rule was broken.',
			'Each side can appeal from the page of the report. There is only one appeal, and someone else reviews it.',
			'Appealing here does not take away the right to go to court.',
			'If something points to a crime against the life or safety of someone, the authorities are told.'
		],
		limits: 'Limits for new accounts',
		limitsText: (days, jams, venues) =>
			`During the first ${days} days: ${jams} jams of your own at a time and ${venues} of venues per week. They are the same for everyone.`,
		venue: 'Is it your venue?',
		venueText: 'You can ask for it not to be listed, without an account, from any of its jams.'
	},
	privacy: {
		title: 'Privacy and contact',
		who: 'Who runs it',
		whoText: (name) => `${name} runs this instance of Vagantes and answers for the data it keeps.`,
		contact: 'Write to',
		contactLangs: (list) => `You can write in ${list}.`,
		nobody: 'It does not say yet who runs this instance. Until then accounts cannot be created.',
		independent: 'Vagantes is free software. Each instance is independent of the others.',
		kept: 'What is kept and for how long',
		keptList: [
			['Your account', 'Email, name, language and who invited you. Until you erase it.'],
			[
				'Your profile',
				'What you write: instruments, genres, languages, level, city, introduction and links. Travel dates are erased once they pass.'
			],
			[
				'Your jams',
				'Those you publish, go to and save. Until you erase the account. What you correct in venue jams stays afterwards, without your name.'
			],
			[
				'Chats',
				'That of a jam is erased 30 days after its last date. That of two people, when one of them erases their account.'
			],
			['Reports', 'Six months after the last decision.'],
			[
				'Venues that ask not to be listed',
				'Their address stays, so that they are not published again.'
			],
			[
				'Sessions',
				'The browser, the system and when it was last used. Erased after 90 days without use or when you sign out.'
			],
			[
				'Your network address (IP)',
				'Not kept in the database. The app uses it in memory, for an hour at most, to limit abuse.'
			]
		],
		copies: 'Backups are encrypted and erased after two weeks.',
		seen: 'What others see',
		seenList: [
			'Without an account: public jams and how many people go. No names or profiles.',
			'With an account: your profile, your trips and the public jams you go to. Of where you are, only the city.',
			'The exact address of a jam that needs approval, only those approved.',
			'Chats are not end-to-end encrypted: whoever runs the instance could read them.'
		],
		others: 'Where else it goes',
		hostText: (name) => `The server: ${name}.`,
		mailText: (name) => `Email: ${name}. It gets your address and what we write to you.`,
		mailOther:
			'Email is carried by another company, which gets your address and what we write to you.',
		mapText: (hosts) =>
			`The map: your browser asks ${hosts} for it, which gets your IP and the area you look at. Only when a map is opened.`,
		pushText:
			'Notices on your devices: they go encrypted through the company of your browser (Apple, Google, Microsoft or Mozilla), which may be outside the European Union. Only if you turn them on.',
		noSale: 'There are no ads, statistics or tracking, and data is not sold or given away.',
		why: 'What it is used for',
		whyList: [
			'For what you ask for when you create the account: to publish, join, talk and get notices. An account needs an email; the rest is up to you.',
			'To attend reports, limit abuse and keep backups, out of the legitimate interest in keeping the app safe.'
		],
		cookies: 'Cookies',
		cookiesText:
			'Only the necessary ones: your session, the code you are waiting for, and the city, view, look and language you choose. If you have an account, your browser also keeps your next jams to show them without a connection.',
		rights: 'Your rights',
		rightsList: [
			'See and take your data, correct it and erase the account: you do it yourself from Account, at once.',
			'Ask for its use to be limited, or object to it: write to whoever runs the instance.'
		],
		complain: 'Complain to the data protection authority of your country'
	},
	errors: {
		404: 'This page does not exist',
		other: 'Something went wrong',
		home: 'Go to the listings'
	}
};
