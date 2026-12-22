// A link's preview, for a post's link card (postBookmark): the page's title,
// summary, site name, share picture and icon, as its own tags give them (Open
// Graph first, then Twitter's, then the plain ones). Fetched with core's SSRF guard.
import { attr, clean, meta, tags } from './html';

export type LinkPreview = {
	url: string;
	title?: string;
	description?: string;
	publisher?: string;
	thumbnail?: string;
	icon?: string;
};

const PAGE_BYTES = 1024 * 1024;
const DESCRIPTION_LENGTH = 300;

/** `example.com/menu` → `https://example.com/menu`; undefined for anything not a web address. */
export function webAddress(input: string): string | undefined {
	const text = input.trim();
	if (!text) return undefined;
	try {
		const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
		return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.')
			? url.href
			: undefined;
	} catch {
		return undefined;
	}
}

/** A page's address for something on it, or undefined when it isn't a web address. */
function absolute(href: string | undefined, base: string): string | undefined {
	if (!href) return undefined;
	try {
		const url = new URL(href, base);
		return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : undefined;
	} catch {
		return undefined;
	}
}

const shorten = (text: string) =>
	text.length <= DESCRIPTION_LENGTH
		? text
		: `${text.slice(0, DESCRIPTION_LENGTH).replace(/\s+\S*$/, '')}…`;

/** The biggest icon the page names: an Apple touch icon, else its favicon. */
function iconOf(html: string, base: string): string | undefined {
	const links = tags(html, 'link').map((tag) => ({
		rel: (attr(tag, 'rel') ?? '').toLowerCase().split(/\s+/),
		href: attr(tag, 'href')
	}));
	const pick = (rel: string) => links.find((link) => link.rel.includes(rel) && link.href)?.href;
	return absolute(pick('apple-touch-icon') ?? pick('icon'), base);
}

export function readLinkPreview(url: string, html: string): LinkPreview {
	const text = (value: string | undefined) => (value ? clean(value) || undefined : undefined);
	const title =
		text(meta(html, 'og:title')) ??
		text(meta(html, 'twitter:title')) ??
		text(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]);
	const description =
		text(meta(html, 'og:description')) ??
		text(meta(html, 'description')) ??
		text(meta(html, 'twitter:description'));
	const host = new URL(url).hostname.replace(/^www\./, '');
	return {
		url,
		title,
		description: description && shorten(description),
		publisher: text(meta(html, 'og:site_name')) ?? host,
		thumbnail: absolute(
			meta(html, 'og:image') ?? meta(html, 'og:image:url') ?? meta(html, 'twitter:image'),
			url
		),
		icon: iconOf(html, url)
	};
}

export async function fetchLinkPreview(input: string): Promise<LinkPreview> {
	const url = webAddress(input);
	if (!url) throw new Error('That isn’t a web address.');
	const { fetchRemoteFile } = await import('@aphexcms/cms-core/server');
	const page = await fetchRemoteFile(url, { maxBytes: PAGE_BYTES });
	if (page.contentType && !/html/.test(page.contentType))
		throw new Error('That link is a file, not a web page.');
	return readLinkPreview(url, page.buffer.toString('utf8'));
}
