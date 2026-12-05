import { redirect } from '@sveltejs/kit';
import { siteContext } from '@aphexcms/cms-core/server';
import { letterIcon } from '$lib/site/favicon';
import { resolveLook } from '$lib/themes/catalog';
import { fixContrast } from '$lib/themes/look';
import type { RequestHandler } from './$types';

/** The site's own icon when it has uploaded one; else its initial on its accent colour (lib/site/favicon.ts). */
export const GET: RequestHandler = async ({ locals }) => {
	const site = await siteContext(locals);
	const settings = await locals.aphexCMS.localAPI.collections.siteSettings.get(
		{ ...site.context, perspective: 'published' },
		{ public: true }
	);
	// The settings as the renderer reads them (lib/server/site.ts does the same).
	const { id: _id, _meta, ...frame } = settings;
	await locals.aphexCMS.assetService.injectAssetUrls(site.organization.id, frame);
	const uploaded = frame.favicon?.asset?.url;
	if (uploaded) redirect(302, uploaded);
	return new Response(letterIcon(frame.name, fixContrast(resolveLook(frame))), {
		headers: {
			'content-type': 'image/svg+xml; charset=utf-8',
			'cache-control': 'public, max-age=3600'
		}
	});
};
