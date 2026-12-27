// The package has no types, and those published apart are for its previous version.
declare module 'web-push' {
	export function generateVAPIDKeys(): { publicKey: string; privateKey: string };
	export function generateRequestDetails(
		subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
		payload: string,
		options: {
			vapidDetails: { subject: string; publicKey: string; privateKey: string };
			TTL: number;
			urgency: 'very-low' | 'low' | 'normal' | 'high';
			topic?: string;
		}
	): { endpoint: string; headers: Record<string, string | number>; body: Buffer };
}
