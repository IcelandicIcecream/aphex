import { error } from '@sveltejs/kit';
import { loadBlog, loadPost, loadSitePage } from '$lib/server/site';
import { orRedirect } from '$lib/server/redirects';
import { blogPath } from '$lib/site/resolve';
import type { PageServerLoad } from './$types';

/**
 * Every address of a site but its menus and machine files:
 *
 * - the blog, at `/blog` or the address picked in Site settings → Blog: newest
 *   first, twelve to a page (`?page=2`), or one category's (`?category=recipes`)
 * - a post, under the blog's address (`/blog/<slug>`)
 * - a page, by its slug (`/` is the page with slug `home`)
 *
 * One route, since the blog's address is the owner's to choose. Anything not found
 * goes on to its redirect, when one leads somewhere (src/lib/server/redirects.ts).
 */
export const load: PageServerLoad = async ({ locals, params, parent, url }) => {
	const { pages } = await parent();
	return orRedirect(locals, url, async () => {
		const blog = blogPath(pages).slice(1);
		const [first, second, ...rest] = params.path.replace(/\/+$/, '').split('/');
		if (first === blog && rest.length === 0) {
			if (second === undefined) {
				const raw = url.searchParams.get('page');
				const page = raw === null ? 1 : Number(raw);
				if (!Number.isInteger(page) || page < 1) error(404, 'Not found');
				return {
					kind: 'blog' as const,
					blog: await loadBlog(locals, { page, category: url.searchParams.get('category') })
				};
			}
			return { kind: 'post' as const, ...(await loadPost(locals, pages, second)) };
		}
		return { kind: 'page' as const, page: await loadSitePage(locals, pages, params.path) };
	});
};
