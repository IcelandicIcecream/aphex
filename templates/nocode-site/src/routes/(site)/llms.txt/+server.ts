import { llms } from '$lib/server/feeds';
import type { RequestHandler } from './$types';

/** The site for AI assistants (llmstxt.org): the business, its hours, pages, menus and prices. */
export const GET: RequestHandler = async ({ locals, url }) =>
	new Response(await llms(locals, url.origin), {
		headers: {
			'content-type': 'text/markdown; charset=utf-8',
			'cache-control': 'public, max-age=900'
		}
	});
