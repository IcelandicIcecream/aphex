import { error, redirect } from '@sveltejs/kit';
import { loadSiteFrame } from '$lib/server/site';
import { siteStarted } from '$lib/server/start';
import { textDirection } from '$lib/themes/i18n';
import type { LayoutServerLoad } from './$types';

/**
 * Every page of the site: the settings, look and page index the frame and links need.
 *
 * Before anyone has made the first account there's nothing to show, so the site
 * opens on sign-up. Before the owner has picked how to start, they go to "Start
 * from…" and visitors get a short "coming soon".
 */
export const load: LayoutServerLoad = async ({ locals, url, setHeaders }) => {
	const signedIn = locals.aphexAuth?.type === 'session';
	if (!(await siteStarted(locals))) {
		if (signedIn) redirect(303, '/start');
		const claimed = (await locals.aphexCMS.databaseAdapter.findAllOrganizations()).length > 0;
		if (!claimed) redirect(303, '/admin/login?mode=signup');
		error(503, 'This site is on its way.');
	}

	const frame = await loadSiteFrame(locals);
	locals.siteLanguage = { lang: frame.language, dir: textDirection(frame.language) };
	// The owner bar and drafts are for the signed-in person only, so neither page is
	// kept by a shared cache.
	setHeaders({
		'cache-control':
			frame.preview || signedIn ? 'private, no-store' : 'public, max-age=0, must-revalidate'
	});
	return { ...frame, origin: url.origin, signedIn };
};
