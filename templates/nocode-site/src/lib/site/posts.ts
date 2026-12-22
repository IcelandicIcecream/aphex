import { stegaClean } from '@aphexcms/visual-editing';
import type { Language } from '$lib/themes/i18n';

/**
 * Small things every view of a post needs: its date in the site's language and
 * how long it takes to read. Browser-safe: preview recomputes them as the owner types.
 */

/** “17 November 2026”, “2026年11月17日”: the site's language's own way. */
export function formatPostDate(date: unknown, language: Language): string | undefined {
	const value = typeof date === 'string' ? stegaClean(date) : undefined;
	if (!value || !/^\d{4}-\d{2}-\d{2}/.test(value)) return undefined;
	const parsed = new Date(`${value.slice(0, 10)}T12:00:00Z`);
	if (Number.isNaN(parsed.getTime())) return undefined;
	return new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(parsed);
}

/**
 * The day a post was last republished, when that's a day or more after the date it
 * says it was written: shown as "Updated …". A same-day fix isn't an update.
 */
export function updatedDate(
	date: unknown,
	modified: string | null | undefined
): string | undefined {
	const written = isoDate(date);
	const changed = modified ? modified.slice(0, 10) : undefined;
	return written && changed && /^\d{4}-\d{2}-\d{2}$/.test(changed) && changed > written
		? changed
		: undefined;
}

/** The `YYYY-MM-DD` of a date, for `<time datetime>` and structured data. */
export function isoDate(date: unknown): string | undefined {
	const value = typeof date === 'string' ? stegaClean(date) : undefined;
	return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined;
}

/** The body's text, for reading time and a summary when there's none. */
export function bodyText(body: unknown): string {
	if (!Array.isArray(body)) return '';
	const parts: string[] = [];
	for (const block of body) {
		// A callout's words are read too.
		if (block?._type === 'postCallout') {
			parts.push([block.title, block.text].filter((text) => typeof text === 'string').join('\n'));
			continue;
		}
		if (block?._type !== 'block' || !Array.isArray(block.children)) continue;
		parts.push(
			block.children
				.map((child: { text?: unknown }) => (typeof child.text === 'string' ? child.text : ''))
				.join('')
		);
	}
	return stegaClean(parts.join('\n'));
}

/**
 * Minutes to read, at least one. Words at 220 a minute; Chinese, Japanese and
 * Korean have no spaces between words, so their characters count at 500.
 */
export function readingMinutes(body: unknown): number {
	const text = bodyText(body);
	const wide = (text.match(/[぀-ヿ㐀-鿿가-힯]/g) ?? []).length;
	const words = text
		.replace(/[぀-ヿ㐀-鿿가-힯]/g, ' ')
		.split(/\s+/)
		.filter(Boolean).length;
	return Math.max(1, Math.round(words / 220 + wide / 500));
}

export interface PostHeading {
	/** The block's key, so the body can give the heading its id. */
	key: string;
	/** The id it's linked by: `#what-changed`. */
	id: string;
	text: string;
	level: 2 | 3;
}

/**
 * A post's headings (h2 and h3), for its contents list: each with an id from its
 * words, made unique (a second "Notes" is `notes-2`).
 */
export function postHeadings(body: unknown): PostHeading[] {
	if (!Array.isArray(body)) return [];
	const seen = new Map<string, number>();
	const found: PostHeading[] = [];
	for (const block of body) {
		const style = stegaClean(block?.style ?? '');
		if (
			block?._type !== 'block' ||
			(style !== 'h2' && style !== 'h3') ||
			typeof block._key !== 'string'
		)
			continue;
		const text = stegaClean(
			(Array.isArray(block.children) ? block.children : [])
				.map((child: { text?: unknown }) => (typeof child.text === 'string' ? child.text : ''))
				.join('')
		).trim();
		if (!text) continue;
		const base =
			text
				.toLowerCase()
				.normalize('NFKD')
				.replace(/[\u0300-\u036f]/g, '')
				.replace(/[^\p{L}\p{N}]+/gu, '-')
				.replace(/^-+|-+$/g, '')
				.slice(0, 60) || 'section';
		const count = (seen.get(base) ?? 0) + 1;
		seen.set(base, count);
		found.push({
			key: block._key,
			id: count === 1 ? base : `${base}-${count}`,
			text,
			level: style === 'h2' ? 2 : 3
		});
	}
	return found;
}
