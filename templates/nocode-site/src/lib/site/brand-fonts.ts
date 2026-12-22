import { isFontName } from '$lib/themes/fonts';
import { WEIGHTS } from '$lib/themes/look';

/**
 * The company's own fonts: files uploaded to the site's media, named under Site
 * settings → Brand → Fonts. A look's heading or text font that names one of them
 * is drawn from the file instead of fonts.bunny.net.
 *
 * Written into a <style> element, so every part is checked: the family must be a
 * plain name, the weight one of the list, and the URL one of ours (the media
 * route, or https) with nothing that could close the `url()`.
 */

export interface BrandFont {
	family?: string | null;
	weight?: string | null;
	italic?: boolean | null;
	file?: { asset?: { url?: string | null } | null } | null;
}

const SAFE_URL = /^(https:\/\/|\/)[^\s'"()\\<>;{}]+$/;

const FORMATS: Record<string, string> = {
	woff2: 'woff2',
	woff: 'woff',
	otf: 'opentype',
	ttf: 'truetype'
};

function fonts(value: unknown): BrandFont[] {
	return Array.isArray(value) ? (value as BrandFont[]) : [];
}

/** The families a site uploaded (only those with a file that can be served). */
export function uploadedFamilies(value: unknown): string[] {
	return fonts(value)
		.filter((font) => isFontName(font.family) && SAFE_URL.test(font.file?.asset?.url ?? ''))
		.map((font) => String(font.family).trim());
}

/** @font-face rules for the site's uploaded fonts; empty when there are none. */
export function fontFaceCss(value: unknown): string {
	const rules: string[] = [];
	for (const font of fonts(value)) {
		const url = font.file?.asset?.url ?? '';
		if (!isFontName(font.family) || !SAFE_URL.test(url)) continue;
		const weight = WEIGHTS.includes(font.weight as (typeof WEIGHTS)[number]) ? font.weight : '400';
		const extension = url.split('?')[0].split('.').pop()?.toLowerCase() ?? '';
		const format = FORMATS[extension];
		rules.push(
			`@font-face{font-family:"${String(font.family).trim()}";src:url("${url}")${format ? ` format("${format}")` : ''};font-weight:${weight};font-style:${font.italic ? 'italic' : 'normal'};font-display:swap}`
		);
	}
	return rules.join('\n');
}
