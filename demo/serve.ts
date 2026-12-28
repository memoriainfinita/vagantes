// Serves demo/build as GitHub Pages does: under its folder, and with 404.html for the rest.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const root = join(import.meta.dirname, 'build');
const base = process.env.DEMO_BASE ?? '/vagantes';
const port = Number(process.env.PORT ?? 4185);
const TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.txt': 'text/plain',
	'.wasm': 'application/wasm',
	'.woff2': 'font/woff2'
};

createServer((request, response) => {
	const send = async (file: string, status: number) => {
		const body = await readFile(join(root, file));
		response.writeHead(status, {
			'content-type': TYPES[extname(file)] ?? 'application/octet-stream'
		});
		response.end(body);
	};
	const path = decodeURIComponent(new URL(request.url!, 'http://localhost').pathname);
	const inside = path.startsWith(`${base}/`) && normalize(path).replaceAll('\\', '/') === path;
	const file = inside ? path.slice(base.length + 1) || 'index.html' : '404.html';
	// GitHub Pages answers a form with this too: only the service worker takes them.
	const found = request.method === 'POST' ? Promise.reject(new Error()) : send(file, 200);
	found
		.catch(() => send('404.html', 404))
		.catch(() => {
			response.writeHead(500);
			response.end();
		});
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}${base}/`));
