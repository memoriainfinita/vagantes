/** Why something is reported. 'venue' is a venue asking not to be listed. */
export const REASONS = ['harassment', 'danger', 'impersonation', 'spam', 'other'] as const;
export type Reason = (typeof REASONS)[number] | 'venue';
export const ACTIONS = ['none', 'warn', 'remove', 'suspend', 'withdraw'] as const;
export type Action = (typeof ACTIONS)[number];
export const REPORT_LENGTH = 2000;
