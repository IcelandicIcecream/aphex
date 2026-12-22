import { LOOK_DEFAULTS, LOOK_KEYS, pickLook, type Look } from './look';
import { DIRECTIONS, direction } from './directions';
import { PALETTES, palette } from './palettes';
import { PAIRINGS } from './fonts';

/**
 * Themes, Shopify-style: each one is a whole starting point you pick from a
 * gallery, not just a colour scheme. A theme is
 *
 * - its **look**: a few styles to switch between, the first its own;
 * - its **starter content**: the pages and sections for the kind of business
 *   it's made for (src/lib/starters), shown as a working demo at /themes/<id>;
 * - its **components** (`components`, resolved in ./registry.ts): Studio's
 *   blocks, plus any the theme draws its own way.
 *
 * This file is the manifest half: plain data, safe for the schema and the admin
 * to import. Switching theme changes the look and the components, never the
 * content: every word and photograph stays.
 *
 * A style is an art direction (./directions.ts: type, shape, rhythm, photographs)
 * plus a palette (./palettes.ts), with the odd token on top. Two styles of one
 * theme should sit on different directions, so they differ in more than colour;
 * the test in catalog.test.ts holds every theme to that. Adding a theme, a style
 * or a direction is a recipe: docs/THEMES.md. Every style is on /themes/gallery.
 */
export interface Preset {
	id: string;
	name: string;
	/** The direction it's drawn in, and the palette it's painted with (none on a retired style). */
	direction?: string;
	palette?: string;
	/** Every token: a style is a whole look, so it doesn't lean on the theme's defaults. */
	look: Partial<Look>;
}

export interface ThemeInfo {
	id: string;
	name: string;
	/** Who it's for, in the gallery. */
	for: string;
	description: string;
	emoji: string;
	/**
	 * The industry it's one concept of (docs/CONCEPTS.md): themes in a family are
	 * different kinds of the same business (a pizzeria, a fine-dining room), so
	 * setup asks which kind, and the gallery groups them. None: a theme of its own.
	 */
	family?: string;
	/** The component set that draws it (./registry.ts). */
	components: string;
	/** Every token, so a site with nothing chosen still has a whole look: the first style's. */
	defaults: Look;
	/** The styles to pick from. The first is the theme's own. */
	presets: Preset[];
	/**
	 * Styles no longer offered. Sites that chose one keep it: their stored style
	 * id still resolves to the look they picked, it just isn't in the picker.
	 */
	retired: Preset[];
}

export const SHUFFLE = 'shuffle';

/** Under every style, so a token no layer sets still has a value. */
const BASE: Look = {
	...LOOK_DEFAULTS,
	background: '#ffffff',
	surface: '#f4f4f4',
	text: '#111111',
	accent: '#1a4be0',
	fonts: 'geist',
	corners: 'soft',
	spacing: 'comfortable',
	buttons: 'solid',
	headings: 'tight',
	pattern: 'none'
};

/** The look a direction and a palette make, with `extra` on top. */
export function composeLook(
	directionId: string,
	paletteId: string,
	extra: Partial<Look> = {}
): Look {
	const drawn = direction(directionId);
	return { ...BASE, ...drawn.look, ...palette(paletteId).colours, fonts: drawn.fonts[0], ...extra };
}

/** A style: a direction and a palette, with any tokens this style sets itself (a pairing, a tweak). */
const style = (
	id: string,
	name: string,
	directionId: string,
	paletteId: string,
	extra: Partial<Look> = {}
): Preset => ({
	id,
	name,
	direction: directionId,
	palette: paletteId,
	look: composeLook(directionId, paletteId, extra)
});

/** Styles from before directions, as they looked, so the sites that chose them don't change. */
const retired = (themeLook: Partial<Look>, styles: [string, string, Partial<Look>][]): Preset[] =>
	styles.map(([id, name, look]) => ({ id, name, look: { ...BASE, ...themeLook, ...look } }));

/** A style taken out of the picker, looking exactly as it did, for the sites that chose it. */
const retire = (preset: Preset): Preset => ({
	id: preset.id,
	name: preset.name,
	look: preset.look
});

const theme = (
	info: Omit<ThemeInfo, 'components' | 'defaults' | 'retired'> & { retired?: Preset[] }
): ThemeInfo => ({
	...info,
	retired: info.retired ?? [],
	components: 'base',
	defaults: { ...BASE, ...info.presets[0].look }
});

export const THEMES: ThemeInfo[] = [
	theme({
		id: 'cafe',
		name: 'Corner',
		emoji: '☕️',
		family: 'restaurant',
		for: 'Cafés and bakeries',
		description: 'Your menu as text, photographs from the bar, your hours and where to find you.',
		presets: [
			style('market', 'Flour and terracotta', 'editorial', 'flour-terracotta', {
				fonts: 'fraunces',
				imageTone: 'warm'
			}),
			style('bistro', 'Bottle green and gold', 'night', 'bottle-green-gold', { fonts: 'fraunces' }),
			style('shopfront', 'Chalk and tomato', 'poster', 'chalk-tomato', { fonts: 'bricolage' }),
			style('sunday', 'Sand and cobalt', 'soft', 'cobalt-on-sand', { fonts: 'fraunces' })
		],
		retired: retired(
			{
				background: '#e5e1d8',
				surface: '#dad5ca',
				text: '#2a1d17',
				accent: '#456f3a',
				fonts: 'fraunces',
				corners: 'square',
				headings: 'normal'
			},
			[
				['bone', 'Bone and green', {}],
				[
					'sand',
					'Sand and moss',
					{ background: '#ddd6c6', surface: '#d2cab8', text: '#2a2a26', accent: '#4f6238' }
				],
				[
					'putty',
					'Putty and teal',
					{
						background: '#dedad3',
						surface: '#d3cec6',
						text: '#0a0a0a',
						accent: '#256f82',
						fonts: 'hanken',
						headings: 'tight'
					}
				]
			]
		)
	}),
	theme({
		id: 'pizzeria',
		name: 'Slice',
		emoji: '🍕',
		family: 'restaurant',
		for: 'Pizzerias and takeaways',
		description:
			'Pizzas as price tags with their photographs, order and pickup up front, every shop with its hours.',
		presets: [
			style('flyer', 'Cream and tomato', 'flyer', 'cream-tomato-basil'),
			style('basil', 'Basil and cream', 'editorial', 'basil-cream', { fonts: 'fraunces' }),
			style('oven', 'Walnut and amber', 'flyer', 'walnut-amber', { header: 'simple' }),
			style('trattoria', 'Chalk and tomato', 'soft', 'chalk-tomato', { fonts: 'fraunces' })
		]
	}),
	theme({
		id: 'diner',
		name: 'Booth',
		emoji: '🍔',
		family: 'restaurant',
		for: 'Diners, burger and brunch spots',
		description:
			'Big words over the food, a menu board with house favourites, a ribbon of what you serve.',
		presets: [
			style('cherry', 'Cherry and cream', 'diner', 'cherry-cream'),
			style('navy', 'Navy and ketchup', 'diner', 'navy-ketchup'),
			style('counter', 'Chalk and tomato', 'poster', 'chalk-tomato', { fonts: 'bricolage' }),
			style('late', 'Late night', 'night', 'walnut-amber', {
				fonts: 'bricolage',
				headings: 'tight',
				headingWeight: '700'
			})
		]
	}),
	theme({
		id: 'tasting',
		name: 'Tasting',
		emoji: '🍷',
		family: 'restaurant',
		for: 'Fine dining and tasting menus',
		description:
			'One dish at a time: the tasting menu as courses, the room, and a way to book a table.',
		presets: [
			style('candle', 'Ink and candle', 'quiet', 'ink-candle', {
				fonts: 'cormorant',
				headingWeight: '400'
			}),
			style('tablecloth', 'Tablecloth and claret', 'editorial', 'tablecloth-claret', {
				fonts: 'cormorant',
				headingWeight: '500'
			}),
			style('cellar', 'Warm black and gold', 'night', 'warm-black-gold', { fonts: 'garamond' })
		]
	}),
	theme({
		id: 'trade',
		name: 'Toolbox',
		emoji: '🔧',
		for: 'Trades and home services',
		description: 'What you do, the area you cover, how a job works and a quote form.',
		presets: [
			style('workwear', 'Steel and orange', 'workshop', 'steel-orange', { headings: 'uppercase' }),
			style('trusted', 'White and navy', 'product', 'white-navy-tab', {
				fonts: 'red-hat',
				heads: 'left',
				labels: 'caps'
			}),
			style('blueprint', 'Blueprint', 'index', 'stone-blueprint', {
				fonts: 'archivo',
				pattern: 'grid',
				width: 'wide',
				menu: 'bar',
				rhythm: 'banded',
				divider: 'none'
			}),
			style('nightshift', 'Graphite and safety orange', 'workshop', 'graphite-safety-orange', {
				fonts: 'archivo',
				headings: 'uppercase',
				divider: 'none'
			})
		],
		retired: retired(
			{
				background: '#dfdedb',
				surface: '#d3d2ce',
				text: '#26251e',
				accent: '#2456d6',
				fonts: 'schibsted',
				corners: 'square',
				buttons: 'block'
			},
			[
				['stone', 'Stone and blueprint', {}],
				[
					'paper',
					'Paper and orange',
					{ background: '#fbfaf7', surface: '#eeebe5', text: '#111111', accent: '#c2410c' }
				],
				[
					'white',
					'White and navy',
					{
						background: '#ffffff',
						surface: '#f4f4f2',
						text: '#1f2b4d',
						accent: '#1f2b4d',
						buttons: 'solid'
					}
				]
			]
		)
	}),
	theme({
		id: 'salon',
		name: 'Atelier',
		emoji: '💇',
		for: 'Salons, spas and studios',
		description: 'Services with times and prices, and a way to book.',
		presets: [
			style('stillness', 'Three stones', 'quiet', 'three-stones'),
			style('blush', 'Blush and aubergine', 'soft', 'blush-aubergine', {
				fonts: 'fraunces',
				headingWeight: '400',
				headings: 'normal'
			}),
			style('noir', 'Charcoal and sage', 'night', 'charcoal-room-sage', { fonts: 'garamond' }),
			style('plaster', 'Plaster and rose', 'quiet', 'plaster-rose', {
				fonts: 'cormorant',
				headingWeight: '400'
			})
		],
		retired: [
			...retired(
				{
					background: '#eeecea',
					surface: '#e4e1dd',
					text: '#333231',
					accent: '#5c6b54',
					fonts: 'instrument-serif',
					corners: 'square',
					spacing: 'airy',
					headings: 'normal'
				},
				[
					['stones', 'Three stones', {}],
					[
						'rose',
						'Rose grey',
						{
							background: '#ebe5e3',
							surface: '#e1dad7',
							text: '#2b2622',
							accent: '#0f7d45',
							fonts: 'newsreader'
						}
					],
					[
						'frost',
						'Frost and slate',
						{
							background: '#f7f9fa',
							surface: '#ecf0f2',
							text: '#1f3038',
							accent: '#0d7480',
							fonts: 'manrope',
							headings: 'tight',
							spacing: 'comfortable'
						}
					]
				]
			),
			retire(
				style('linen', 'Linen and harbour', 'editorial', 'linen-harbour', { fonts: 'newsreader' })
			)
		]
	}),
	theme({
		id: 'launch',
		name: 'Launch',
		emoji: '💻',
		for: 'Apps and online services',
		description: 'What it does, prices and questions, with a sign-up button that stays in view.',
		presets: [
			style('crisp', 'Cool grey and cobalt', 'product', 'cool-grey-cobalt', { motion: 'lively' }),
			style('midnight', 'Midnight', 'product', 'blue-black-cornflower', {
				fonts: 'host',
				pattern: 'dots',
				motion: 'lively'
			}),
			style('report', 'Report orange', 'poster', 'report-blocks', {
				fonts: 'epilogue',
				headings: 'tight'
			}),
			style('lime', 'Soot and lime', 'index', 'soot-pale-lime', { fonts: 'geist', width: 'wide' })
		],
		retired: retired({}, [
			['biro', 'Sheet and biro', {}],
			[
				'frost',
				'Frost and slate',
				{
					background: '#f7f9fa',
					surface: '#ecf0f2',
					text: '#1f3038',
					accent: '#0d7480',
					fonts: 'host',
					corners: 'round'
				}
			],
			[
				'stone',
				'Stone and blueprint',
				{
					background: '#dfdedb',
					surface: '#d3d2ce',
					text: '#26251e',
					accent: '#2456d6',
					fonts: 'instrument',
					corners: 'square'
				}
			]
		])
	}),
	theme({
		id: 'portfolio',
		name: 'Portfolio',
		emoji: '🎨',
		family: 'studio',
		for: 'Freelancers and creatives',
		description: 'Your work first, then what you offer and how to hire you.',
		presets: [
			style('index', 'White and signal red', 'index', 'white-signal-red'),
			style('sheet', 'Studio sheet', 'studio', 'white-link-blue'),
			style('gallery', 'Lunar grey and bronze', 'night', 'lunar-grey-bronze'),
			style('broadsheet', 'Newsprint and brass', 'editorial', 'paper-grey-brass', {
				fonts: 'garamond'
			})
		],
		retired: [
			...retired(
				{
					background: '#fbfaf7',
					surface: '#eeebe5',
					text: '#111111',
					accent: '#c2410c',
					corners: 'pill',
					spacing: 'airy'
				},
				[
					['paper', 'Paper and orange', {}],
					[
						'newsprint',
						'Newsprint',
						{
							background: '#e8e8e3',
							surface: '#dcdcd6',
							text: '#181715',
							accent: '#181715',
							fonts: 'bricolage',
							corners: 'square'
						}
					],
					[
						'white',
						'White and black',
						{
							background: '#ffffff',
							surface: '#f4f4f4',
							text: '#111111',
							accent: '#111111',
							fonts: 'funnel'
						}
					]
				]
			),
			retire(
				style('poster', 'Bottle and yellow', 'poster', 'offwhite-bottle-yellow', {
					fonts: 'bricolage'
				})
			)
		]
	}),
	theme({
		id: 'sheet',
		name: 'Index',
		emoji: '📇',
		family: 'studio',
		for: 'Design studios',
		description:
			'A working document: no big opening, the projects as an index with a preview beside it, small type, everything ruled.',
		presets: [
			style('biro', 'Sheet and biro', 'studio', 'white-link-blue', { fonts: 'host' }),
			style('paper', 'Paper and walnut', 'studio', 'warm-paper-walnut', { fonts: 'newsreader' }),
			style('blueprint', 'Stone and blueprint', 'index', 'stone-blueprint', {
				fonts: 'instrument'
			}),
			style('moss', 'Moss and bone', 'quiet', 'green-black-bone', { fonts: 'geist' })
		]
	}),
	theme({
		id: 'photographer',
		name: 'Frame',
		emoji: '📷',
		family: 'studio',
		for: 'Photographers and filmmakers',
		description:
			'The pictures first: a slideshow with a counter, series as projects, every photograph whole, and how to book a shoot.',
		presets: [
			style('wall', 'Gallery wall', 'quiet', 'three-stones', { fonts: 'instrument' }),
			style('darkroom', 'Darkroom', 'night', 'charcoal-room-sage', { fonts: 'geist' }),
			style('print', 'Paper print', 'editorial', 'warm-paper-walnut', { fonts: 'garamond' })
		]
	}),
	theme({
		id: 'agency',
		name: 'Agency',
		emoji: '✳️',
		family: 'studio',
		for: 'Agencies and creative studios',
		description:
			'Your name as wide as the page, then the work with filters, what you do, the numbers and the clients.',
		presets: [
			style('signal', 'White and signal red', 'index', 'white-signal-red', { fonts: 'geist' }),
			style('cobalt', 'Sand and cobalt', 'editorial', 'cobalt-on-sand', {
				fonts: 'epilogue',
				headings: 'tight'
			}),
			style('olive', 'Bone and olive', 'poster', 'olive-on-bone', { fonts: 'bricolage' })
		]
	}),
	theme({
		id: 'practice',
		name: 'Practice',
		emoji: '📐',
		family: 'studio',
		for: 'Architects',
		description:
			'The buildings large: the first photograph reaching down into the projects, the models laid out as a collage, then how a project runs.',
		presets: [
			style('slate', 'Frost and slate', 'quiet', 'cool-white-slate', { fonts: 'geist' }),
			style('timber', 'Paper and walnut', 'editorial', 'warm-paper-walnut', {
				fonts: 'newsreader'
			}),
			style('clay', 'Clay and pine', 'studio', 'clay-pine', { fonts: 'instrument' }),
			style('evening', 'Green black and bone', 'night', 'green-black-bone', { fonts: 'geist' })
		]
	}),
	theme({
		id: 'interiors',
		name: 'Interiors',
		emoji: '🛋️',
		family: 'studio',
		for: 'Interior designers',
		description:
			'Rooms first: the first photograph reaching down into the rooms below, the materials close up as a collage, then three ways to work together with their prices.',
		presets: [
			style('plaster', 'Plaster and rose', 'soft', 'plaster-rose', { fonts: 'cormorant' }),
			style('limewash', 'Limewash and olive', 'editorial', 'limewash-olive', { fonts: 'fraunces' }),
			style('linen', 'Linen and harbour', 'quiet', 'linen-harbour', { fonts: 'instrument-serif' }),
			style('aubergine', 'Aubergine and plaster', 'night', 'aubergine-plaster', {
				fonts: 'cormorant'
			})
		]
	}),
	theme({
		id: 'plain',
		name: 'Plain',
		emoji: '✨',
		for: 'Anything else',
		description: 'A home page and a contact form, ready to build on.',
		presets: [
			style('clean', 'Sheet and biro', 'product', 'white-link-blue', { heads: 'left' }),
			style('friendly', 'Clay and pine', 'soft', 'clay-pine', { fonts: 'outfit' }),
			style('dark', 'Green black and bone', 'night', 'green-black-bone', { fonts: 'host' })
		],
		retired: [
			...retired({}, [
				['biro', 'Sheet and biro', {}],
				[
					'warm',
					'Paper and orange',
					{ background: '#fbfaf7', surface: '#eeebe5', text: '#111111', accent: '#c2410c' }
				],
				[
					'moss',
					'Sand and moss',
					{
						background: '#ddd6c6',
						surface: '#d2cab8',
						text: '#2a2a26',
						accent: '#4f6238',
						fonts: 'literata'
					}
				]
			]),
			retire(
				style('walnut', 'Paper and walnut', 'editorial', 'warm-paper-walnut', { fonts: 'literata' })
			)
		]
	})
];

export const DEFAULT_THEME = 'plain';

export function themeInfo(id: unknown): ThemeInfo {
	return (
		THEMES.find((entry) => entry.id === id) ?? THEMES.find((entry) => entry.id === DEFAULT_THEME)!
	);
}

/** A style by id: an offered one, or a retired one a site still uses. */
export function findPreset(info: ThemeInfo, presetId: unknown): Preset | undefined {
	return (
		info.presets.find((preset) => preset.id === presetId) ??
		info.retired.find((preset) => preset.id === presetId)
	);
}

/** A theme's style as a whole look: its defaults with the style's tokens on top. */
export function styleLook(info: ThemeInfo, presetId: string): Look {
	return { ...info.defaults, ...pickLook(findPreset(info, presetId)?.look) };
}

/** Small, fast, deterministic: mulberry32. */
function random(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * A random look that still holds together: a direction, a palette made for its
 * ground, and one of its pairings. The same number always gives the same look,
 * so an editor can step through them.
 */
export function shuffleLook(seed: number): Look {
	const next = random(Math.floor(seed) || 1);
	const pick = <T>(list: readonly T[]) => list[Math.floor(next() * list.length)];
	const drawn = pick(DIRECTIONS);
	const paint = pick(PALETTES.filter((entry) => drawn.grounds.includes(entry.ground)));
	const fonts = pick(drawn.fonts.filter((id) => PAIRINGS.some((pairing) => pairing.id === id)));
	return composeLook(drawn.id, paint.id, { fonts });
}

/**
 * The settings field holding a theme's style. One per theme, so switching theme
 * and back keeps the style picked for each.
 */
export function presetFieldName(themeId: string): string {
	return `${themeId}Preset`;
}

/** The look-related part of site settings, as stored (untrusted). */
export interface LookSettings {
	theme?: unknown;
	shuffleSeed?: unknown;
	/** Hand-set tokens. Empty means "from the style". */
	look?: Partial<Record<keyof Look, unknown>> | null;
	/** The header's and footer's hand-set tokens, on their own tabs (HEADER_KEYS, FOOTER_KEYS). */
	headerLook?: Partial<Record<keyof Look, unknown>> | null;
	footerLook?: Partial<Record<keyof Look, unknown>> | null;
	[presetField: string]: unknown;
}

/**
 * The tokens edited on Settings' Header and Footer tabs, beside the header's links
 * and the footer's columns, rather than in Fine-tune. Stored in `headerLook` and
 * `footerLook`; a site saved before the move has them in `look`, which is read
 * first, so they hold until the next save moves them (`moveLookTokens`).
 */
export const HEADER_KEYS: readonly (keyof Look)[] = [
	'header',
	'menu',
	'menuColour',
	'navText',
	'navHover',
	'dropdown',
	'headerScroll',
	'logoSize'
];
export const FOOTER_KEYS: readonly (keyof Look)[] = ['footer'];

/** The three fields that hold hand-set tokens, as one set of them. */
export function handSetLook(settings: LookSettings | null | undefined): Partial<Look> {
	return {
		...pickLook(settings?.look),
		...pickLook(settings?.headerLook),
		...pickLook(settings?.footerLook)
	};
}

/**
 * A site saved before the header and footer tokens had their own fields keeps
 * them in `look`: move them across (a value already in the new field wins), so
 * the Header and Footer tabs show what the site uses. Run on every save.
 */
export function moveLookTokens(
	settings: LookSettings
): Pick<LookSettings, 'look' | 'headerLook' | 'footerLook'> {
	const look = settings.look;
	if (!look) return {};
	const moving = [...HEADER_KEYS, ...FOOTER_KEYS].filter(
		(key) => look[key] !== undefined && look[key] !== null && look[key] !== ''
	);
	if (moving.length === 0) return {};
	const headerLook = { ...settings.headerLook };
	const footerLook = { ...settings.footerLook };
	for (const key of moving) {
		const into = HEADER_KEYS.includes(key) ? headerLook : footerLook;
		if (into[key] === undefined || into[key] === null || into[key] === '') into[key] = look[key];
	}
	const kept = Object.fromEntries(
		Object.entries(look).filter(([key]) => !moving.some((moved) => moved === key))
	);
	return { look: kept, headerLook, footerLook };
}

/** Hand-set tokens, filed into the field each belongs in. */
export function fileLook(tokens: Partial<Look>): {
	look: Partial<Look>;
	headerLook: Partial<Look>;
	footerLook: Partial<Look>;
} {
	const look: Partial<Look> = {};
	const headerLook: Partial<Look> = {};
	const footerLook: Partial<Look> = {};
	for (const key of LOOK_KEYS) {
		if (tokens[key] === undefined) continue;
		const into = HEADER_KEYS.includes(key)
			? headerLook
			: FOOTER_KEYS.includes(key)
				? footerLook
				: look;
		Object.assign(into, { [key]: tokens[key] });
	}
	return { look, headerLook, footerLook };
}

export function presetIdOf(settings: LookSettings): string {
	const info = themeInfo(settings.theme);
	const stored = settings[presetFieldName(info.id)];
	if (stored === SHUFFLE) return SHUFFLE;
	return findPreset(info, stored)?.id ?? info.presets[0].id;
}

/** The style's tokens: a named style's, or the shuffled look for the seed. */
export function presetLook(themeId: unknown, presetId: string, seed: unknown): Partial<Look> {
	if (presetId === SHUFFLE) return shuffleLook(typeof seed === 'number' ? seed : 1);
	return findPreset(themeInfo(themeId), presetId)?.look ?? {};
}

/**
 * The look a site renders with. Three layers, each overriding the last: the
 * theme's defaults, then the chosen style (or a shuffled look), then whatever the
 * owner set by hand. Anything invalid at any layer is ignored, so a stale or
 * hand-written value can never produce CSS we didn't write.
 */
export function resolveLook(settings: LookSettings | null | undefined): Look {
	const info = themeInfo(settings?.theme);
	const preset = presetLook(info.id, presetIdOf(settings ?? {}), settings?.shuffleSeed);
	return { ...info.defaults, ...pickLook(preset), ...handSetLook(settings) };
}

/** The look without the hand-set tokens: what an empty token field falls back to. */
export function baseLook(settings: LookSettings | null | undefined): Look {
	return resolveLook({ ...settings, look: null, headerLook: null, footerLook: null });
}
