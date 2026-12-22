/**
 * Simple English pluralization.
 * Handles common patterns: y→ies, s/sh/ch/x/z→es, otherwise appends s.
 */
export function pluralize(word: string): string {
	if (!word) return word;

	if (/[sxz]$/i.test(word) || /[sc]h$/i.test(word)) {
		return word + 'es';
	}

	if (/[^aeiou]y$/i.test(word)) {
		return word.slice(0, -1) + 'ies';
	}

	return word + 's';
}

/**
 * A document type's title made plural for a list ("Page" → "Pages"). A title that
 * already ends in "s" is taken as plural and kept: types moved from Sanity are often
 * titled "Pages" or "Artists", which `pluralize` would make "Pageses".
 */
export function pluralTitle(title: string): string {
	return /s$/i.test(title) ? title : pluralize(title);
}
