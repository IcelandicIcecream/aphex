// GET ?url=: a link's title, summary and picture, for a post's link card
// (app/LinkPreviewInput.svelte). For people who edit the site.
import { error, json } from '@sveltejs/kit';
import { hasCapability } from '@aphexcms/cms-core';
import { fetchLinkPreview } from '$lib/server/link-preview';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ locals, url }) => {
	const auth = locals.aphexAuth;
	if (!auth || auth.type !== 'session') error(401, 'Sign in to add a link.');
	if (!hasCapability(auth, 'document.update'))
		error(403, 'Only people who edit the site can add a link.');
	const address = url.searchParams.get('url') ?? '';
	try {
		return json(await fetchLinkPreview(address));
	} catch (err) {
		const message =
			err instanceof Error && /web address|not a web page/.test(err.message)
				? err.message
				: 'We couldn’t open that page.';
		error(422, message);
	}
};
