/** Stands in for what only exists in a server. Nothing in the demo gets to call it. */
const absent = () => {
	throw new Error('Not part of the demo');
};
export class AsyncLocalStorage {
	constructor() {
		// SvelteKit then goes on without it.
		absent();
	}
}
export {
	absent as Decrypter,
	absent as Encrypter,
	absent as appendFile,
	absent as createReadStream,
	absent as createWriteStream,
	absent as dirname,
	absent as existsSync,
	absent as generateRequestDetails,
	absent as join,
	absent as mkdir,
	absent as pipeline,
	absent as readFile,
	absent as readdir,
	absent as rename,
	absent as rm,
	absent as writeFile
};
export const mkdirSync = () => {};
/** The page asks for the key, although the demo takes the button to use it away. */
export const generateVAPIDKeys = () => ({ publicKey: '', privateKey: '' });
export const Readable = {};
