/**
 * What custom CSS may aim at: the hooks we promise to keep. Everything else in a
 * theme's markup (`row-*`, `pnl-*`, a block's own class) is ours to change, so a
 * rule written against it can break on any release.
 *
 * One list, read by the CSS fields' help, the AI's guide and the renderer's
 * block hooks (`blockCssName`), so what's documented is what's on the page.
 * Plain TS: schema files import it, and type generation runs them in Node.
 */

/** A block's name in CSS: `menuBlock` → `menu`, `priceList` → `price-list`. */
export function blockCssName(type: string): string {
	return type
		.replace(/Block$/, '')
		.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
		.toLowerCase();
}

export interface CssHook {
	selector: string;
	what: string;
}

/** Every section, by kind and by the one you mean. */
export const BLOCK_HOOKS: CssHook[] = [
	{
		selector: '[data-block-type="faq"]',
		what: 'every section of one kind: hero, features, faq, team, price-list, menu…'
	},
	{
		selector: '[data-variant="cards"]',
		what: 'a section in one of its layouts (with the kind: [data-block-type="testimonials"][data-variant="cards"])'
	},
	{ selector: '#pricing', what: 'one section: give it an anchor under its Advanced settings' },
	{
		selector: '[data-tone="inverse"]',
		what: 'sections on a background colour: canvas, surface, accent, highlight, inverse'
	}
];

/** The parts most sections share. */
export const PART_HOOKS: CssHook[] = [
	{ selector: '.aphex-site', what: 'the whole site' },
	{ selector: '.header, .footer', what: 'the site header and footer' },
	{ selector: '.s-section', what: 'a section’s outer box (padding)' },
	{ selector: '.s-head', what: 'a section’s heading group' },
	{
		selector: '.s-eyebrow, .s-h1, .s-h2, .s-lede',
		what: 'the small label above a heading, the headings, the intro under them'
	},
	{ selector: '.s-card', what: 'cards: features, quotes, plans' },
	{ selector: '.s-media', what: 'photos and videos' },
	{ selector: '.s-btn, .s-primary, .s-secondary', what: 'buttons, the main one, the others' },
	{ selector: '.s-prose', what: 'rich text' },
	{ selector: '.s-input', what: 'form fields' }
];

/** The blog and its posts. */
export const BLOG_HOOKS: CssHook[] = [
	{
		selector: '[data-page="blog"]',
		what: 'the blog page; with its layout: [data-page="blog"][data-layout="spotlight"] (featured, spotlight, pair, list)'
	},
	{
		selector: '[data-post-card]',
		what: 'a post on a list, on the blog and in Latest posts sections; one size: [data-post-card="large"] (normal, large, spotlight, tall, row, plain)'
	},
	{
		selector: '[data-page="post"]',
		what: 'a post’s page; [data-cover="cover"] when its photo is above the title'
	},
	{ selector: '[data-page="post"] .s-h1', what: 'a post’s title' },
	{
		selector: '.post-body',
		what: 'a post’s text and everything in it: .post-figure (photos), .post-bookmark (link previews)'
	},
	{ selector: '[data-part="read-next"]', what: 'the posts to read next, under a post' }
];

/**
 * A custom section's parts in CSS (`[data-part="…"]`), by their names in the
 * editor: `compMarquee` → `moving-row`, `compImage` → `image`.
 */
const PART_NAMES: Record<string, string> = {
	compColumn: 'column',
	compStack: 'stack',
	compGrid: 'grid',
	compBox: 'box',
	compTabs: 'tabs',
	compAccordion: 'accordion',
	compCarousel: 'carousel',
	compMarquee: 'moving-row',
	compLabel: 'label',
	compHeading: 'heading',
	compText: 'text',
	compImage: 'image',
	compVideo: 'video',
	compEmbed: 'embed',
	compMap: 'map',
	compIcon: 'icon',
	compDivider: 'divider',
	compTable: 'table',
	compForm: 'form',
	compButtons: 'buttons',
	compList: 'list',
	compStat: 'stat',
	compQuote: 'quote',
	compRating: 'rating',
	compShape: 'shape',
	compLogos: 'logos',
	compCode: 'code',
	compSpace: 'space',
	compPosts: 'posts'
};

export function partCssName(type: string): string {
	return (
		PART_NAMES[type] ??
		type
			.replace(/^comp/, '')
			.replace(/([a-z0-9])([A-Z])/g, '$1-$2')
			.toLowerCase()
	);
}

/** Inside a custom section: every part, by what it is. */
export const CUSTOM_HOOKS: CssHook[] = [
	{
		selector: '[data-part="box"]',
		what: `one kind of part: ${[...new Set(Object.values(PART_NAMES))].join(', ')}`
	},
	{
		selector: '#story [data-part="image"]',
		what: 'the parts of one custom section: give it an anchor under Advanced'
	},
	{ selector: '[data-part="column"]:nth-child(2)', what: 'one column, by its place' }
];

/**
 * The hooks for one section's or container's own CSS. It reaches only inside
 * itself, so no header or footer, and its rules are written nested (`& .s-card`).
 */
const OUTSIDE = new Set(['.aphex-site', '.header, .footer']);
export const SCOPED_HOOKS: CssHook[] = [
	...PART_HOOKS.filter((hook) => !OUTSIDE.has(hook.selector)),
	CUSTOM_HOOKS[0]
].map((hook) => ({
	...hook,
	selector: hook.selector
		.split(', ')
		.map((one) => `& ${one}`)
		.join(', ')
}));

/**
 * The widths the site's own layouts change at, for @media in custom CSS (inside
 * a section's or container's CSS it applies to that element alone).
 */
export const SCREEN_SIZES = {
	phone: '@media (max-width: 760px)',
	tablet: '@media (min-width: 761px) and (max-width: 1080px)'
} as const;

/** Brand values that follow each section's background. */
export const CSS_VARIABLES = [
	'--bg',
	'--surface',
	'--ink',
	'--accent',
	'--accent2',
	'--radius',
	'--font-heading'
];

const lines = (hooks: CssHook[]) =>
	hooks.map((hook) => `${hook.selector}: ${hook.what}`).join('\n');

/** The reference as plain text, for help and guides. */
export function cssReferenceText(): string {
	return [
		'Sections:',
		lines(BLOCK_HOOKS),
		'',
		'Parts:',
		lines(PART_HOOKS),
		'',
		'Blog:',
		lines(BLOG_HOOKS),
		'',
		'Custom sections:',
		lines(CUSTOM_HOOKS),
		'',
		`Brand variables (they follow each section’s background): ${CSS_VARIABLES.map((name) => `var(${name})`).join(', ')}`,
		'',
		`Screen sizes, as the site's own layouts change: phones ${SCREEN_SIZES.phone}, tablets ${SCREEN_SIZES.tablet}. Inside a section's CSS, @media applies to that section alone: @media (max-width: 760px) { padding: 1rem; }`,
		'',
		'Other class names can change without notice.'
	].join('\n');
}
