/** Why something is reported. 'venue' is a venue asking not to be listed. */
export const REASONS = [
	'harassment',
	'danger',
	'impersonation',
	'spam',
	'illegal',
	'other'
] as const;
export type Reason = (typeof REASONS)[number] | 'venue';
export const ACTIONS = ['none', 'warn', 'remove', 'suspend', 'withdraw'] as const;
export type Action = (typeof ACTIONS)[number];
/** What is not allowed, in the order in which the rules are shown and numbered. */
export const RULES = ['respect', 'danger', 'honest', 'spam', 'private', 'adult', 'law'] as const;
export type Rule = (typeof RULES)[number];
/** What is done to someone or to their jam has to say which rule was broken. */
export const needsRule = (action: Action) =>
	action === 'warn' || action === 'remove' || action === 'suspend';
export const REPORT_LENGTH = 2000;
