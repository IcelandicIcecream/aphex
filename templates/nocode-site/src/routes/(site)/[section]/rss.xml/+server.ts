import { error } from '@sveltejs/kit';
import { siteContext } from '@aphexcms/cms-core/server';
import { blogSlugOf } from '$lib/schemaTypes/fields/page-slug';
import { rss } from '$lib/server/feeds';
import { orRedirect } from '$lib/server/redirects';
import type { RequestHandler } from './$types';

/**
 * The blog's RSS feed, `rss.xml` under the blog's address (`/blog/rss.xml`): its
 * newest twenty posts. After the blog moves, the old feed's address redirects.
 */
export const GET: RequestHandler = async ({ locals, params, url }) =>
	orRedirect(locals, url, async () => {
		const { context } = await siteContext(locals);
		const settings = await locals.aphexCMS.localAPI.collections.siteSettings.get(context, {
			public: true
		});
		if (params.section !== blogSlugOf(settings?.blogPath)) error(404, 'Not found');
		return new Response(await rss(locals, url.origin), {
			headers: {
				'content-type': 'application/rss+xml; charset=utf-8',
				'cache-control': 'public, max-age=900'
			}
		});
	});
