import type { TypeReference } from '@aphexcms/cms-core';
import {
	Sparkles,
	LayoutGrid,
	BarChart3,
	Building2,
	Megaphone,
	ListOrdered,
	Image as ImageIcon,
	Clapperboard
} from '@lucide/svelte';
import {
	anchorField,
	hangField,
	toneField,
	emojiField,
	iconImageField,
	symbolField,
	headingField,
	headAlignField,
	introField,
	ownerOf,
	ratingField,
	sectionHeaderFields,
	stringListField,
	variantField,
	showLayoutName,
	movedField
} from './shared';
import { blockStyleField } from '../layout/style';
import { pictures } from '../pictures';
import { HERO_LAYOUTS, LAYOUT_PICTURES } from '../pictures/layouts';
import { heroHasPicture, heroLayout, layoutHasPicture } from '../../site/hero-media';
import { linkField, linkListField } from '../fields/link';
import { framingField } from '../fields/framing';
import { FEATURE_GRIDS, featuresLayout, hasPhoto } from '../../site/layouts';

/** The Features layouts laid out in a set number of columns. */
const COLUMN_LAYOUTS = ['grid', 'cards', 'tiles', 'overlay', 'overlayTop', 'reveal'];

/** Features items only show a tag, an icon or the grid settings when laid out as a grid. */
const notAGrid = (block: Record<string, unknown>) => !FEATURE_GRIDS.includes(featuresLayout(block));

/** The opening section. Trust chips, a rating and an email capture are all optional. */
export const hero: TypeReference = showLayoutName({
	type: 'hero',
	title: 'Hero',
	description: 'The first thing people see: a big headline, a line about you, and buttons.',
	icon: Sparkles,
	fields: [
		variantField(
			[
				{ title: 'Centred', value: 'centered' },
				{ title: 'Side by side', value: 'split' },
				{ title: 'Wide photo', value: 'fullBleed' },
				{ title: 'Words on photo', value: 'overlay' },
				{ title: 'Poster', value: 'poster' },
				{ title: 'Wordmark', value: 'wordmark' },
				{ title: 'Two columns', value: 'columns' },
				{ title: 'Moving photos', value: 'stream' }
			],
			undefined,
			pictures(HERO_LAYOUTS)
		),
		// Each layout's own way of drawing itself, straight under the choice (site/hero-media.ts).
		{
			name: 'movingStyle',
			type: 'string',
			title: 'Photos',
			initialValue: 'columns',
			list: [
				{ title: 'In columns beside the words', value: 'columns' },
				{ title: 'As cards under the words', value: 'cards' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => siblingData.variant !== 'stream'
		},
		{
			name: 'wordStyle',
			type: 'string',
			title: 'Words',
			initialValue: 'heading',
			list: [
				{ title: 'A heading', value: 'heading' },
				{ title: 'Big and scattered', value: 'big' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => siblingData.variant !== 'overlay'
		},
		// Straight after Layout: picking a moving layout, this is the next thing to fill.
		{
			name: 'photos',
			type: 'array',
			title: 'Moving photos',
			description:
				'Three or more. In columns, they drift beside the words. As cards, each is a card with its words. On Words on photo, small chips along the bottom. On a site with menus, add Dishes from a menu to show its dishes, kept up to date with it.',
			hidden: ({ siblingData }) => !['stream', 'overlay'].includes(siblingData.variant as string),
			of: [
				{
					type: 'object',
					name: 'heroPhoto',
					title: 'Photo',
					fields: [
						{ name: 'image', type: 'image', title: 'Photo', validation: (Rule) => Rule.required() },
						framingField({ frame: false }),
						{
							name: 'label',
							type: 'string',
							title: 'Words',
							description: 'On the card or chip: “Kitchens”.'
						},
						{
							name: 'note',
							type: 'string',
							title: 'Small line',
							description: 'Above the words on the card: “Since 2019”, a price.',
							hidden: (context) => heroLayout(ownerOf(context)) !== 'parade'
						}
					],
					preview: { select: { title: 'label', subtitle: 'note', media: 'image' } }
				}
			]
		},
		{
			name: 'eyebrow',
			type: 'string',
			title: 'Eyebrow',
			description: 'A short line above the heading.'
		},
		{ ...headingField, validation: (Rule) => Rule.required() },
		introField,
		// Every section's text under its heading is `intro`; this was the hero's own name for it.
		movedField('subheading', 'Subheading'),
		linkListField({ description: 'One or two. More and none of them stands out.' }),
		// The picture straight after the buttons: the next thing an owner fills in.
		{
			name: 'media',
			type: 'string',
			title: 'Hero media',
			initialValue: 'image',
			list: [
				{ value: 'image', title: 'Photo', icon: ImageIcon },
				{ value: 'video', title: 'Video', icon: Clapperboard }
			],
			options: { layout: 'tabs', showTitles: true },
			hidden: ({ siblingData }) => !layoutHasPicture(siblingData)
		},
		{
			name: 'image',
			type: 'image',
			title: 'Photo',
			hidden: ({ siblingData }) => !layoutHasPicture(siblingData) || siblingData.media === 'video'
		},
		{
			name: 'video',
			type: 'file',
			title: 'Video',
			description:
				'A short clip (MP4 or WebM) that plays silently on a loop. Keep it under a few MB.',
			accept: 'video/mp4,video/webm,.mp4,.webm',
			hidden: ({ siblingData }) => !layoutHasPicture(siblingData) || siblingData.media !== 'video'
		},
		{
			name: 'poster',
			type: 'image',
			title: 'Still',
			description:
				'Optional, and recommended. Shown while the video loads and to visitors who turn motion off. Without one, the video’s first frame is used, which appears a moment later.',
			hidden: ({ siblingData }) => !layoutHasPicture(siblingData) || siblingData.media !== 'video'
		},
		framingField({
			image: ['image', 'poster', 'video'],
			hidden: ({ siblingData }) => !layoutHasPicture(siblingData)
		}),
		// Only the layouts whose photograph sits at the bottom of the section can hang it.
		{
			...hangField,
			hidden: ({ siblingData }) =>
				!heroHasPicture(siblingData) ||
				!['centered', 'wordmark', 'split', undefined].includes(siblingData.variant as string)
		},
		// Rarely needed: folded into More (blocks/shared.ts, withSectionFieldsets).
		{
			// Email capture in the hero (“Start free trial” with an email box).
			name: 'form',
			type: 'reference',
			title: 'Inline form',
			description: 'Optional. A short form, usually just an email, shown under the heading.',
			to: [{ type: 'form' }],
			fieldset: 'extras'
		},
		{
			...stringListField(
				'trustPoints',
				'Trust points',
				'“No credit card required”, “Licensed & insured”.'
			),
			fieldset: 'extras'
		},
		{ ...ratingField, fieldset: 'extras' },
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Hero', select: { title: 'heading', subtitle: 'variant', media: 'image' } }
});

/**
 * Anything that's a set of items with an icon or image: feature grids, service
 * tiles, alternating image rows, tabbed showcases, “why us” points, industry tiles.
 */
export const features: TypeReference = showLayoutName({
	type: 'features',
	title: 'Features',
	description: 'What you offer, as cards with an icon, emoji or photo.',
	icon: LayoutGrid,
	fields: [
		variantField(
			[
				{ title: 'Grid', value: 'grid' },
				{ title: 'Image tiles', value: 'tiles' },
				{ title: 'Words over photos', value: 'overlay' },
				{ title: 'Photos that open', value: 'reveal' },
				{ title: 'Moving photos', value: 'strip' },
				{ title: 'Alternating rows', value: 'alternating' },
				{ title: 'Bento', value: 'bento' },
				{ title: 'Tabs', value: 'tabs' },
				{ title: 'List', value: 'list' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.features)
		),
		// Each layout's own way of drawing itself, straight under the choice (site/layouts.ts).
		{
			name: 'itemStyle',
			type: 'string',
			title: 'Items',
			initialValue: 'plain',
			list: [
				{ title: 'Plain', value: 'plain' },
				{ title: 'In cards', value: 'cards' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => (siblingData.variant ?? 'grid') !== 'grid'
		},
		{
			name: 'wordsAt',
			type: 'string',
			title: 'Words',
			initialValue: 'bottom',
			list: [
				{ title: 'At the bottom', value: 'bottom' },
				{ title: 'At the top', value: 'top' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => (siblingData.variant ?? 'grid') !== 'overlay'
		},
		{
			name: 'hoverStyle',
			type: 'string',
			title: 'On hover',
			initialValue: 'rise',
			list: [
				{ title: 'The words rise', value: 'rise' },
				{ title: 'The photo widens', value: 'widen' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => (siblingData.variant ?? 'grid') !== 'reveal'
		},
		{
			name: 'listStyle',
			type: 'string',
			title: 'List',
			initialValue: 'simple',
			list: [
				{ title: 'Simple', value: 'simple' },
				{ title: 'Big and numbered', value: 'big' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => (siblingData.variant ?? 'grid') !== 'list'
		},
		...sectionHeaderFields,
		{
			name: 'columns',
			type: 'number',
			title: 'Columns',
			initialValue: 3,
			min: 2,
			max: 4,
			step: 1,
			options: { layout: 'slider' },
			// Bento keeps its own six-column grid; Photos that open lays out in columns.
			hidden: ({ siblingData }) => !COLUMN_LAYOUTS.includes(featuresLayout(siblingData))
		},
		{
			name: 'imageStyle',
			type: 'string',
			title: 'Item images are',
			initialValue: 'photos',
			list: [
				{ title: 'Photographs', value: 'photos' },
				{ title: 'Illustrations or icons (no frame)', value: 'illustrations' }
			],
			options: { layout: 'dropdown' },
			// Only grids frame item images, and only items with one are affected.
			hidden: ({ siblingData }) =>
				notAGrid(siblingData) ||
				!(
					Array.isArray(siblingData.items) &&
					siblingData.items.some((item) => hasPhoto(item?.image))
				)
		},
		{
			name: 'iconPlace',
			type: 'string',
			title: 'Icons sit',
			initialValue: 'top',
			list: [
				{ title: 'Above the title', value: 'top' },
				{ title: 'In the top-right corner', value: 'corner' }
			],
			options: { layout: 'radio' },
			// Only grids draw icons, and only when an item has one.
			hidden: ({ siblingData }) =>
				notAGrid(siblingData) ||
				!(
					Array.isArray(siblingData.items) &&
					siblingData.items.some((item) => item?.symbol || item?.icon || hasPhoto(item?.iconImage))
				)
		},
		{
			name: 'iconStyle',
			type: 'string',
			title: 'Icons are drawn',
			initialValue: 'tile',
			list: [
				{ title: 'On a coloured tile', value: 'tile' },
				{ title: 'Plain, no background', value: 'plain' }
			],
			options: { layout: 'radio' },
			// Like iconPlace: only grids draw icons. An uploaded icon image never has a tile.
			hidden: ({ siblingData }) =>
				notAGrid(siblingData) ||
				!(
					Array.isArray(siblingData.items) &&
					siblingData.items.some((item) => item?.symbol || item?.icon)
				)
		},
		{
			name: 'items',
			type: 'array',
			title: 'Items',
			of: [
				{
					type: 'object',
					name: 'featureItem',
					title: 'Item',
					fields: [
						{ ...symbolField, hidden: (context) => notAGrid(ownerOf(context)) },
						{
							...emojiField,
							hidden: (context) => notAGrid(ownerOf(context)) || !context.siblingData.icon
						},
						{ ...iconImageField, hidden: (context) => notAGrid(ownerOf(context)) },
						{
							name: 'tag',
							type: 'string',
							title: 'Tag',
							description: 'A short label, like a genre or a category.',
							hidden: (context) => notAGrid(ownerOf(context))
						},
						{
							name: 'title',
							type: 'string',
							title: 'Title',
							validation: (Rule) => Rule.required()
						},
						{ name: 'body', type: 'text', title: 'Text', rows: 3 },
						// A simple list is words only.
						{
							name: 'image',
							type: 'image',
							title: 'Image',
							hidden: (context) => featuresLayout(ownerOf(context)) === 'list'
						},
						framingField({ hidden: (context) => featuresLayout(ownerOf(context)) === 'list' }),
						linkField({ title: 'Link', appearances: false })
					],
					preview: { select: { title: 'title', subtitle: 'body', media: 'image' } }
				}
			]
		},
		linkListField(),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Features', select: { title: 'heading', subtitle: 'variant' } }
});

/** Big numbers: “1.5M+ customers”, “4.8 rating”, “Same-day callouts”. */
export const stats: TypeReference = {
	type: 'stats',
	title: 'Stats',
	description: 'A few big numbers: years open, customers served, 5-star reviews.',
	icon: BarChart3,
	fields: [
		variantField(
			[
				{ title: 'Row', value: 'row' },
				{ title: 'Cards', value: 'cards' },
				{ title: 'Giant numbers', value: 'giant' },
				{ title: 'On a photo', value: 'panel' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.stats)
		),
		{
			name: 'image',
			type: 'image',
			title: 'Photo',
			description: 'Behind the heading and the numbers.',
			hidden: ({ siblingData }) => siblingData.variant !== 'panel'
		},
		framingField({ frame: false, hidden: ({ siblingData }) => siblingData.variant !== 'panel' }),
		...sectionHeaderFields,
		{
			name: 'items',
			type: 'array',
			title: 'Stats',
			of: [
				{
					type: 'object',
					name: 'statItem',
					title: 'Stat',
					fields: [
						{
							name: 'value',
							type: 'string',
							title: 'Value',
							placeholder: '1.5M+',
							validation: (Rule) => Rule.required()
						},
						{ name: 'label', type: 'string', title: 'Label', placeholder: 'happy customers' },
						symbolField,
						emojiField,
						iconImageField
					],
					preview: { select: { title: 'value', subtitle: 'label' } }
				}
			]
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Stats', select: { title: 'heading' } }
};

/** Logo cloud, “as seen on”, partner strip, or a scrolling ticker of names. */
export const logos: TypeReference = showLayoutName({
	type: 'logos',
	title: 'Logos',
	description: 'Who you work with, or where you’ve been featured.',
	icon: Building2,
	fields: [
		variantField(
			[
				{ title: 'Row', value: 'strip' },
				{ title: 'Grid', value: 'grid' },
				{ title: 'Moving', value: 'moving' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.logos)
		),
		{
			name: 'rowCount',
			type: 'string',
			title: 'Rows',
			initialValue: 'one',
			list: [
				{ title: 'One, across the page', value: 'one' },
				{ title: 'Two, drifting opposite ways', value: 'two' }
			],
			options: { layout: 'radio', direction: 'horizontal' },
			hidden: ({ siblingData }) => siblingData.variant !== 'moving'
		},
		...sectionHeaderFields,
		{
			name: 'items',
			type: 'array',
			title: 'Logos',
			description: 'A name without a logo shows as text, which suits a ticker.',
			of: [
				{
					type: 'object',
					name: 'logoItem',
					title: 'Logo',
					fields: [
						{ name: 'name', type: 'string', title: 'Name', validation: (Rule) => Rule.required() },
						{ name: 'logo', type: 'image', title: 'Logo' },
						{ name: 'url', type: 'string', title: 'Link', stega: false }
					],
					preview: { select: { title: 'name', media: 'logo' } }
				}
			]
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Logos', select: { title: 'heading', subtitle: 'variant' } }
});

/** “How it works”: numbered steps. */
export const steps: TypeReference = {
	type: 'steps',
	title: 'Steps',
	description: 'How it works, in numbered steps.',
	icon: ListOrdered,
	fields: [
		variantField(
			[
				{ title: 'Numbered columns', value: 'columns' },
				{ title: 'Timeline', value: 'timeline' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.steps)
		),
		...sectionHeaderFields,
		{
			name: 'items',
			type: 'array',
			title: 'Steps',
			of: [
				{
					type: 'object',
					name: 'stepItem',
					title: 'Step',
					fields: [
						{
							name: 'title',
							type: 'string',
							title: 'Title',
							validation: (Rule) => Rule.required()
						},
						{ name: 'body', type: 'text', title: 'Text', rows: 3 },
						symbolField,
						emojiField,
						iconImageField
					],
					preview: { select: { title: 'title', subtitle: 'body' } }
				}
			]
		},
		linkListField(),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Steps', select: { title: 'heading' } }
};

/** The ask: a banner, card or split with buttons, reassurance and an optional email box. */
export const cta: TypeReference = {
	type: 'cta',
	title: 'Call to action',
	description: 'A bold band asking people to act: book, call, buy.',
	icon: Megaphone,
	fields: [
		variantField(
			[
				{ title: 'Banner', value: 'banner' },
				{ title: 'Card', value: 'card' },
				{ title: 'Text and image', value: 'split' },
				{ title: 'Poster', value: 'poster' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.cta)
		),
		{
			name: 'image',
			type: 'image',
			title: 'Image',
			hidden: ({ siblingData }) => siblingData.variant !== 'split'
		},
		framingField({ hidden: ({ siblingData }) => siblingData.variant !== 'split' }),
		{ name: 'eyebrow', type: 'string', title: 'Eyebrow' },
		{ ...headingField, validation: (Rule) => Rule.required() },
		headAlignField,
		{ name: 'intro', type: 'text', title: 'Intro', rows: 2 },
		// Every section's text under its heading is `intro`; this was the call to action's own name for it.
		movedField('body', 'Text'),
		linkListField(),
		{
			name: 'form',
			type: 'reference',
			title: 'Inline form',
			description: 'Optional email capture.',
			to: [{ type: 'form' }],
			fieldset: 'extras'
		},
		{
			...stringListField('points', 'Reassurance', '“7-day free trial”, “Cancel anytime”.'),
			fieldset: 'extras'
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Call to action', select: { title: 'heading' } }
};
