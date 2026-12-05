import { fail, redirect } from '@sveltejs/kit';
import { styleLook, THEMES } from '$lib/themes/catalog';
import { isStarter, isTheme, siteStarted, startSite, STARTERS } from '$lib/server/start';
import type { Actions, PageServerLoad } from './$types';

/**
 * "Start from…": the site's first run, for whoever made the first account. They
 * name the site, pick a starter and a design, and land in the admin with pages
 * to write over. Once the site has a page, this sends them to the admin instead.
 */
export const load: PageServerLoad = async ({ locals }) => {
	if (locals.aphexAuth?.type !== 'session') redirect(303, '/admin/login');
	if (await siteStarted(locals)) redirect(303, '/admin');
	return {
		starters: STARTERS,
		themes: THEMES.map((theme) => ({
			id: theme.id,
			name: theme.name,
			for: theme.for,
			look: styleLook(theme, theme.presets[0]?.id ?? '')
		}))
	};
};

export const actions: Actions = {
	default: async ({ locals, request }) => {
		if (locals.aphexAuth?.type !== 'session') redirect(303, '/admin/login');
		if (await siteStarted(locals)) redirect(303, '/admin');
		const form = await request.formData();
		const name = String(form.get('name') ?? '').trim();
		const starter = form.get('starter');
		const theme = form.get('theme');
		if (!name) return fail(400, { error: 'Give your site a name. You can change it later.', name });
		if (name.length > 80)
			return fail(400, {
				error: 'That name is long for a site. Keep it under 80 characters.',
				name
			});
		if (!isStarter(starter) || !isTheme(theme))
			return fail(400, { error: 'Pick a starter and a design.', name });
		try {
			await startSite(locals, { name, starter, theme });
		} catch (cause) {
			console.error('[start] Could not make the site:', cause);
			return fail(500, {
				error:
					'The site couldn’t be made. Try again; if it keeps failing, the server log says why.',
				name
			});
		}
		redirect(303, '/admin?docType=page');
	}
};
