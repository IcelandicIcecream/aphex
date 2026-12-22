import { aphex } from '@aphexcms/cms-core/vite';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit(), tailwindcss(), aphex()],
	test: {
		// aphex() points dayjs at its ESM build, whose imports have no file
		// extensions: Node can't load it as is, so Vitest transforms it instead.
		server: { deps: { inline: [/dayjs/] } }
	}
});
