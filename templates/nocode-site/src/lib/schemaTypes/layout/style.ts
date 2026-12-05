import type { Field } from '@aphexcms/cms-core';
import { cssProblem } from '../../site/scoped-css';

/**
 * How a container or a block looks, apart from what it holds: its ground (a brand
 * colour, a gradient between brand colours, grain, a photograph), its frame
 * (padding, corners, border, shadow), its size, where it shows, and, last, its
 * own CSS. One object field, so the editor folds it away and a model writes it as
 * one thing.
 *
 * Colours are brand roles, never hex: a style made for one brand still reads in
 * the next, and changing the accent changes every gradient that uses it. The CSS
 * escape hatch is scoped to its own element by the renderer (site/scoped-css.ts).
 */

export const choice = (pairs: [string, string][]) =>
	pairs.map(([value, title]) => ({ value, title }));
export const dropdown = { layout: 'dropdown' } as const;

export const pick = (
	name: string,
	title: string,
	values: [string, string][],
	initialValue: string,
	extra: Partial<Field> = {}
): Field =>
	({
		name,
		type: 'string',
		title,
		initialValue,
		list: choice(values),
		options: dropdown,
		...extra
	}) as Field;

const ROLES: [string, string][] = [
	['bg', 'Background'],
	['surface', 'Second background'],
	['accent', 'Accent'],
	['accentLight', 'A light accent'],
	['accentDark', 'A deep accent'],
	['accent2', 'Second accent'],
	['inverse', 'Inverse']
];

/** The ground: what's behind the contents. */
export const groundFields: Field[] = [
	pick(
		'tone',
		'Background colour',
		[
			['none', 'None (what’s behind it)'],
			['page', 'The page’s own colours (a card on a coloured section)'],
			['surface', 'Second background'],
			['accent', 'Accent'],
			['highlight', 'Second accent'],
			['inverse', 'Inverse']
		],
		'none',
		{ description: 'Text and buttons inside take colours that read on it.' }
	),
	pick(
		'fill',
		'Gradient',
		[
			['none', 'None'],
			['linear', 'Fade across'],
			['radial', 'Glow from the middle']
		],
		'none',
		{ description: 'From the background colour above to the colour below.' }
	),
	pick('fillTo', 'Fades to', ROLES, 'accent2', {
		hidden: ({ siblingData }) => !siblingData.fill || siblingData.fill === 'none'
	}),
	{
		name: 'angle',
		type: 'number',
		title: 'Direction',
		description: 'Degrees: 180 is top to bottom, 90 left to right.',
		initialValue: 135,
		min: 0,
		max: 360,
		step: 15,
		hidden: ({ siblingData }) => siblingData.fill !== 'linear'
	},
	{
		name: 'grain',
		type: 'boolean',
		title: 'Grain',
		description: 'A fine noise over the ground, like print.',
		initialValue: false
	},
	{
		name: 'grainStrength',
		type: 'number',
		title: 'Grain strength',
		description: 'How much it shows. Low reads as texture; high as speckle.',
		initialValue: 30,
		min: 5,
		max: 100,
		step: 5,
		options: { layout: 'slider', unit: '%' },
		hidden: ({ siblingData }) => siblingData.grain !== true
	},
	pick(
		'texture',
		'Pattern',
		[
			['none', 'None'],
			['grid', 'Grid paper'],
			['dots', 'Dots'],
			['lines', 'Ruled lines']
		],
		'none'
	),
	pick(
		'textureFade',
		'Pattern fade',
		[
			['none', 'None: all over'],
			['edges', 'Fades out towards the edges'],
			['down', 'Fades out towards the bottom']
		],
		'none',
		{ hidden: ({ siblingData }) => !siblingData.texture || siblingData.texture === 'none' }
	),
	{ name: 'image', type: 'image', title: 'Background photo' },
	{
		name: 'video',
		type: 'file',
		title: 'Background video',
		description:
			'Optional. A short clip (MP4 or WebM, a few MB) playing silently behind it, on a loop. The photo above is its still, shown first and to visitors who turn motion off.',
		accept: 'video/mp4,video/webm,.mp4,.webm'
	},
	pick(
		'scrim',
		'Over the photo',
		[
			['dark', 'A dark scrim (light text)'],
			['light', 'A light scrim (dark text)'],
			['brand', 'The inverse colour'],
			['none', 'Nothing: a texture, not a photo']
		],
		'dark',
		{ hidden: ({ siblingData }) => !siblingData.image && !siblingData.video }
	)
];

/** How a thing arrives as it scrolls into view: moved into place, never faded from nothing (site.css). */
export const enterField: Field = pick(
	'enter',
	'Comes in',
	[
		['none', 'Still'],
		['rise', 'Rises'],
		['left', 'From the left'],
		['right', 'From the right'],
		['grow', 'Grows']
	],
	'none',
	{
		description:
			'As it scrolls into view. Not when the site’s Motion is Still, or for visitors who turn motion off.'
	}
);

/** The frame and size of a container. */
export const frameFields: Field[] = [
	pick(
		'padding',
		'Padding',
		[
			['none', 'None'],
			['s', 'Small'],
			['m', 'Medium'],
			['l', 'Large'],
			['xl', 'Extra large']
		],
		'none'
	),
	pick(
		'radius',
		'Corners',
		[
			['brand', 'As the brand'],
			['none', 'Square'],
			['large', 'Very round'],
			['pill', 'Pill']
		],
		'brand'
	),
	pick(
		'border',
		'Border',
		[
			['none', 'None'],
			['line', 'A line, as the brand draws them'],
			['bold', 'Bold']
		],
		'none'
	),
	pick(
		'shadow',
		'Shadow',
		[
			['none', 'None'],
			['soft', 'Soft'],
			['hard', 'Hard, offset']
		],
		'none'
	),
	pick(
		'minHeight',
		'At least',
		[
			['none', 'As tall as its contents'],
			['s', 'Short'],
			['m', 'Medium'],
			['l', 'Tall'],
			['screen', 'The whole screen']
		],
		'none'
	),
	pick(
		'maxWidth',
		'Contents width',
		[
			['none', 'All of it'],
			['wide', 'Wide'],
			['narrow', 'Narrow']
		],
		'none'
	),
	pick(
		'textAlign',
		'Text alignment',
		[
			['start', 'Left'],
			['center', 'Centre'],
			['end', 'Right']
		],
		'start'
	),
	pick(
		'hideOn',
		'Show on',
		[
			['none', 'Every screen'],
			['phones', 'Not on phones'],
			['desktop', 'Phones only']
		],
		'none'
	),
	{
		name: 'exactWidth',
		type: 'number',
		title: 'Exact width',
		description:
			'In rem (16 is about a phone’s width). Never wider than the space it’s in. Empty: as wide as it can be.',
		min: 4,
		max: 120,
		step: 1
	},
	{
		name: 'exactHeight',
		type: 'number',
		title: 'At least this tall',
		description: 'In rem. Empty: “At least” above, or its contents.',
		min: 2,
		max: 80,
		step: 1
	},
	enterField,
	pick(
		'hover',
		'On the pointer',
		[
			['none', 'Nothing'],
			['lift', 'Lifts'],
			['zoom', 'Its photo zooms'],
			['reveal', 'Shows the rest (the first thing stays, the rest appears)']
		],
		'none',
		{
			description:
				'Shows the rest: like a card that opens its description. Phones and keyboards always see all of it.'
		}
	)
];

/** Scoped CSS: the last rung. Checked the same way the renderer checks it. */
export const cssField: Field = {
	name: 'css',
	type: 'text',
	stega: false,
	title: 'Custom CSS',
	input: 'element-css',
	rows: 6,
	description:
		'Applies to this element only. Write declarations (padding: 2rem;), or nested rules for the parts inside it (& .s-card { … }). Open “Selectors you can use” for their names.',
	validation: (Rule) =>
		Rule.custom((value) => {
			if (typeof value !== 'string' || value.trim() === '') return true;
			return cssProblem(value) ?? true;
		})
};

/** The full style of a container: ground, frame, CSS. */
export function containerStyleField(): Field {
	return {
		name: 'style',
		type: 'object',
		title: 'Style',
		description: 'Background, padding, corners, border, shadow, size, and custom CSS.',
		options: { collapsed: true },
		fields: [...groundFields, ...frameFields, cssField]
	};
}

/**
 * A block's style: its ground (behind the whole section) and its CSS. Folded, unless
 * it already sits in a folded section (`folded: false`), so it isn't folded twice.
 */
export function blockStyleField({ folded = true }: { folded?: boolean } = {}): Field {
	return {
		name: 'style',
		type: 'object',
		// Beside the block's Background colour (toneField), so the two read as one:
		// the colour up top, the photo, effects and CSS folded under it.
		title: 'Background photo and custom CSS',
		description: 'A photo, gradient, pattern or grain behind this section, and custom CSS for it.',
		...(folded ? { options: { collapsed: true } } : {}),
		fields: [...groundFields.filter((field) => field.name !== 'tone'), cssField]
	};
}
