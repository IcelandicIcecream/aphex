import type { Look } from './look';

/**
 * Named palettes a theme's styles are built from: colours with jobs, never loose
 * swatches. Taken from the design-taste skill's palette library
 * (.agents/skills/design-taste-frontend/library/palettes.json, ids kept), each
 * checked there for readable text and a 3:1 accent; `lookStyle` still repairs
 * contrast on every tone, so a palette can't make a page unreadable.
 *
 * `ground` says what kind of page it makes, which is what a direction cares about
 * (./directions.ts): a dark direction wants a dark palette. Add a palette here,
 * then use it from any theme's style. Nothing stores a palette id: a style copies
 * its colours, so a palette can be retuned without touching saved sites' choices
 * (it does change how those styles look).
 */
export type Ground = 'light' | 'dark' | 'loud';

export interface Palette {
	id: string;
	name: string;
	ground: Ground;
	colours: Pick<Look, 'background' | 'surface' | 'text' | 'accent'> &
		Partial<Pick<Look, 'accent2' | 'inverse' | 'onAccent'>>;
}

const p = (
	id: string,
	name: string,
	ground: Ground,
	background: string,
	surface: string,
	text: string,
	accent: string,
	extra: Partial<Palette['colours']> = {}
): Palette => ({
	id,
	name,
	ground,
	colours: { background, surface, text, accent, ...extra }
});

export const PALETTES: Palette[] = [
	// Light, quiet: a page that lets photographs and words lead.
	p('white-link-blue', 'Sheet and biro', 'light', '#ffffff', '#f4f4f4', '#111111', '#1a4be0'),
	p('cool-white-slate', 'Frost and slate', 'light', '#f7f9fa', '#ecf0f2', '#1f3038', '#0d7480'),
	p('three-stones', 'Three stones', 'light', '#eeecea', '#e4e1dd', '#333231', '#5c6b54'),
	p('warm-paper-walnut', 'Paper and walnut', 'light', '#f7f3ec', '#ede6da', '#2a2622', '#7a4a2c'),
	p(
		'flour-terracotta',
		'Flour and terracotta',
		'light',
		'#f6f1e7',
		'#ebe3d4',
		'#2b241e',
		'#a3472b',
		{ inverse: '#2b241e' }
	),
	p('linen-harbour', 'Linen and harbour', 'light', '#f3f1ec', '#e6e2d9', '#1d2530', '#2c5877'),
	p('clay-pine', 'Clay and pine', 'light', '#efe9e0', '#e2d9cb', '#22261f', '#2e5b44'),
	p('chalk-tomato', 'Chalk and tomato', 'light', '#f8f5ef', '#ede7dc', '#1f1b18', '#b8381f'),
	p('plaster-rose', 'Plaster and rose', 'light', '#f6f0eb', '#ebe0d9', '#2c2325', '#9a3c4c'),
	p('steel-orange', 'Steel and orange', 'light', '#eeeeeb', '#e1e1dd', '#1c1d1f', '#c2501b'),
	p('white-navy-tab', 'White and navy', 'light', '#ffffff', '#f4f4f2', '#1f2b4d', '#1f2b4d', {
		accent2: '#f7941d',
		inverse: '#1f2b4d'
	}),
	p('stone-blueprint', 'Stone and blueprint', 'light', '#dfdedb', '#d3d2ce', '#26251e', '#2456d6', {
		inverse: '#1b3a8c'
	}),
	p(
		'cool-grey-cobalt',
		'Cool grey and cobalt',
		'light',
		'#eef0f3',
		'#e2e5ea',
		'#0b0c0e',
		'#1f2de6'
	),
	p(
		'white-signal-red',
		'White and signal red',
		'light',
		'#ffffff',
		'#f2f2f2',
		'#0a0a0a',
		'#d92b21'
	),
	p(
		'paper-grey-brass',
		'Newsprint and brass',
		'light',
		'#e8e8e3',
		'#dcdcd6',
		'#181715',
		'#181715',
		{ accent2: '#bfb21a' }
	),

	// Two-tone and loud: one strong colour carries the brand.
	p('cobalt-on-sand', 'Sand and cobalt', 'loud', '#efe7d6', '#e5dcc7', '#062b8a', '#062b8a', {
		inverse: '#062b8a'
	}),
	p('blush-aubergine', 'Blush and aubergine', 'loud', '#edccbe', '#e8c2b2', '#351a2b', '#351a2b', {
		inverse: '#351a2b'
	}),
	p('oxblood-grey', 'Grey and oxblood', 'loud', '#e2e2e2', '#d6d6d6', '#7d0c14', '#7d0c14', {
		inverse: '#7d0c14'
	}),
	p('olive-on-bone', 'Bone and olive', 'loud', '#ecebe7', '#e1dfd9', '#38450f', '#38450f', {
		inverse: '#38450f'
	}),
	p(
		'offwhite-bottle-yellow',
		'Bottle and yellow',
		'loud',
		'#f7f7f7',
		'#ebebeb',
		'#0d2a1c',
		'#f6e016',
		{ inverse: '#0d2a1c' }
	),
	p('poster-chapters', 'Poster green', 'loud', '#e6e0d2', '#dcd5c5', '#1a1a1a', '#18bc42'),
	p('report-blocks', 'Report orange', 'loud', '#ffffff', '#f6f6f6', '#000000', '#fe7141'),

	// Restaurants (docs/CONCEPTS.md, phase A).
	p(
		'cream-tomato-basil',
		'Cream, tomato and basil',
		'light',
		'#fbf3e4',
		'#f3e6cd',
		'#231a14',
		'#c8231b',
		{ accent2: '#2f6b3a', inverse: '#231a14' }
	),
	p('cherry-cream', 'Cherry and cream', 'light', '#fff4e0', '#fde2b4', '#2a1610', '#d21f3c', {
		accent2: '#f2b705',
		inverse: '#2a1610'
	}),
	p(
		'tablecloth-claret',
		'Tablecloth and claret',
		'light',
		'#f6f3ee',
		'#ece7de',
		'#1d1b19',
		'#6e1f2a'
	),
	p('basil-cream', 'Basil and cream', 'light', '#f3eee2', '#e8e1d0', '#1f2a20', '#2f5d3a', {
		accent2: '#c8231b',
		inverse: '#1f2a20'
	}),
	p('limewash-olive', 'Limewash and olive', 'light', '#efeae1', '#e4ddd0', '#2a2a22', '#5b6133'),
	p('navy-ketchup', 'Navy and ketchup', 'light', '#f6f0e4', '#ece3d0', '#1c2541', '#c8102e', {
		accent2: '#f2b705',
		inverse: '#1c2541'
	}),

	// Dark: the page itself is the night. A deep colour (green, walnut, navy), not
	// black, unless the style is meant to read as luxury (a tasting menu): owners
	// found black with a bright accent cheap, and black with orange worse.
	p('ink-candle', 'Ink and candle', 'dark', '#13110f', '#1c1916', '#efe7da', '#c9a66b'),
	p('walnut-amber', 'Walnut and amber', 'dark', '#2d221b', '#3a2c23', '#f4eadb', '#e9a64f', {
		accent2: '#f2c46b'
	}),
	p(
		'bottle-green-gold',
		'Bottle green and gold',
		'dark',
		'#1e4a2f',
		'#275a3a',
		'#f4d96c',
		'#f4d96c',
		{ inverse: '#f4d96c' }
	),
	p('warm-black-gold', 'Warm black and gold', 'dark', '#0c0a08', '#181512', '#ffffff', '#c9a45a'),
	p('charcoal-room-sage', 'Charcoal and sage', 'dark', '#1c1c1c', '#262626', '#f1f1ef', '#8fa68e'),
	p(
		'graphite-safety-orange',
		'Graphite and safety orange',
		'dark',
		'#18191b',
		'#222427',
		'#eff0f1',
		'#ff4a1f'
	),
	p(
		'blue-black-cornflower',
		'Midnight and cornflower',
		'dark',
		'#0a0d14',
		'#131824',
		'#e9edf3',
		'#5ab9fc'
	),
	p('green-black-bone', 'Green black and bone', 'dark', '#202b28', '#2a3733', '#e3e2da', '#9fc7b8'),
	p(
		'lunar-grey-bronze',
		'Lunar grey and bronze',
		'dark',
		'#111111',
		'#1c1c1c',
		'#f2f2f2',
		'#a08672'
	),
	p('soot-pale-lime', 'Soot and lime', 'dark', '#0f0f0f', '#1a1a1a', '#ffffff', '#dafa9c'),
	p(
		'aubergine-plaster',
		'Aubergine and plaster',
		'dark',
		'#2f1f2b',
		'#3b2836',
		'#efe4dc',
		'#e0b49a'
	),
	p('tobacco-olive', 'Tobacco and cream', 'dark', '#472913', '#55321a', '#e4e0cf', '#e4e0cf', {
		accent2: '#c9b26b'
	})
];

const BY_ID = new Map(PALETTES.map((palette) => [palette.id, palette]));

export function palette(id: string): Palette {
	const found = BY_ID.get(id);
	if (!found) throw new Error(`No palette "${id}" (src/lib/themes/palettes.ts)`);
	return found;
}
