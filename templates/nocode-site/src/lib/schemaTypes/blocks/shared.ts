import {
	parentOf,
	type Field,
	type FieldVisibilityContext,
	type ListOptionIcon,
	type PreviewConfig,
	type TypeReference
} from '@aphexcms/cms-core';
import { TONE_OPTIONS } from '../../site/tones';
import { Ban, FoldVertical, UnfoldVertical } from '@lucide/svelte';
import { LOOK_SPEC } from '../../themes/look';
import { AUTOMATIC, LOOK_ICONS } from '../look-icons';

/**
 * Fields many blocks share. The block vocabulary is shared by every theme and every
 * template (docs/PLAN.md): themes change how a block looks, never what it stores,
 * which is what lets a site switch theme without losing anything and lets a whole
 * site be written as JSON.
 *
 * Copy is plain strings wherever a sentence or two is enough (headings, intros,
 * quotes, prices). Rich text only where a block is genuinely prose. Strings are
 * what template slots ({{business.name}}) and an API or agent fill most reliably.
 */

/** The block's layout. Each block lists its own; every theme styles every one. */
export function variantField(
	variants: { title: string; value: string }[],
	initialValue = variants[0].value,
	/** A picture of each layout (./pictures): with them, the layouts are picked from cards. */
	drawings?: Record<string, ListOptionIcon>
): Field {
	return {
		// `variant`, never `type`: `type` is a reserved column, nested fields included.
		name: 'variant',
		type: 'string',
		title: 'Layout',
		initialValue,
		// The type generator stubs Svelte files, so a drawing may be missing there.
		list: drawings
			? variants.map((variant) => ({ ...variant, icon: drawings?.[variant.value] }))
			: variants,
		options: { layout: drawings ? 'cards' : 'dropdown' }
	};
}

/**
 * A block's row in the page editor: what it is ("Hero"), then its layout as the
 * owner picked it ("Split image", not the stored "split") and its heading, so two
 * Features blocks can be told apart. The heading's *emphasis* marks are dropped.
 * `select.fallback` is read when there's no heading: a Menu block's menu name.
 * A block with its own `prepare` keeps it.
 */
export function blockPreview<
	T extends { title?: string; fields?: readonly unknown[]; preview?: PreviewConfig }
>(block: T): T {
	const preview = block.preview;
	if (!preview || preview.prepare) return block;
	const field = (
		block.fields as { name?: string; list?: { title: string; value: string }[] }[] | undefined
	)?.find((f) => f.name === 'variant');
	const names = new Map((field?.list ?? []).map((option) => [option.value, option.title]));
	const label = preview.title ?? block.title;
	const select: Record<string, string> = { ...(preview.select as Record<string, string>) };
	if (field) select.layout = 'variant';
	if (select.subtitle === 'variant') delete select.subtitle;
	const text = (value: unknown) =>
		typeof value === 'string' && value.trim()
			? value.replace(/\*/g, '').replace(/\s+/g, ' ').trim()
			: undefined;
	return {
		...block,
		preview: {
			select,
			prepare: (selection: Record<string, unknown>) => {
				const layout =
					typeof selection.layout === 'string'
						? (names.get(selection.layout) ?? selection.layout)
						: undefined;
				const parts = [
					layout,
					text(selection.title) ?? text(selection.fallback),
					text(selection.subtitle)
				].filter(Boolean);
				return {
					title: label,
					subtitle: parts.length ? parts.join(' · ') : undefined,
					media: selection.media as string | undefined
				};
			}
		}
	};
}

/** The name blocks used before every block had `blockPreview`. */
export const showLayoutName = blockPreview;

/**
 * The block (or object) that owns an array item, for an item's field that only
 * matters in some of its block's layouts. Empty when there's none.
 */
export const ownerOf = ({
	siblingData,
	documentData
}: FieldVisibilityContext): Record<string, unknown> => parentOf(documentData, siblingData) ?? {};

export const eyebrowField: Field = {
	name: 'eyebrow',
	type: 'string',
	title: 'Eyebrow',
	description: 'A short label above the heading, like “Pricing” or “How it works”.'
};

export const headingField: Field = { name: 'heading', type: 'string', title: 'Heading' };

export const introField: Field = { name: 'intro', type: 'text', title: 'Intro', rows: 3 };

/**
 * A section's old name for its intro, kept until stored pages are moved over
 * (scripts/tidy-sections.mjs). Shown only while it still holds text, so an owner
 * can see it and move it; the page draws it until then.
 */
export function movedField(name: string, title: string): Field {
	return {
		name,
		type: 'text',
		title,
		rows: 3,
		description: 'Moved to Intro: copy this text into Intro, then clear it.',
		deprecated: { reason: 'Use "intro", the text under every section heading.' },
		hidden: ({ siblingData }) => !siblingData?.[name]
	};
}

/**
 * How a section's heading sits and how big it is, one folded group under the
 * heading. Automatic follows the brand's `heads` token, so a section only says
 * something here when it should stand apart from its neighbours.
 */
export const headStyleField: Field = {
	name: 'head',
	type: 'object',
	title: 'Heading layout',
	description:
		'Where the heading sits and how big it is. Automatic follows your brand and this layout. Where a layout has no room for a column beside the heading, it sits Left.',
	options: { collapsed: true },
	fields: [
		{
			name: 'layout',
			type: 'string',
			title: 'Heading sits',
			initialValue: 'auto',
			list: [
				{ title: 'Automatic', value: 'auto' },
				{ title: 'Left, above the content', value: 'left' },
				{ title: 'Centred', value: 'center' },
				{ title: 'Heading left, intro right', value: 'split' },
				{ title: 'In a column beside the content', value: 'side' }
			],
			options: { layout: 'dropdown' }
		},
		{
			name: 'size',
			type: 'string',
			title: 'Heading size',
			initialValue: 'normal',
			list: [
				{ title: 'Normal', value: 'normal' },
				{ title: 'Large', value: 'large' },
				{ title: 'Display: as big as a hero', value: 'display' }
			],
			options: { layout: 'radio' }
		}
	]
};

/**
 * The heading group for a block whose words sit in one column of their own (a
 * photo beside them, a card, a band): only left or centred and a size, since a
 * split or a side column has no room there. Same `head` shape as above.
 */
export const headAlignField: Field = {
	...headStyleField,
	description: 'Left or centred, and how big. Automatic is how this layout normally sits.',
	fields: [
		{
			name: 'layout',
			type: 'string',
			title: 'Heading sits',
			initialValue: 'auto',
			list: [
				{ title: 'Automatic', value: 'auto' },
				{ title: 'Left', value: 'left' },
				{ title: 'Centred', value: 'center' }
			],
			options: { layout: 'radio' }
		},
		(headStyleField as { fields: Field[] }).fields[1]
	]
} as Field;

/** Left or centred, for a block of running text. */
export const alignField: Field = {
	name: 'align',
	type: 'string',
	title: 'Text sits',
	initialValue: 'left',
	list: [
		{ title: 'Left', value: 'left' },
		{ title: 'Centred', value: 'center' }
	],
	options: { layout: 'radio' }
};

const SIDE_CHOICES = [
	{ title: 'Automatic', value: 'auto', icon: AUTOMATIC },
	{ title: 'None', value: 'none', icon: Ban },
	{ title: 'Less', value: 'small', icon: FoldVertical },
	{ title: 'More', value: 'large', icon: UnfoldVertical }
];
/** Site style's own choices (Page width, Spacing) and icons, with Automatic first: one list wherever they're offered. */
// The icons are read into `icons` first: the type generator rewrites `icon: <name>`
// to `icon: undefined`, which `icons?.[…]` survives and `LOOK_ICONS[key]` does not.
const overStyle = <K extends 'width' | 'spacing'>(key: K) => {
	const icons = LOOK_ICONS[key] as Partial<Record<string, typeof AUTOMATIC>> | undefined;
	return [
		{ title: 'Automatic', value: 'auto', icon: AUTOMATIC },
		...LOOK_SPEC[key].options.map((option) => ({ ...option, icon: icons?.[option.value] }))
	];
};
const WIDTH_CHOICES = overStyle('width');
const SPACING_CHOICES = overStyle('spacing');
/** Picked from tabs, each choice with its icon and title. */
const TABS = { layout: 'tabs', showTitles: true } as const;

/**
 * A section's own space and width (lib/site/spacing.ts). Automatic keeps the
 * page's, which keeps the brand's. Every block has it, added by
 * `withSectionFieldsets`, so no block can forget it.
 */
export const sectionSpacingField: Field = {
	name: 'spacing',
	type: 'object',
	title: 'Space and width',
	description:
		'Space above and below this section, and how wide its contents run. Automatic follows the page.',
	fields: [
		{
			name: 'top',
			type: 'string',
			title: 'Space above',
			initialValue: 'auto',
			list: SIDE_CHOICES,
			options: TABS
		},
		{
			name: 'bottom',
			type: 'string',
			title: 'Space below',
			initialValue: 'auto',
			list: SIDE_CHOICES,
			options: TABS
		},
		{
			name: 'width',
			type: 'string',
			title: 'Width',
			initialValue: 'auto',
			list: WIDTH_CHOICES,
			options: TABS
		}
	]
};

/** Hides the section on phones (site.css), for one that only works on a wide screen. */
export const hideOnPhonesField: Field = {
	name: 'hideOnPhones',
	type: 'boolean',
	title: 'Hide on phones',
	description:
		'Shown on tablets and computers only. For a section that doesn’t work on a small screen, or says what another one already does there.',
	initialValue: false
};

/** A page's width and spacing, over the brand's (Site style). */
export const pageLayoutField: Field = {
	name: 'layout',
	type: 'object',
	title: 'Width and spacing',
	description: 'For this page only. Automatic follows your Site style.',
	options: { collapsed: true },
	fields: [
		{
			name: 'width',
			type: 'string',
			title: 'Width',
			initialValue: 'auto',
			list: WIDTH_CHOICES,
			options: TABS
		},
		{
			name: 'spacing',
			type: 'string',
			title: 'Spacing',
			initialValue: 'auto',
			list: SPACING_CHOICES,
			options: TABS
		}
	]
};

/** Eyebrow, heading and intro: how most sections open, and how that opening sits. */
export const sectionHeaderFields: Field[] = [
	eyebrowField,
	headingField,
	introField,
	headStyleField
];

/** One of Phosphor's icons, drawn in the site's accent (the Phosphor plugin in src/lib/phosphor). */
export const symbolField: Field = {
	name: 'symbol',
	type: 'icon',
	title: 'Icon',
	description: 'Search by what it shows: coffee, scissors, map pin. Takes the place of the emoji.'
};

/**
 * Retired: Phosphor icons replaced emoji. Shown only on an item that already has
 * one, so it can be cleared; the site still draws one until it is.
 */
export const emojiField: Field = {
	name: 'icon',
	type: 'string',
	title: 'Emoji',
	description: 'Emoji are being retired: choose an Icon above, then clear this.',
	deprecated: { reason: 'Use "symbol": a Phosphor icon, found with search_icons.' },
	hidden: ({ siblingData }) => !siblingData.icon
};

/** The owner's own icon (an SVG or PNG), drawn in place of the emoji. */
export const iconImageField: Field = {
	name: 'iconImage',
	type: 'image',
	title: 'Icon image',
	description:
		'Your own icon, best as an SVG or a PNG with a see-through background. Shown instead of the emoji.'
};

/** A list of short strings: plan features, trust points. One row each, for lines of a few words. */
export function stringListField(name: string, title: string, description?: string): Field {
	return {
		name,
		type: 'array',
		title,
		...(description ? { description } : {}),
		of: [{ type: 'string' }]
	};
}

/** A few words or less each, as chips in one box: tags, dietary marks. */
export function tagsField(name: string, title: string, placeholder?: string): Field {
	return {
		name,
		type: 'array',
		title,
		...(placeholder ? { placeholder } : {}),
		of: [{ type: 'string' }],
		options: { layout: 'tags' }
	};
}

/**
 * Which of the brand's grounds the section sits on (src/lib/site/tones.ts).
 * Automatic follows the brand's section rhythm.
 */
export const toneField: Field = {
	name: 'tone',
	type: 'string',
	title: 'Background',
	description: 'Automatic follows your brand’s section rhythm.',
	initialValue: 'auto',
	list: TONE_OPTIONS,
	options: { layout: 'dropdown' }
};

/** `#anchor` for in-page links (“Contact us” → #contact). */
/**
 * Hang: the section's photograph reaches past its bottom edge into the section
 * after it, as Cargo and architects' sites do. Three set amounts, never a free
 * number, so it can't swallow the next section; off on phones (site.css,
 * `[data-hang]`). The block marks which element hangs.
 */
export const hangField: Field = {
	name: 'hang',
	type: 'string',
	title: 'Photo reaches into the next section',
	description: 'The photo overlaps the top of the section below. Wide screens only.',
	initialValue: 'none',
	list: [
		{ value: 'none', title: 'No' },
		{ value: 's', title: 'A little' },
		{ value: 'm', title: 'Some' },
		{ value: 'l', title: 'A lot' }
	],
	options: { layout: 'radio', direction: 'horizontal' }
};

export const anchorField: Field = {
	name: 'anchor',
	type: 'string',
	stega: false,
	title: 'Anchor',
	description: 'Lets a link jump here with #anchor. Lowercase, no spaces.',
	validation: (Rule) =>
		Rule.custom((value) =>
			typeof value !== 'string' || value === '' || /^[a-z0-9-]+$/.test(value)
				? true
				: 'Lowercase letters, numbers and dashes only'
		)
};

/** A star rating summary: “4.8 from 70K reviews on Google”. */
export const ratingField: Field = {
	name: 'rating',
	type: 'object',
	title: 'Overall rating',
	options: { collapsed: true },
	fields: [
		{ name: 'score', type: 'number', title: 'Score', min: 0, max: 5, step: 0.1 },
		{ name: 'count', type: 'string', title: 'Number of reviews', placeholder: '70K' },
		{ name: 'source', type: 'string', title: 'Where from', placeholder: 'Google' },
		{ name: 'url', type: 'string', title: 'Link to the reviews', stega: false }
	]
};

/**
 * Where a big list's photograph shows on hover (a menu's or the projects' big
 * list): pinned at one spot beside the row, or following the pointer. Pinned is
 * the default: owners found a picture on the cursor distracting.
 */
export function hoverPhotoField(layout: string): Field {
	return {
		name: 'hoverPhoto',
		type: 'string',
		title: 'Photo on hover',
		initialValue: 'pinned',
		list: [
			{ title: 'Pinned beside the row', value: 'pinned' },
			{ title: 'Follows the pointer', value: 'cursor' }
		],
		options: { layout: 'radio' },
		hidden: ({ siblingData }) => siblingData.variant !== layout
	};
}

/**
 * Every section's form in the same order: Layout and what it shows, the words
 * and items, then a Background group (colour, photo and effects) and a folded
 * Advanced group (the anchor). Fields a section marks `fieldset: 'extras'`
 * (the hero's inline form, trust points, rating) fold into a More group. A
 * section's own fieldsets (Custom section's) are kept.
 */
const SECTION_FIELDSETS = {
	extras: {
		name: 'extras',
		title: 'More',
		description: 'Optional extras: an email box, reassurance, a star rating.',
		options: { collapsed: true }
	},
	background: { name: 'background', title: 'Background' },
	space: { name: 'space', title: 'Space and width', options: { collapsed: true } },
	advanced: { name: 'advanced', title: 'Advanced', options: { collapsed: true } }
} as const;

const PLACED: Record<string, keyof typeof SECTION_FIELDSETS> = {
	tone: 'background',
	style: 'background',
	spacing: 'space',
	anchor: 'advanced',
	hideOnPhones: 'advanced'
};

export function withSectionFieldsets<T extends { fields?: unknown; fieldsets?: unknown }>(
	type: T
): T {
	if (!Array.isArray(type.fields)) return type;
	// Every section has Space and width, before its anchor: one place, so no block can lack it.
	const given = type.fields as (Field & { fieldset?: string })[];
	const withSpacing = given.some((field) => field.name === 'spacing')
		? given
		: given.flatMap((field) => (field.name === 'anchor' ? [sectionSpacingField, field] : [field]));
	const spaced = withSpacing.some((field) => field.name === 'spacing')
		? withSpacing
		: [...withSpacing, sectionSpacingField];
	// …and Hide on phones, beside its anchor.
	const fields = (
		spaced.some((field) => field.name === 'hideOnPhones') ? spaced : [...spaced, hideOnPhonesField]
	).map((field) =>
		field.fieldset || !PLACED[field.name] ? field : { ...field, fieldset: PLACED[field.name] }
	);
	const own = (Array.isArray(type.fieldsets) ? type.fieldsets : []) as { name: string }[];
	const used = new Set(fields.map((field) => field.fieldset).filter(Boolean));
	const added = Object.values(SECTION_FIELDSETS).filter(
		(set) => used.has(set.name) && !own.some((mine) => mine.name === set.name)
	);
	return { ...type, fields, fieldsets: [...own, ...added] };
}
