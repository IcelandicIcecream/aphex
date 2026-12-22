import type { RequestHandler } from './$types';
import { rss } from '$lib/server/feeds';

/** The posts' RSS feed: the newest twenty, published only. */
export const GET: RequestHandler = async ({ locals, url }) => {
	const body = await rss(locals, url.origin);
	if (body === null) return new Response('', { status: 404 });
	return new Response(body, {
		headers: {
			'content-type': 'application/rss+xml; charset=utf-8',
			'cache-control': 'public, max-age=900'
		}
	});
};
