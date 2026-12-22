import type { PageServerLoad } from './$types';
import { siteContext } from '@aphexcms/cms-core/server';

// Reading your content: the Local API.
// ------------------------------------
// `locals.aphexCMS.localAPI` is the same typed, in-process API the admin uses —
// available on every server load, no HTTP round-trip. Here we list published
// `page` documents (defined in src/lib/schemaTypes/page.ts) and hand them to the
// component below. Query your own collections the same way once you add them.
export const load: PageServerLoad = async ({ locals }) => {
	// `siteContext` picks the organization the site shows: the oldest, the one it was
	// set up with (or the tenant, if you add tenants later). Its context reads published
	// content, or drafts during a preview. Before the first sign-up there is none.
	const site = await siteContext(locals).catch(() => null);
	if (!site) return { pages: [] };
	const { organization: org, context } = site;

	// `public: true` strips organizationId/createdBy/updatedBy/publishedHash
	// from each document's `_meta` before it leaves this call. Whatever this
	// load() returns gets serialized straight into the page's hydration
	// payload for every visitor (and crawler) to read in page source — set
	// this on any read used to render a public-facing page.
	const { docs } = await locals.aphexCMS.localAPI.collections.page.find(context, {
		limit: 20,
		sort: ['-updatedAt'],
		public: true
	});

	// Expand asset references to real URLs, so the row thumbnails have something to
	// render. Without this an image field is just `{ asset: { _ref } }` and every
	// image comes out blank, with no error to explain why.
	for (const page of docs) {
		await locals.aphexCMS.assetService.injectAssetUrls(org.id, page);
	}

	return { pages: docs };
};
