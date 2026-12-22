import type { ParamMatcher } from '@sveltejs/kit';

/**
 * Keeps the site catch-all off the paths Aphex serves itself.
 *
 * Core answers `/api`, `/media`, `/mcp` and the OAuth `.well-known` documents from
 * its hook only when no route of ours matched the request. A bare `[...path]`
 * matches everything, so without this the site page would swallow the API and every
 * image. `/start` is the first run's own page. The blog is served here, since its
 * address is the owner's.
 */
export const match: ParamMatcher = (path) =>
	!/^(api|media|admin|mcp|start|healthz|uploads|\.well-known)(\/|$)/.test(path);
