import { redirect, type Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { building } from '$app/environment';
import { cmsLogger } from '@aphexcms/cms-core';
import { createCMSHook } from '@aphexcms/cms-core/server';
import cmsConfig, { bootstrapPolicy } from '../aphex.config';
import { siteStarted } from '$lib/server/start';

const aphexHook = createCMSHook(cmsConfig);

/**
 * The bootstrap policy's startup step, once: `claimCode()` makes the code and prints
 * it to the log. The other policies have none.
 */
let bootstrapPrepared = false;
const bootstrap: Handle = async ({ event, resolve }) => {
	if (!building && !bootstrapPrepared) {
		bootstrapPrepared = true;
		try {
			await bootstrapPolicy.prepare?.(event.locals.aphexCMS.databaseAdapter);
		} catch (error) {
			// A missing code only means nobody can claim the site yet: the safe way to fail.
			cmsLogger.error('[Bootstrap]', 'Failed to prepare bootstrap policy:', error);
		}
	}
	return resolve(event);
};

/** The account pages, which work before the site has been started. */
const ACCOUNT_PAGES = [
	'/admin/login',
	'/admin/reset-password',
	'/admin/two-factor',
	'/admin/invite/'
];

/**
 * A site nobody has started yet opens on "Start from…" for whoever signs in, rather
 * than an empty admin. Once it has a page this is one cached boolean.
 */
const start: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;
	if (
		event.request.method === 'GET' &&
		/^\/admin(\/|$)/.test(path) &&
		!ACCOUNT_PAGES.some((page) => path.startsWith(page)) &&
		event.locals.aphexAuth?.type === 'session' &&
		!(await siteStarted(event.locals))
	) {
		redirect(303, '/start');
	}
	return resolve(event);
};

/** The site's language on <html>, set by the site's layout load. */
const language: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) => {
			const site = event.locals.siteLanguage;
			return site
				? html.replace(/<html lang="[^"]*"/, `<html lang="${site.lang}" dir="${site.dir}"`)
				: html;
		}
	});

export const handle = sequence(aphexHook, bootstrap, start, language);
