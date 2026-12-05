import { isHttpError, redirect } from '@sveltejs/kit';
import { siteContext } from '@aphexcms/cms-core/server';
import { findRedirect } from '@aphexcms/plugin-redirects';

/**
 * Runs a site load, and when it finds nothing (a 404), sends the visitor on to
 * where that address now leads, if a redirect says (@aphexcms/plugin-redirects:
 * a page or post whose slug changed, or one an editor added). Otherwise the 404
 * stands. Only a 404 asks, so a live page never pays for the lookup.
 */
export async function orRedirect<T>(
	locals: App.Locals,
	url: URL,
	load: () => Promise<T>
): Promise<T> {
	try {
		return await load();
	} catch (cause) {
		if (!isHttpError(cause) || cause.status !== 404) throw cause;
		const target = await redirectFor(locals, url.pathname);
		if (target) redirect(301, `${target}${url.search}`);
		throw cause;
	}
}

async function redirectFor(locals: App.Locals, path: string): Promise<string | null> {
	const site = await siteContext(locals).catch(() => null);
	if (!site) return null;
	return findRedirect(locals.aphexCMS.databaseAdapter, site.organization.id, path).catch(
		() => null
	);
}
