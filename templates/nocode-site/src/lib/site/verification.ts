// Site-ownership codes for search engines (Google Search Console, Bing Webmaster
// Tools) and SEO tools (Ahrefs), pasted into Site settings › Search engines and rendered as <meta> tags.

/**
 * The code itself, from what the owner pasted: the code, or the whole tag Google or
 * Bing gave them (`<meta name="google-site-verification" content="…" />`). Null when
 * it isn't one, so nothing odd ever reaches the page's <head>.
 */
export function verificationCode(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const pasted = value.trim();
	if (!pasted) return null;
	const code = /content\s*=\s*["']([^"']+)["']/i.exec(pasted)?.[1] ?? pasted;
	return /^[A-Za-z0-9_-]{8,128}$/.test(code.trim()) ? code.trim() : null;
}
