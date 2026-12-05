import { PAIRINGS, isFontName } from './fonts';

/**
 * A site's look: the visual half of its brand kit (docs/PLAN.md, "The bet"). The
 * other half lives beside it in site settings: logos, the company's own font files
 * and its voice.
 *
 * The aim is that a real company's look can be *said* in these tokens: its colours
 * with their jobs, its type (any font, at its weight and case), its shapes, how its
 * pages breathe and alternate, how its photographs are treated, its texture and
 * how much things move. A model translating a brand writes these; so does an owner
 * in the admin; so does a theme's style. One spec drives three things so they can't
 * drift: the settings fields (`LOOK_SPEC`), what a stored value may be (`pickLook`
 * drops anything outside the spec), and the CSS (`lookStyle`).
 *
 * Every value is a hex colour, a font family name or one of a closed list, so the
 * CSS written from a look is always ours. Readability is enforced, not trusted:
 * `lookStyle` derives text colours that pass contrast from whatever colours it's
 * given (`fixContrast`). Owners who want more get scoped custom CSS, a separate,
 * explicit rung of the ladder.
 */

export const CORNERS = ['square', 'soft', 'round', 'pill'] as const;
export const SPACING = ['compact', 'comfortable', 'airy'] as const;
export const BUTTONS = ['solid', 'tonal', 'block', 'outline', 'text'] as const;
export const HEADINGS = ['normal', 'tight', 'uppercase', 'wide', 'italic'] as const;
export const PATTERNS = ['none', 'dots', 'grid', 'lines', 'grain'] as const;
export const WEIGHTS = ['300', '400', '500', '600', '700', '800', '900'] as const;
export const SCALES = ['quiet', 'balanced', 'bold', 'huge'] as const;
export const TEXT_SIZES = ['small', 'regular', 'large'] as const;
export const LABELS = ['plain', 'caps', 'mono'] as const;
export const BORDERS = ['none', 'hairline', 'bold'] as const;
export const SHADOWS = ['none', 'soft', 'hard'] as const;
export const WIDTHS = ['narrow', 'regular', 'wide', 'full'] as const;
export const RHYTHMS = ['flat', 'banded', 'contrast'] as const;
export const DIVIDERS = ['none', 'line', 'slant', 'wave', 'swell'] as const;
export const HEADERS = ['simple', 'centered', 'inverse', 'floating', 'split'] as const;
export const NAV_HOVERS = ['underline', 'pill', 'highlight', 'dot'] as const;
export const DROPDOWNS = ['panel', 'mega', 'cards'] as const;
export const HEADER_SCROLLS = ['sticky', 'hide', 'static'] as const;
export const MENUS = ['bar', 'fullscreen', 'button'] as const;
export const MENU_COLOURS = ['page', 'accent', 'inverse'] as const;
export const LOGO_SIZES = ['small', 'medium', 'large'] as const;
export const IMAGE_SHAPES = ['match', 'square', 'round', 'arch'] as const;
export const IMAGE_TONES = ['natural', 'mono', 'warm', 'tint'] as const;
export const MOTIONS = ['none', 'subtle', 'lively'] as const;
export const HEADS = ['left', 'center', 'split'] as const;
export const FOOTERS = ['auto', 'surface', 'inverse'] as const;
export const CARDS_ON_COLOUR = ['tint', 'page'] as const;
export const LINE_COLORS = ['soft', 'ink', 'accent'] as const;
export const BUTTON_TEXT = ['plain', 'heading'] as const;
export const NAV_TEXT = ['plain', 'heading'] as const;
export const BORDER_STYLES = ['solid', 'dashed', 'dotted'] as const;
export const SHADOW_COLORS = ['ink', 'accent', 'accent2'] as const;

export interface Look {
	// Colour
	background: string;
	/** A second ground, one step off the first: bands, cards, panels. */
	surface: string;
	text: string;
	accent: string;
	/** Text on the accent: buttons and accent sections. Empty: black or white, whichever reads. */
	onAccent: string;
	/** A second brand colour: highlight sections, labels, icons. Defaults to the accent. */
	accent2: string;
	/** The dark (or light) band: inverse sections, the footer, an inverse header. */
	inverse: string;
	// Type
	/** A pairing from the list; `headingFont`/`bodyFont` override either face. */
	fonts: string;
	/** Any family on Bunny/Google Fonts, or one uploaded under Fonts. Empty: the pairing's. */
	headingFont: string;
	bodyFont: string;
	headingWeight: (typeof WEIGHTS)[number];
	headings: (typeof HEADINGS)[number];
	scale: (typeof SCALES)[number];
	/** Paragraph size: small reads like a document or an index (studio sites), large like a magazine. */
	textSize: (typeof TEXT_SIZES)[number];
	labels: (typeof LABELS)[number];
	/** How a section's heading and intro sit: on the left, centred, or heading left and intro right. */
	heads: (typeof HEADS)[number];
	// Shape
	corners: (typeof CORNERS)[number];
	buttons: (typeof BUTTONS)[number];
	/** Button labels in the text face, or in the heading face with its weight and case. */
	buttonText: (typeof BUTTON_TEXT)[number];
	/** The header menu in the text face, or in the heading face with its weight and case. */
	navText: (typeof NAV_TEXT)[number];
	/** How a menu link shows the pointer and the page you're on: a line drawn under it, a snug pill, a marker behind it, or a dot. */
	navHover: (typeof NAV_HOVERS)[number];
	/** A menu item's dropdown: a small card under it, the width of the page in big words, or the width of the page in photo cards. */
	dropdown: (typeof DROPDOWNS)[number];
	/** The header as the page scrolls: kept on top, out of the way until you scroll back up, or left at the top of the page. */
	headerScroll: (typeof HEADER_SCROLLS)[number];
	borders: (typeof BORDERS)[number];
	borderStyle: (typeof BORDER_STYLES)[number];
	/** The colour of the lines the brand draws: faint, the text colour, or the accent. */
	lineColor: (typeof LINE_COLORS)[number];
	shadows: (typeof SHADOWS)[number];
	shadowColor: (typeof SHADOW_COLORS)[number];
	/** Cards on a coloured section: tinted with it, or the page's own colours laid on it. */
	cardsOnColour: (typeof CARDS_ON_COLOUR)[number];
	// Layout
	spacing: (typeof SPACING)[number];
	width: (typeof WIDTHS)[number];
	rhythm: (typeof RHYTHMS)[number];
	divider: (typeof DIVIDERS)[number];
	header: (typeof HEADERS)[number];
	/** How the menu opens: a panel under the bar on phones, a full-screen menu on phones, or a Menu button at every size. */
	menu: (typeof MENUS)[number];
	/** The full-screen menu's ground. */
	menuColour: (typeof MENU_COLOURS)[number];
	footer: (typeof FOOTERS)[number];
	logoSize: (typeof LOGO_SIZES)[number];
	// Images, texture, motion
	imageShape: (typeof IMAGE_SHAPES)[number];
	imageTone: (typeof IMAGE_TONES)[number];
	pattern: (typeof PATTERNS)[number];
	motion: (typeof MOTIONS)[number];
}

type Choice = { title: string; value: string };
type Kind = 'color' | 'font' | 'choice';

export interface TokenSpec {
	title: string;
	kind: Kind;
	/** The settings tab section it sits in. */
	section: 'Colour' | 'Type' | 'Shape' | 'Layout' | 'Images and texture';
	description?: string;
	options: Choice[];
}

const choices = (...pairs: [string, string][]): Choice[] =>
	pairs.map(([value, title]) => ({ value, title }));

/** What each token is, for the settings UI and for a model writing one. Order here is the order in the admin. */
export const LOOK_SPEC: { [K in keyof Look]: TokenSpec } = {
	background: { title: 'Background', kind: 'color', section: 'Colour', options: [] },
	surface: {
		title: 'Second background',
		kind: 'color',
		section: 'Colour',
		description: 'For bands and cards. Usually close to the background.',
		options: []
	},
	text: { title: 'Text', kind: 'color', section: 'Colour', options: [] },
	accent: {
		title: 'Accent',
		kind: 'color',
		section: 'Colour',
		description: 'The main button, links and the focus ring.',
		options: []
	},
	onAccent: {
		title: 'Text on the accent',
		kind: 'color',
		section: 'Colour',
		description:
			'Button text, and text on accent-coloured sections. Empty: black or white, whichever reads best. Adjusted if it can’t be read on the accent.',
		options: []
	},
	accent2: {
		title: 'Second accent',
		kind: 'color',
		section: 'Colour',
		description:
			'A second brand colour, for highlight sections, labels and icons. Leave empty to use the accent.',
		options: []
	},
	inverse: {
		title: 'Inverse',
		kind: 'color',
		section: 'Colour',
		description: 'The colour of contrasting sections and the footer. Often the text colour.',
		options: []
	},
	fonts: {
		title: 'Fonts',
		kind: 'choice',
		section: 'Type',
		description: 'A heading face and a text face that belong together.',
		options: PAIRINGS.map((pairing) => ({ title: pairing.title, value: pairing.id }))
	},
	headingFont: {
		title: 'Heading font',
		kind: 'font',
		section: 'Type',
		description:
			'Any font on fonts.google.com, by name, or one you’ve uploaded under Fonts. Empty: the pairing’s.',
		options: []
	},
	bodyFont: {
		title: 'Text font',
		kind: 'font',
		section: 'Type',
		description: 'As above, for paragraphs.',
		options: []
	},
	headingWeight: {
		title: 'Heading weight',
		kind: 'choice',
		section: 'Type',
		options: choices(
			['300', 'Light'],
			['400', 'Regular'],
			['500', 'Medium'],
			['600', 'Semibold'],
			['700', 'Bold'],
			['800', 'Extra bold'],
			['900', 'Black']
		)
	},
	headings: {
		title: 'Headings',
		kind: 'choice',
		section: 'Type',
		options: choices(
			['normal', 'Normal'],
			['tight', 'Tight'],
			['uppercase', 'Capitals'],
			['wide', 'Spaced capitals'],
			['italic', 'Italic']
		)
	},
	scale: {
		title: 'Heading size',
		kind: 'choice',
		section: 'Type',
		options: choices(
			['quiet', 'Quiet'],
			['balanced', 'Balanced'],
			['bold', 'Big'],
			['huge', 'Huge']
		)
	},
	textSize: {
		title: 'Text size',
		kind: 'choice',
		section: 'Type',
		description: 'Small reads like a catalogue or an index; large like a magazine.',
		options: choices(['small', 'Small'], ['regular', 'Regular'], ['large', 'Large'])
	},
	labels: {
		title: 'Small labels',
		kind: 'choice',
		section: 'Type',
		description: 'The short line above a heading, tags and prices.',
		options: choices(['plain', 'Plain'], ['caps', 'Small capitals'], ['mono', 'Typewriter'])
	},
	heads: {
		title: 'Section headings',
		kind: 'choice',
		section: 'Type',
		description: 'Split: the heading on the left and its intro on the right.',
		options: choices(['left', 'Left'], ['center', 'Centred'], ['split', 'Split'])
	},
	corners: {
		title: 'Corners',
		kind: 'choice',
		section: 'Shape',
		description: 'Pill: round corners, and buttons rounded at the ends.',
		options: choices(['square', 'Square'], ['soft', 'Soft'], ['round', 'Round'], ['pill', 'Pill'])
	},
	buttons: {
		title: 'Buttons',
		kind: 'choice',
		section: 'Shape',
		description: 'Underlined text: buttons drawn as plain links, for portfolios and studio sites.',
		options: choices(
			['solid', 'Solid'],
			['tonal', 'Tonal'],
			['block', 'Block'],
			['outline', 'Outline'],
			['text', 'Underlined text']
		)
	},
	buttonText: {
		title: 'Button lettering',
		kind: 'choice',
		section: 'Shape',
		description: 'Heading font: set the way headings are, in their weight and case.',
		options: choices(['plain', 'Text font'], ['heading', 'Heading font'])
	},
	borders: {
		title: 'Borders',
		kind: 'choice',
		section: 'Shape',
		options: choices(['none', 'None'], ['hairline', 'Hairline'], ['bold', 'Bold'])
	},
	borderStyle: {
		title: 'Border line',
		kind: 'choice',
		section: 'Shape',
		options: choices(['solid', 'Solid'], ['dashed', 'Dashed'], ['dotted', 'Dotted'])
	},
	lineColor: {
		title: 'Line colour',
		kind: 'choice',
		section: 'Shape',
		description: 'Borders, dividers and the outline of a chosen item.',
		options: choices(['soft', 'Faint'], ['ink', 'Text'], ['accent', 'Accent'])
	},
	shadows: {
		title: 'Shadows',
		kind: 'choice',
		section: 'Shape',
		description: 'Hard: a solid shadow, offset to one side.',
		options: choices(['none', 'None'], ['soft', 'Soft'], ['hard', 'Hard'])
	},
	shadowColor: {
		title: 'Hard shadow colour',
		kind: 'choice',
		section: 'Shape',
		options: choices(['ink', 'Text'], ['accent', 'Accent'], ['accent2', 'Second accent'])
	},
	cardsOnColour: {
		title: 'Cards on coloured sections',
		kind: 'choice',
		section: 'Shape',
		description: 'Tinted with the section’s colour, or in the page’s own colours laid on top.',
		options: choices(['tint', 'Tinted'], ['page', 'Page colours'])
	},
	spacing: {
		title: 'Spacing',
		kind: 'choice',
		section: 'Layout',
		options: choices(['compact', 'Compact'], ['comfortable', 'Comfortable'], ['airy', 'Airy'])
	},
	width: {
		title: 'Page width',
		kind: 'choice',
		section: 'Layout',
		description: 'Full: to the edges of the screen, with a margin.',
		options: choices(
			['narrow', 'Narrow'],
			['regular', 'Regular'],
			['wide', 'Wide'],
			['full', 'Full']
		)
	},
	rhythm: {
		title: 'Section rhythm',
		kind: 'choice',
		section: 'Layout',
		description:
			'How sections alternate when a section’s own background is “Automatic”: all on the background, alternating with the second background, or alternating with the inverse colour.',
		options: choices(['flat', 'Flat'], ['banded', 'Banded'], ['contrast', 'Contrast'])
	},
	divider: {
		title: 'Between sections',
		kind: 'choice',
		section: 'Layout',
		options: choices(
			['none', 'Nothing'],
			['line', 'A line'],
			['slant', 'A slanted edge'],
			['wave', 'Waves'],
			['swell', 'One long swell']
		)
	},
	header: {
		title: 'Header',
		kind: 'choice',
		section: 'Layout',
		description:
			'Simple: logo left, menu across the middle. Split: the menu beside the logo, buttons at the far end. Centred: logo centred above the menu. Floating: a rounded bar floating over the page. Inverse: on the inverse colour.',
		options: choices(
			['simple', 'Simple'],
			['split', 'Split'],
			['centered', 'Centred'],
			['floating', 'Floating'],
			['inverse', 'Inverse']
		)
	},
	menu: {
		title: 'Menu',
		kind: 'choice',
		section: 'Layout',
		description:
			'In the bar: links across the header; on phones they drop down under it. Full screen on phones: the same, but phones open a full-screen menu with big links. Menu button: a Menu button at every size that opens the full-screen menu, for a clean header.',
		options: choices(
			['bar', 'In the bar'],
			['fullscreen', 'Full screen on phones'],
			['button', 'Menu button']
		)
	},
	menuColour: {
		title: 'Full-screen menu colour',
		kind: 'choice',
		section: 'Layout',
		options: choices(['page', 'Background'], ['accent', 'Accent'], ['inverse', 'Inverse'])
	},
	footer: {
		title: 'Footer',
		kind: 'choice',
		section: 'Layout',
		description:
			'Automatic: on the inverse colour when sections alternate with it or the header sits on it. Otherwise on the second background or the inverse colour.',
		options: choices(
			['auto', 'Automatic'],
			['surface', 'Second background'],
			['inverse', 'Inverse']
		)
	},
	navText: {
		title: 'Menu lettering',
		kind: 'choice',
		section: 'Layout',
		description: 'Heading font: set the way headings are, in their weight and case.',
		options: choices(['plain', 'Text font'], ['heading', 'Heading font'])
	},
	navHover: {
		title: 'Menu links',
		kind: 'choice',
		section: 'Layout',
		description: 'How a menu link answers the pointer, and marks the page you’re on.',
		options: choices(
			['underline', 'A line under it'],
			['pill', 'A pill'],
			['highlight', 'A marker'],
			['dot', 'A dot']
		)
	},
	dropdown: {
		title: 'Dropdowns',
		kind: 'choice',
		section: 'Layout',
		description:
			'For a menu item with links under it. Small: a card under the item. Big words: a panel across the page, the links set large. Photos: a panel across the page, a card with a photo for each link (give each link a photo; without any it shows big words).',
		options: choices(['panel', 'Small'], ['mega', 'Big words'], ['cards', 'Photos'])
	},
	headerScroll: {
		title: 'When you scroll',
		kind: 'choice',
		section: 'Layout',
		description:
			'Stays on top: always there. Comes back: slides away as you read down, back as soon as you scroll up. Scrolls away: only at the top of the page.',
		options: choices(
			['sticky', 'Stays on top'],
			['hide', 'Comes back on scroll up'],
			['static', 'Scrolls away']
		)
	},
	logoSize: {
		title: 'Logo size',
		kind: 'choice',
		section: 'Layout',
		options: choices(['small', 'Small'], ['medium', 'Medium'], ['large', 'Large'])
	},
	imageShape: {
		title: 'Photo shape',
		kind: 'choice',
		section: 'Images and texture',
		description: 'Match: the same corners as everything else.',
		options: choices(
			['match', 'Match'],
			['square', 'Square'],
			['round', 'Very round'],
			['arch', 'Arch']
		)
	},
	imageTone: {
		title: 'Photo treatment',
		kind: 'choice',
		section: 'Images and texture',
		description: 'Tinted: washed with the accent colour.',
		options: choices(
			['natural', 'Natural'],
			['mono', 'Black and white'],
			['warm', 'Warm film'],
			['tint', 'Tinted']
		)
	},
	pattern: {
		title: 'Background texture',
		kind: 'choice',
		section: 'Images and texture',
		options: choices(
			['none', 'None'],
			['dots', 'Dots'],
			['grid', 'Grid paper'],
			['lines', 'Ruled lines'],
			['grain', 'Paper grain']
		)
	},
	motion: {
		title: 'Motion',
		kind: 'choice',
		section: 'Images and texture',
		description: 'Lively: sections rise in as you scroll.',
		options: choices(['none', 'Still'], ['subtle', 'Subtle'], ['lively', 'Lively'])
	}
};

export const LOOK_KEYS = Object.keys(LOOK_SPEC) as (keyof Look)[];

/** Tokens added after the first themes: a stored or preset look may lack them. */
export const LOOK_DEFAULTS: Pick<
	Look,
	| 'accent2'
	| 'onAccent'
	| 'inverse'
	| 'headingFont'
	| 'bodyFont'
	| 'headingWeight'
	| 'scale'
	| 'textSize'
	| 'labels'
	| 'heads'
	| 'borders'
	| 'borderStyle'
	| 'lineColor'
	| 'shadows'
	| 'shadowColor'
	| 'cardsOnColour'
	| 'buttonText'
	| 'navText'
	| 'navHover'
	| 'dropdown'
	| 'headerScroll'
	| 'width'
	| 'rhythm'
	| 'divider'
	| 'header'
	| 'menu'
	| 'menuColour'
	| 'footer'
	| 'logoSize'
	| 'imageShape'
	| 'imageTone'
	| 'motion'
> = {
	// Empty colours are derived (accent2 → accent, inverse → text) in `lookStyle`.
	accent2: '',
	onAccent: '',
	inverse: '',
	headingFont: '',
	bodyFont: '',
	headingWeight: '500',
	scale: 'balanced',
	textSize: 'regular',
	labels: 'plain',
	heads: 'left',
	borders: 'hairline',
	borderStyle: 'solid',
	lineColor: 'soft',
	shadows: 'none',
	shadowColor: 'ink',
	cardsOnColour: 'tint',
	buttonText: 'plain',
	navText: 'plain',
	navHover: 'underline',
	dropdown: 'panel',
	headerScroll: 'sticky',
	width: 'regular',
	rhythm: 'flat',
	divider: 'none',
	header: 'simple',
	menu: 'bar',
	menuColour: 'page',
	footer: 'auto',
	logoSize: 'medium',
	imageShape: 'match',
	imageTone: 'natural',
	motion: 'subtle'
};

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: unknown): value is string {
	return typeof value === 'string' && HEX.test(value.trim());
}

/** Is `value` a valid value for token `key`? */
export function validToken<K extends keyof Look>(key: K, value: unknown): value is Look[K] {
	const spec = LOOK_SPEC[key];
	if (spec.kind === 'color') return isHexColor(value);
	if (spec.kind === 'font') return isFontName(value);
	return typeof value === 'string' && spec.options.some((option) => option.value === value);
}

/** Only the valid tokens of an untrusted object (a stored look, a preset, a template, a model's output). */
export function pickLook(input: unknown): Partial<Look> {
	if (!input || typeof input !== 'object') return {};
	const out: Partial<Look> = {};
	for (const key of LOOK_KEYS) {
		const value = (input as Record<string, unknown>)[key];
		if (typeof value === 'string' && validToken(key, value.trim())) {
			(out as Record<string, string>)[key] = value.trim();
		}
	}
	return out;
}

// ---------------------------------------------------------------------------
// Colour arithmetic
// ---------------------------------------------------------------------------

function rgb(hex: string): [number, number, number] {
	const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, (c) => c + c) : hex;
	return [0, 1, 2].map((i) => parseInt(full.slice(1 + i * 2, 3 + i * 2), 16)) as [
		number,
		number,
		number
	];
}

function toHex([r, g, b]: [number, number, number]): string {
	return (
		'#' +
		[r, g, b]
			.map((v) =>
				Math.round(Math.min(255, Math.max(0, v)))
					.toString(16)
					.padStart(2, '0')
			)
			.join('')
	);
}

/** `a` moved `amount` (0–1) of the way to `b`. */
export function mix(a: string, b: string, amount: number): string {
	const [x, y] = [rgb(a), rgb(b)];
	return toHex([0, 1, 2].map((i) => x[i] + (y[i] - x[i]) * amount) as [number, number, number]);
}

function linear(value: number): number {
	const v = value / 255;
	return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
	const [r, g, b] = rgb(hex);
	return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

export function contrast(a: string, b: string): number {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

/** Near-white or near-black, whichever reads better on `hex`. */
export function readableOn(hex: string): string {
	return contrast(hex, '#ffffff') >= contrast(hex, '#111111') ? '#ffffff' : '#111111';
}

/**
 * `color`, moved toward black (on a light ground) or white (on a dark one) until
 * it reaches `ratio`. A brand colour that already passes comes back unchanged;
 * one that doesn't keeps its hue: a light orange becomes a burnt orange, never
 * the orange mixed with the text colour (orange and blue make mauve).
 */
export function legibleOn(
	color: string,
	ground: string,
	ratio: number,
	ink = luminance(ground) > 0.4 ? '#000000' : '#ffffff'
): string {
	if (contrast(color, ground) >= ratio) return color;
	for (let step = 1; step <= 20; step++) {
		const candidate = mix(color, ink, step / 20);
		if (contrast(candidate, ground) >= ratio) return candidate;
	}
	return readableOn(ground);
}

/** Is the background dark? */
export function isDark(look: Pick<Look, 'background'>): boolean {
	return luminance(look.background) < 0.2;
}

// ---------------------------------------------------------------------------
// The colours a site actually draws with, readable whatever it was given.
// ---------------------------------------------------------------------------

export interface Palette {
	bg: string;
	surface: string;
	ink: string;
	accent: string;
	onAccent: string;
	/** The accent as text on the background (eyebrows, links): 4.5:1. */
	accentText: string;
	/** The accent as very large text (display headings, big figures): 3:1, as large text needs. */
	accentLarge: string;
	accent2: string;
	onAccent2: string;
	accent2Text: string;
	inverse: string;
	onInverse: string;
	/** The accent where it sits on the inverse colour (buttons, links): 3:1 at least. */
	accentOnInverse: string;
	onAccentOnInverse: string;
}

/**
 * Contrast is fixed here, never trusted: a model, a hand-set token or a stale
 * preset can name any colours, and the page stays readable. Brand colours that
 * pass are used exactly as given.
 */
export function fixContrast(look: Look): Palette {
	const bg = look.background;
	const ink = legibleOn(look.text, bg, 4.5);
	// Text sits on the surface too; a surface it can't be read on gives way.
	const surface = contrast(ink, look.surface) >= 4.5 ? look.surface : mix(bg, ink, 0.05);
	const accent = look.accent;
	const accent2 = look.accent2 || accent;
	const inverse = look.inverse || ink;
	const onInverse = contrast(bg, inverse) >= 4.5 ? bg : readableOn(inverse);
	const accentOnInverse =
		contrast(accent, inverse) >= 3 ? accent : contrast(accent2, inverse) >= 3 ? accent2 : onInverse;
	// The brand's own choice when it can be read on the accent; otherwise black or white.
	const onAccent = look.onAccent ? legibleOn(look.onAccent, accent, 4.5) : readableOn(accent);
	return {
		bg,
		surface,
		ink,
		accent,
		onAccent,
		accentText: legibleOn(accent, bg, 4.5),
		accentLarge: legibleOn(accent, bg, 3),
		accent2,
		onAccent2: readableOn(accent2),
		accent2Text: legibleOn(accent2, bg, 4.5),
		inverse,
		onInverse,
		accentOnInverse,
		// On an inverse section the button may be another colour; the choice holds only where it's still the accent.
		onAccentOnInverse: accentOnInverse === accent ? onAccent : readableOn(accentOnInverse)
	};
}

// ---------------------------------------------------------------------------
// CSS
// ---------------------------------------------------------------------------

const RADIUS: Record<Look['corners'], [string, string]> = {
	square: ['0px', '2px'],
	soft: ['8px', '8px'],
	round: ['16px', '12px'],
	pill: ['16px', '999px']
};

export const SPACE: Record<Look['spacing'], string> = {
	compact: '0.8',
	comfortable: '1',
	airy: '1.3'
};
const SCALE: Record<Look['scale'], number> = { quiet: 0.82, balanced: 1, bold: 1.2, huge: 1.45 };
const TEXT_SIZE: Record<Look['textSize'], string> = {
	small: '0.875rem',
	regular: '1.0625rem',
	large: '1.1875rem'
};
export const WIDTH: Record<Look['width'], string> = {
	narrow: '64rem',
	regular: '74rem',
	wide: '86rem',
	full: '120rem'
};
/**
 * The margin either side, both together. Full width keeps Wide's margin up to a
 * 1600px screen, so it is never narrower than Wide, then lets the margin grow with
 * the screen, as edge-to-edge sites do on big monitors.
 */
export const GUTTER: Record<Look['width'], string> = {
	narrow: '2.5rem',
	regular: '2.5rem',
	wide: '2.5rem',
	full: 'clamp(2.5rem, calc(2.5rem + (100vw - 100rem) / 4), 10rem)'
};
const LOGO: Record<Look['logoSize'], string> = {
	small: '1.9rem',
	medium: '2.4rem',
	large: '3.4rem'
};

/** CSS custom properties for the site's root element. Font stacks come from `fonts.ts`. */
export function lookStyle(look: Look, faces: { heading: string; body: string }): string {
	const [radius, buttonRadius] = RADIUS[look.corners] ?? RADIUS.soft;
	const p = fixContrast(look);
	const scale = SCALE[look.scale] ?? 1;
	const vars: Record<string, string> = {
		// The brand's colours: fixed. Section tones (site.css) remap the working ones below from these.
		'--brand-bg': p.bg,
		'--brand-surface': p.surface,
		'--brand-ink': p.ink,
		'--brand-accent': p.accent,
		'--brand-on-accent': p.onAccent,
		'--brand-accent-text': p.accentText,
		'--brand-accent-large': p.accentLarge,
		'--brand-accent2': p.accent2,
		'--brand-on-accent2': p.onAccent2,
		'--brand-accent2-text': p.accent2Text,
		'--brand-inverse': p.inverse,
		'--brand-on-inverse': p.onInverse,
		'--brand-accent-on-inverse': p.accentOnInverse,
		'--brand-on-accent-on-inverse': p.onAccentOnInverse,
		// The working colours, which blocks and custom CSS use.
		'--bg': p.bg,
		'--surface': p.surface,
		'--ink': p.ink,
		'--accent': p.accent,
		'--on-accent': p.onAccent,
		'--accent-text': p.accentText,
		'--accent-large': p.accentLarge,
		'--accent2': p.accent2,
		'--on-accent2': p.onAccent2,
		'--accent2-text': p.accent2Text,
		'--font-heading': faces.heading,
		'--font-body': faces.body,
		'--heading-weight': look.headingWeight,
		'--radius': radius,
		'--radius-button': buttonRadius,
		'--space': SPACE[look.spacing] ?? '1',
		'--type-scale': String(scale),
		'--text-size': TEXT_SIZE[look.textSize] ?? TEXT_SIZE.regular,
		// h2 and below grow by less than the display size, so a huge h1 doesn't make every heading shout.
		'--type-scale-2': String(1 + (scale - 1) * 0.55),
		'--container': WIDTH[look.width] ?? WIDTH.regular,
		'--gutter': GUTTER[look.width] ?? GUTTER.regular,
		'--logo-height': LOGO[look.logoSize] ?? LOGO.medium
	};
	return Object.entries(vars)
		.map(([key, value]) => `${key}: ${value}`)
		.join('; ');
}

/** The choice tokens, as data attributes on the site's root, for site.css. */
export function lookAttributes(look: Look): Record<string, string> {
	return {
		'data-buttons': look.buttons,
		'data-headings': look.headings,
		'data-pattern': look.pattern,
		'data-labels': look.labels,
		'data-borders': look.borders,
		'data-border-style': look.borderStyle,
		'data-line': look.lineColor,
		'data-shadows': look.shadows,
		'data-shadow-color': look.shadowColor,
		'data-cards': look.cardsOnColour,
		'data-button-text': look.buttonText,
		'data-nav-text': look.navText,
		'data-nav-hover': look.navHover,
		'data-dropdown': look.dropdown,
		'data-header-scroll': look.headerScroll,
		'data-heads': look.heads,
		'data-divider': look.divider,
		'data-header': look.header,
		'data-menu': look.menu,
		'data-image-shape': look.imageShape,
		'data-image-tone': look.imageTone,
		'data-motion': look.motion
	};
}
