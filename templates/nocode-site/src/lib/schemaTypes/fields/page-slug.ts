/**
 * Which slugs a page may have.
 *
 * A page is served at `/<slug>`, and `home` at `/`. Some first path segments never
 * reach the page route: Aphex serves `/api`, `/media`, `/admin` and `/mcp`; the site
 * has `/start` (its first run), `/healthz` and `/uploads`; and `/blog` is the blog
 * (its first address, which redirects once the owner picks another). A page with
 * one of those slugs would save fine and then 404, so refuse it while the editor
 * can still fix it.
 *
 * One segment for now (`about`, not `services/plumbing`).
 */
export const RESERVED_PAGE_SLUGS = [
	'api',
	'media',
	'admin',
	'mcp',
	'start',
	'healthz',
	'uploads',
	'blog'
];

const FORMAT = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** An error message, or `true` when the slug is fine. */
export function checkPageSlug(value: unknown): true | string {
	if (typeof value !== 'string' || value === '') return true; // `required` reports empty
	if (!FORMAT.test(value))
		return 'Use lowercase letters, numbers and single dashes, like “our-services”.';
	if (RESERVED_PAGE_SLUGS.includes(value))
		return `“${value}” is used by the site itself. Pick another.`;
	return true;
}

/** The path a page is served at. */
export function pagePath(slug: string): string {
	return slug === 'home' ? '/' : `/${slug}`;
}

/** The blog's address when the owner hasn't picked one. */
export const DEFAULT_BLOG_SLUG = 'blog';

/**
 * Which addresses the blog may have (Site settings → Blog): one word, as a page's
 * slug, but not one the site keeps for itself. `blog` is fine: it's the default.
 */
export function checkBlogSlug(value: unknown): true | string {
	if (typeof value !== 'string' || value === '') return true;
	if (!FORMAT.test(value)) return 'Use lowercase letters, numbers and single dashes, like “news”.';
	if (value !== DEFAULT_BLOG_SLUG && RESERVED_PAGE_SLUGS.includes(value))
		return `“${value}” is used by the site itself. Pick another.`;
	return true;
}

/** The blog's slug from site settings: theirs if it's a good one, else `blog`. */
export function blogSlugOf(value: unknown): string {
	return typeof value === 'string' && value !== '' && checkBlogSlug(value) === true
		? value
		: DEFAULT_BLOG_SLUG;
}
