import type { RequestHandler } from './$types';
import { llms } from '$lib/server/feeds';

/** `llms.txt` (llmstxt.org): the site's pages and newest posts, for AI assistants. */
export const GET: RequestHandler = async ({ locals, url }) => {
	const body = await llms(locals, url.origin);
	if (body === null) return new Response('', { status: 404 });
	return new Response(body, {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=900' }
	});
};
