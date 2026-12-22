// The address search engines should file a page under: the one it was served
// at (on an owner's domain that's www.<domain>; every other address of the site
// 301s there), with only the query that picks different content. Tracking tags
// (utm_*, fbclid) and anything else would otherwise split one page into many.

/** Query keys that change what a page shows: the blog's page and category. */
const CONTENT_KEYS = ['page', 'category'];

export function canonicalUrl(url: URL): string {
	const kept = new URLSearchParams();
	for (const key of CONTENT_KEYS) {
		const value = url.searchParams.get(key);
		// The blog's first page is the blog itself.
		if (value && !(key === 'page' && value === '1')) kept.set(key, value);
	}
	const query = kept.toString();
	return `${url.origin}${url.pathname}${query ? `?${query}` : ''}`;
}
