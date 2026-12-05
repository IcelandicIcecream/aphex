import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { siteContext } from '@aphexcms/cms-core/server';

/**
 * One page, looked up by its slug — the route the `slug` field on the `page`
 * schema exists to feed, and what `previewUrl` opens from the studio.
 *
 * `slug` is stored as a bare string ("about"), not Sanity's `{ current }`, so it
 * filters directly.
 */
export const load: PageServerLoad = async ({ locals, params }) => {
	// The organization the site shows, and a context that reads its published content
	// (or drafts, in a preview from the studio). No organization yet is a 404.
	const { organization: org, context } = await siteContext(locals);

	const { docs } = await locals.aphexCMS.localAPI.collections.page.find(context, {
		where: { slug: { equals: params.slug } },
		limit: 1,
		// Strips organizationId/createdBy/updatedBy/publishedHash before this
		// reaches the hydration payload. Required on every public-facing read.
		public: true
	});

	const page = docs[0];
	if (!page) throw error(404, 'Not found');

	// An image field stores only a reference — `{ asset: { _ref } }`. This expands
	// every one of them in place (cover image, inline blocks in the rich text) so
	// the component can read a real URL. Without it images silently render nothing,
	// because there is no URL to render.
	await locals.aphexCMS.assetService.injectAssetUrls(org.id, page);

	return { page };
};
