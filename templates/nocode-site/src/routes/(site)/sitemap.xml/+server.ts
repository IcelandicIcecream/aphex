import { sitemap } from '$lib/server/feeds';
import type { RequestHandler } from './$types';

/** The site's sitemap, for search engines: every published address. */
export const GET: RequestHandler = async ({ locals, url }) =>
	new Response(await sitemap(locals, url.origin), {
		headers: {
			'content-type': 'application/xml; charset=utf-8',
			'cache-control': 'public, max-age=900'
		}
	});
