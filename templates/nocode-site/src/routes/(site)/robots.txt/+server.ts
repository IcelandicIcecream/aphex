import type { RequestHandler } from './$types';

/**
 * Everything may be crawled; the sitemap says what there is. The llms.txt line
 * isn't a robots.txt standard, but crawlers that look for one read it here.
 */
export const GET: RequestHandler = ({ url }) =>
	new Response(
		`User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', url.origin).href}\n# For AI assistants: ${new URL('/llms.txt', url.origin).href}\n`,
		{
			headers: {
				'content-type': 'text/plain; charset=utf-8',
				'cache-control': 'public, max-age=3600'
			}
		}
	);
