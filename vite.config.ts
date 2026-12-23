import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

/** GitHub Pages serves the site from /<repo>/; CI sets BASE_PATH=/belgium-simulator. */
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({ adapter: adapter({ fallback: '404.html' }), paths: { base } })
	],
	test: { include: ['{core,src,tools}/**/*.test.ts'] }
});
