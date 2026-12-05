/**
 * Photo options: how one photo sits in its frame, chosen where it's placed (the
 * field is schemaTypes/fields/framing.ts). Each block still decides the frame;
 * these adjust it. Unset, everything is as the block and the brand draw it, so
 * photos saved before the options existed look exactly as they did.
 *
 * - fit: fill the frame (cropping), or show the whole photo inside it.
 * - backing: what's behind a whole photo, the frame's colour or nothing.
 * - focus: which part stays in view when it's cropped or zoomed.
 * - zoom: 100 to 250 percent, from the focus.
 * - ratio: the frame's shape, over the block's. A frame the block sizes itself
 *   (ratio 'auto': a full-bleed hero, a panel) keeps its size.
 * - corners: over the block's and the brand's.
 * - tone: over the brand's photo treatment.
 *
 * Pure: Art.svelte turns the result into attributes and CSS variables (site.css).
 */

export const FOCUS = {
	'top left': '0% 0%',
	top: '50% 0%',
	'top right': '100% 0%',
	left: '0% 50%',
	center: '50% 50%',
	right: '100% 50%',
	'bottom left': '0% 100%',
	bottom: '50% 100%',
	'bottom right': '100% 100%'
} as const;
export type Focus = keyof typeof FOCUS;

export const RATIOS = ['4 / 5', '3 / 4', '1 / 1', '4 / 3', '3 / 2', '16 / 9', '21 / 9'] as const;
export const CORNERS = ['square', 'round', 'arch', 'circle'] as const;
export const TONES = ['natural', 'mono', 'warm', 'tint'] as const;
export const ZOOM = { min: 100, max: 250 } as const;

export type Corners = (typeof CORNERS)[number];

export interface FramingValue {
	fit?: string | null;
	backing?: string | null;
	focus?: string | null;
	zoom?: number | null;
	ratio?: string | null;
	corners?: string | null;
	tone?: string | null;
}

export interface Framed {
	ratio: string;
	shape: Corners | 'none' | undefined;
	fit: 'whole' | undefined;
	backing: 'none' | undefined;
	tone: (typeof TONES)[number] | undefined;
	/** CSS custom properties for the frame, empty when nothing changes. */
	vars: { '--focus'?: string; '--zoom'?: string };
}

const among = <T extends string>(value: unknown, values: readonly T[]): T | undefined =>
	values.includes(value as T) ? (value as T) : undefined;

export function frame(
	framing: FramingValue | null | undefined,
	block: { ratio: string; shape?: Corners | 'none' }
): Framed {
	const f = framing ?? {};
	const focus =
		typeof f.focus === 'string' && f.focus in FOCUS ? FOCUS[f.focus as Focus] : undefined;
	const zoom =
		typeof f.zoom === 'number' && Number.isFinite(f.zoom)
			? Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round(f.zoom)))
			: ZOOM.min;
	const ratio = block.ratio !== 'auto' ? (among(f.ratio, RATIOS) ?? block.ratio) : block.ratio;
	const vars: Framed['vars'] = {};
	if (focus && focus !== FOCUS.center) vars['--focus'] = focus;
	if (zoom > ZOOM.min) vars['--zoom'] = String(zoom / 100);
	return {
		ratio,
		shape: among(f.corners, CORNERS) ?? block.shape,
		fit: f.fit === 'whole' ? 'whole' : undefined,
		backing: f.fit === 'whole' && f.backing === 'none' ? 'none' : undefined,
		tone: among(f.tone, TONES),
		vars
	};
}

/**
 * A photo's options where it's one of many in a row (a post or project card): its
 * crop, zoom and colour, but the list's own frame and corners, so the row stays even.
 */
export const inList = (framing: FramingValue | null | undefined): FramingValue | undefined =>
	framing ? { ...framing, ratio: undefined, corners: undefined } : undefined;

/** The variables as a style attribute's text, or undefined. */
export const styleOf = (vars: Framed['vars']) =>
	Object.entries(vars)
		.map(([name, value]) => `${name}: ${value}`)
		.join('; ') || undefined;

/**
 * The options set to something other than where they start (their initial
 * value, or nothing): what the closed Photo options line names, and what Reset
 * would clear. Takes the field list so it reads the schema, not a copy of it.
 */
export function changedOptions<F extends { name: string }>(
	fields: F[],
	value: Record<string, unknown> | null | undefined
): F[] {
	if (!value) return [];
	return fields.filter((field) => {
		const current = value[field.name];
		if (current === undefined || current === null || current === '') return false;
		return current !== (field as { initialValue?: unknown }).initialValue;
	});
}
