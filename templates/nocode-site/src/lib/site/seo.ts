// What a page says about itself when its SEO fields are empty, which for most owners
// is always: a sentence from its own blocks and its first photo. The site's meta
// tags (PageView) and the admin's search preview and Generate button (plugins.ts)
// both read these, so the preview shows what Google gets.

import { isVideoHero } from './hero-media';

type Doc = Record<string, unknown>;

/** Block fields that hold a page's own words, in the order worth quoting. */
const TEXT_FIELDS = ['subheading', 'intro', 'description', 'body', 'text'];
/** Google shows about this many characters of a description. */
const MAX = 155;

/** The plain text of a string or a Portable Text array. */
function plain(value: unknown): string {
	if (typeof value === 'string') return value;
	if (!Array.isArray(value)) return '';
	return value
		.map((block) =>
			Array.isArray((block as Doc)?.children)
				? ((block as Doc).children as Doc[])
						.map((child) => (typeof child.text === 'string' ? child.text : ''))
						.join('')
				: ''
		)
		.join(' ');
}

/** Cut to a description's length at a word, with an ellipsis when cut. */
function clip(text: string): string {
	const clean = text.replace(/\s+/g, ' ').trim();
	if (clean.length <= MAX) return clean;
	const cut = clean.slice(0, MAX);
	return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), MAX - 20)).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** The first sentence or two the page says about itself, sized for Google. Empty when it says nothing. */
export function pageSummary(blocks: unknown): string {
	if (!Array.isArray(blocks)) return '';
	for (const block of blocks as Doc[]) {
		for (const field of TEXT_FIELDS) {
			const text = plain(block?.[field]).trim();
			// A line or two of real words, not a label.
			if (text.length >= 40) return clip(text);
		}
	}
	return '';
}

/** The first photo on the page (an image value, `{ asset }`), for link previews. */
export function pageImage(blocks: unknown): Doc | null {
	const seen = new Set<unknown>();
	const find = (value: unknown): Doc | null => {
		if (!value || typeof value !== 'object' || seen.has(value)) return null;
		seen.add(value);
		if (Array.isArray(value)) {
			for (const item of value) {
				const found = find(item);
				if (found) return found;
			}
			return null;
		}
		const doc = value as Doc;
		const asset = doc.asset as Doc | undefined;
		// A file (a hero's video, a font) has an asset too, but isn't a picture.
		if (asset && (asset._ref || asset.url)) return doc._type === 'file' ? null : doc;
		for (const [key, child] of Object.entries(value)) {
			if (key.startsWith('_') || key === 'video') continue;
			// A video hero's image field is hidden, and what's left in it isn't shown; its still is.
			if (key === 'image' && doc._type === 'hero' && isVideoHero(doc)) continue;
			const found = find(child);
			if (found) return found;
		}
		return null;
	};
	return find(blocks);
}
