/**
 * A style object (schemaTypes/layout/style.ts) as attributes for site.css. Every
 * value is checked against its closed list or clamped, so nothing stored reaches
 * a style attribute as written; the only free text, custom CSS, goes through
 * site/scoped-css.ts.
 */

/** How a thing comes in as it scrolls into view (style.ts, enterField). */
export const ENTERS = ['none', 'rise', 'left', 'right', 'grow'] as const;

export type StyleValue = Record<string, unknown> | null | undefined;

const ROLE: Record<string, string> = {
	bg: 'var(--brand-bg)',
	surface: 'var(--brand-surface)',
	accent: 'var(--brand-accent)',
	accentLight: 'color-mix(in srgb, var(--brand-accent) 55%, white)',
	accentDark: 'color-mix(in srgb, var(--brand-accent) 70%, black)',
	accent2: 'var(--brand-accent2)',
	inverse: 'var(--brand-inverse)'
};

export const oneOf = <T extends string>(value: unknown, list: readonly T[], fallback: T): T =>
	list.includes(value as T) ? (value as T) : fallback;

export const clamp = (value: unknown, min: number, max: number, fallback: number) =>
	typeof value === 'number' && Number.isFinite(value)
		? Math.min(max, Math.max(min, Math.round(value)))
		: fallback;

export interface Ground {
	/** data-* attributes and class names for the element. */
	attrs: Record<string, string | undefined>;
	/** Custom properties for its style attribute. */
	vars: string;
	/** A section tone to apply (s-tone + data-tone), or null. */
	tone: string | null;
	/** Whether a background photo (or video) is drawn behind the contents. */
	photo: boolean;
	/** The background video's address, played over the photo. */
	video?: string;
	scrim: string | null;
}

/** Grain's strength when none is set: felt more than seen (style.ts, grainStrength). */
export const GRAIN_DEFAULT = 30;

/**
 * The noise layer at a strength from 5 to 100: the noise's opacity rises with it, to
 * about a third at 100. Drawn per element, so each section can have its own.
 */
export function grainLayer(strength: number): string {
	const slope = (0.02 + (strength / 100) * 0.53).toFixed(3);
	const offset = (-(0.02 + (strength / 100) * 0.53) / 3).toFixed(3);
	const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 ${slope} 0 0 0 ${offset}'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`;
	return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`;
}

/** The ground and frame of an element, from its style object. */
export function ground(style: StyleValue, { frame = true }: { frame?: boolean } = {}): Ground {
	const s = style ?? {};
	const tone = oneOf(
		s.tone,
		['none', 'page', 'surface', 'accent', 'highlight', 'inverse'] as const,
		'none'
	);
	const fill = oneOf(s.fill, ['none', 'linear', 'radial'] as const, 'none');
	const texture = oneOf(s.texture, ['none', 'grid', 'dots', 'lines'] as const, 'none');
	const textureFade =
		texture === 'none' ? 'none' : oneOf(s.textureFade, ['none', 'edges', 'down'] as const, 'none');
	const image = s.image as { asset?: { url?: string } } | undefined;
	// A background video plays over its photo (the still); either one makes a ground.
	const video = (s.video as { asset?: { url?: string } } | undefined)?.asset?.url;
	const photo = Boolean(image?.asset?.url) || Boolean(video);
	const scrim = photo ? oneOf(s.scrim, ['dark', 'light', 'brand', 'none'] as const, 'dark') : null;
	const vars: string[] = [];
	if (s.grain === true)
		vars.push(`--grain-layer: ${grainLayer(clamp(s.grainStrength, 5, 100, GRAIN_DEFAULT))}`);
	if (fill !== 'none') {
		vars.push(
			`--fill-to: ${ROLE[oneOf(s.fillTo, ['bg', 'surface', 'accent', 'accentLight', 'accentDark', 'accent2', 'inverse'] as const, 'accent2')]}`
		);
		if (fill === 'linear') vars.push(`--fill-angle: ${clamp(s.angle, 0, 360, 135)}deg`);
	}
	if (frame) {
		// Exact sizes (style.ts): clamped, so a stored number is all that reaches the style.
		if (typeof s.exactWidth === 'number')
			vars.push(`--exact-w: ${clamp(s.exactWidth, 4, 120, 40)}rem`);
		if (typeof s.exactHeight === 'number')
			vars.push(`--exact-h: ${clamp(s.exactHeight, 2, 80, 10)}rem`);
	}
	const attrs: Record<string, string | undefined> = {
		'data-fill': fill !== 'none' ? fill : undefined,
		'data-grain': s.grain === true ? '' : undefined,
		'data-texture': texture !== 'none' ? texture : undefined,
		'data-texture-fade': textureFade !== 'none' ? textureFade : undefined,
		'data-scrim': scrim && scrim !== 'none' ? scrim : undefined
	};
	if (frame) {
		Object.assign(attrs, {
			'data-pad': nonDefault(
				oneOf(s.padding, ['none', 's', 'm', 'l', 'xl'] as const, 'none'),
				'none'
			),
			'data-radius': nonDefault(
				oneOf(s.radius, ['brand', 'none', 'large', 'pill'] as const, 'brand'),
				'brand'
			),
			'data-border': nonDefault(oneOf(s.border, ['none', 'line', 'bold'] as const, 'none'), 'none'),
			'data-shadow': nonDefault(oneOf(s.shadow, ['none', 'soft', 'hard'] as const, 'none'), 'none'),
			'data-minh': nonDefault(
				oneOf(s.minHeight, ['none', 's', 'm', 'l', 'screen'] as const, 'none'),
				'none'
			),
			'data-maxw': nonDefault(
				oneOf(s.maxWidth, ['none', 'wide', 'narrow'] as const, 'none'),
				'none'
			),
			'data-align': nonDefault(
				oneOf(s.textAlign, ['start', 'center', 'end'] as const, 'start'),
				'start'
			),
			'data-hide': nonDefault(
				oneOf(s.hideOn, ['none', 'phones', 'desktop'] as const, 'none'),
				'none'
			),
			'data-enter': nonDefault(oneOf(s.enter, ENTERS, 'none'), 'none'),
			'data-exact-w': typeof s.exactWidth === 'number' ? '' : undefined,
			'data-exact-h': typeof s.exactHeight === 'number' ? '' : undefined,
			'data-hover': nonDefault(
				oneOf(s.hover, ['none', 'lift', 'zoom', 'reveal'] as const, 'none'),
				'none'
			)
		});
	}
	const decorated = fill !== 'none' || s.grain === true || texture !== 'none' || photo;
	if (decorated) attrs['data-ground'] = '';
	return { attrs, vars: vars.join('; '), tone: tone === 'none' ? null : tone, photo, video, scrim };
}

function nonDefault(value: string, fallback: string): string | undefined {
	return value === fallback ? undefined : value;
}
