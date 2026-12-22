/**
 * Custom CSS for one element: a block, or a container inside a custom section.
 * Stored as plain CSS, written by an owner or a model; drawn wrapped in a
 * selector for that element alone, using native nesting:
 *
 *   [data-css="k3f9"] { padding: 2rem; & .s-card { border-radius: 2rem } }
 *
 * The wrapper is the whole of the scoping, so it must be impossible to step out
 * of. `cssProblem` refuses anything that could: an unbalanced `}` (closes the
 * wrapper and writes page-wide rules), `<` (closes the <style> element), at-rules
 * that act on the whole document or load things (@import, @font-face, @charset,
 * @namespace, @layer, @property, @page), and any url() that isn't the site's own
 * (a path from its root). Comments are removed first, so they can't hide any of
 * it. Schema validation and the renderer use the same check: the API is reachable
 * without the admin, so nothing stored is trusted.
 */

const MAX = 8000;

const BANNED_AT_RULES =
	/@(import|font-face|charset|namespace|layer|property|page|counter-style|font-feature-values)\b/i;

function stripComments(css: string): string {
	return css.replace(/\/\*[\s\S]*?(\*\/|$)/g, '');
}

/** Why `css` can't be used, or null when it can. */
export function cssProblem(css: string): string | null {
	if (css.length > MAX) return `Keep custom CSS under ${MAX.toLocaleString('en')} characters.`;
	if (css.includes('<')) return 'Custom CSS can’t contain “<”.';
	const body = stripComments(css);
	if (body.includes('\\')) return 'Custom CSS can’t contain backslashes.';
	if (BANNED_AT_RULES.test(body))
		return 'That @-rule isn’t allowed here. Fonts go under Brand → Fonts.';
	// Nothing may name another origin: no `//` anywhere (https://, protocol-relative,
	// inside image-set("…") too), and every url() is a path from the site's root.
	if (body.includes('//'))
		return 'Custom CSS can only use this site’s own files, like url(/media/…).';
	const urls = body.match(/url\(/gi)?.length ?? 0;
	const local = [...body.matchAll(/url\(\s*(['"]?)\/[^'"()\s]*\1\s*\)/gi)].length;
	if (urls !== local) return 'url() may only point at this site’s own files, like url(/media/…).';
	if (/\bsrc\(/i.test(body)) return 'src() isn’t allowed in custom CSS.';
	if (/expression\s*\(|javascript:|behavior\s*:|-moz-binding/i.test(body))
		return 'That isn’t allowed in custom CSS.';
	// Braces must balance and never close more than they opened, outside strings.
	let depth = 0;
	let quote: string | null = null;
	for (const char of body) {
		if (quote) {
			if (char === quote) quote = null;
			continue;
		}
		if (char === '"' || char === "'") quote = char;
		else if (char === '{') depth++;
		else if (char === '}') {
			depth--;
			if (depth < 0) return 'There’s a “}” without its “{”.';
		}
	}
	if (quote) return 'There’s a quote that isn’t closed.';
	if (depth !== 0) return 'There’s a “{” without its “}”.';
	return null;
}

/** A key safe to put in an attribute selector. */
export function cssKey(key: unknown): string | null {
	return typeof key === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(key) ? key : null;
}

/** The rule to write for one element, or '' when there's nothing usable. */
export function scopedCss(key: unknown, css: unknown): string {
	const safeKey = cssKey(key);
	if (!safeKey || typeof css !== 'string' || css.trim() === '' || cssProblem(css)) return '';
	return `[data-css="${safeKey}"]{${stripComments(css)}}`;
}
