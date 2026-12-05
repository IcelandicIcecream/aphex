import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { loadPage } from '$lib/server/page';
import { orRedirect } from '$lib/server/redirects';

/**
 * Any page, by slug. This is the route the `slug` field exists to feed and what
 * `previewUrl` opens from the studio.
 *
 * `home` is served at `/`, so requesting `/home` would be a second URL for the
 * same content — bad for crawlers and for anyone sharing a link. It 404s instead.
 *
 * A slug no page has goes on to its redirect, when one leads somewhere: a page
 * renamed keeps its old address working.
 */
export const load: PageServerLoad = async ({ locals, params, url }) =>
	orRedirect(locals, url, async () => {
		if (params.slug === 'home') throw error(404, 'Not found');
		return { page: await loadPage(locals, params.slug) };
	});
