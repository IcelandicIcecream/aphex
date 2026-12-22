/**
 * Reading a few facts from another site's HTML (server/link-preview.ts): its meta
 * tags and links. No parser library: each pattern is read defensively, and a page
 * that doesn't match just yields less, never an error.
 */

/** HTML entities that matter in visible text. */
function decode(value: string): string {
	return value
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&apos;|&rsquo;|&#8217;/g, '’')
		.replace(/&lsquo;|&#8216;/g, '‘')
		.replace(/&ldquo;|&#8220;/g, '“')
		.replace(/&rdquo;|&#8221;/g, '”')
		.replace(/&ndash;|&#8211;/g, '–')
		.replace(/&mdash;|&#8212;/g, '—')
		.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
		.replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

export const clean = (value: string) =>
	decode(value.replace(/<[^>]*>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim();

/** An attribute's value from one tag's source. */
export function attr(tag: string, name: string): string | undefined {
	const match = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
	const value = match ? (match[2] ?? match[3] ?? match[4]) : undefined;
	return value === undefined ? undefined : decode(value).trim();
}

/** Every opening tag of a kind, as source text. */
export function tags(html: string, name: string): string[] {
	return html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
}

/** A meta tag's content, by name or property. */
export function meta(html: string, key: string): string | undefined {
	for (const tag of tags(html, 'meta')) {
		const name = (attr(tag, 'name') ?? attr(tag, 'property') ?? '').toLowerCase();
		if (name === key) return attr(tag, 'content') || undefined;
	}
	return undefined;
}
