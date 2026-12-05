import type { RequestHandler } from './$types';
import { sitemap } from '$lib/server/feeds';

/** The sitemap, built from published content at request time. */
export const GET: RequestHandler = async ({ locals, url }) => {
	const body = await sitemap(locals, url.origin);
	if (body === null) return new Response('', { status: 404 });
	return new Response(body, {
		headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' }
	});
};
