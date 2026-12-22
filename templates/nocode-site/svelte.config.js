import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { existsSync } from 'node:fs';

// Inside the Aphex monorepo `@aphexcms/ui` resolves to workspace source, whose
// components import each other through its own `@lib` alias. Installed from npm it's
// `dist`, where that alias is already rewritten, so it's only declared here.
const inAphexMonorepo = existsSync(new URL('../../pnpm-workspace.yaml', import.meta.url));

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
		// If your environment is not supported, or you settled on a specific environment, switch out the adapter.
		// See https://svelte.dev/docs/kit/adapters for more information about adapters.
		adapter: adapter(),
		// Aphex's hook runs this check instead: the same rule minus the OAuth endpoints
		// Claude and ChatGPT call from their servers (a form POST with no Origin, which
		// SvelteKit's own check refuses). Not an opening: see `server/csrf.ts` in
		// @aphexcms/cms-core.
		csrf: { trustedOrigins: ['*'] },
		...(inAphexMonorepo
			? { alias: { '@lib': '../../packages/ui/src/lib', '@lib/*': '../../packages/ui/src/lib/*' } }
			: {})
	}
};

export default config;
