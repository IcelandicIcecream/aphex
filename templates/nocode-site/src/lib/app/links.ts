// Where the app's entry points lead. The dashboard is home: signing in, finishing
// setup and "Open your site" all land there, not on the admin's content list.
export const DASHBOARD = '/admin?view=plugin:dashboard';
export const WELCOME = '/welcome';
export const SIGN_IN = `/admin/login?callbackUrl=${encodeURIComponent(DASHBOARD)}`;
/** Making an account: /start, in the welcome flow's look (src/routes/(app)/start). */
export const SIGN_UP = '/start';
/** The Plan screen (src/lib/app/Plan.svelte): usage, upgrade, billing. */
export const PLAN = '/admin?view=plugin:plan';
/** The site's own domain (src/lib/app/Domain.svelte). */
export const DOMAIN = '/admin?view=plugin:domain';

/**
 * What `tool.openDocument` takes to land on a field: the top-level field, and the
 * rest of a path as `objectPath` (`blocks[2].heading` → `blocks`, `[2].heading`),
 * which opens the block and focuses inside it. Built as a value, not written in
 * the call, so a core that only knows `field` still takes it.
 */
export function focusAt(path: string, objectPath?: string): { field: string; objectPath?: string } {
	const [, field = path, rest = ''] = /^([^.[]+)(.*)$/.exec(path) ?? [];
	const inner = objectPath ?? (rest || undefined);
	return inner ? { field, objectPath: inner } : { field };
}
