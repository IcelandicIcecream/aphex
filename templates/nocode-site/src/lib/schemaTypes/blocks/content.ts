import type { TypeReference } from '@aphexcms/cms-core';
import { AlignLeft, PanelsLeftRight, Images, CirclePlay, CircleHelp } from '@lucide/svelte';
import {
	alignField,
	anchorField,
	hangField,
	headAlignField,
	toneField,
	headingField,
	ownerOf,
	sectionHeaderFields,
	variantField
} from './shared';
import { blockStyleField } from '../layout/style';
import { linkListField } from '../fields/link';
import { framingField } from '../fields/framing';
import { checkEmbedUrl, EMBED_REQUEST, EMBED_SERVICES } from '../fields/embed';
import { pictures } from '../pictures';
import { LAYOUT_PICTURES } from '../pictures/layouts';

export const richText: TypeReference = {
	type: 'richText',
	title: 'Text',
	description: 'Headings, paragraphs and lists, like a document.',
	icon: AlignLeft,
	fields: [
		variantField(
			[
				{ title: 'Narrow column', value: 'narrow' },
				{ title: 'Wide column', value: 'wide' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.richText)
		),
		{
			name: 'content',
			type: 'array',
			title: 'Content',
			of: [{ type: 'block' }, { type: 'image', title: 'Image' }]
		},
		alignField,
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Text', select: { title: 'content.0.children.0.text' } }
};

export const mediaText: TypeReference = {
	type: 'mediaText',
	title: 'Image and text',
	description: 'A photo beside a heading and a few lines.',
	icon: PanelsLeftRight,
	fields: [
		variantField(
			[
				{ title: 'Photo in a column', value: 'column' },
				{ title: 'Photo to the edge', value: 'bleed' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.mediaText)
		),
		{
			name: 'side',
			type: 'string',
			title: 'Photo',
			initialValue: 'left',
			list: [
				{ title: 'On the left', value: 'left' },
				{ title: 'On the right', value: 'right' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		},
		{ name: 'eyebrow', type: 'string', title: 'Eyebrow' },
		headingField,
		headAlignField,
		{ name: 'body', type: 'array', title: 'Text', of: [{ type: 'block' }] },
		{ name: 'image', type: 'image', title: 'Image', validation: (Rule) => Rule.required() },
		framingField(),
		hangField,
		linkListField(),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Image and text', select: { title: 'heading', media: 'image' } }
};

export const gallery: TypeReference = {
	type: 'gallery',
	title: 'Gallery',
	description: 'A grid of photos.',
	icon: Images,
	fields: [
		variantField(
			[
				{ title: 'Grid', value: 'grid' },
				{ title: 'Masonry', value: 'masonry' },
				{ title: 'Mosaic', value: 'mosaic' },
				{ title: 'Rows', value: 'rows' },
				{ title: 'Slideshow', value: 'slideshow' },
				{ title: 'Collage', value: 'collage' },
				{ title: 'Before and after', value: 'beforeAfter' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.gallery)
		),
		...sectionHeaderFields,
		{
			name: 'images',
			type: 'array',
			title: 'Photos',
			of: [
				{
					type: 'object',
					name: 'galleryImage',
					title: 'Photo',
					fields: [
						{ name: 'image', type: 'image', title: 'Photo', validation: (Rule) => Rule.required() },
						{
							name: 'after',
							type: 'image',
							title: 'After photo',
							description:
								'The same view afterwards. The layout shows the first photo as the pair.',
							hidden: (context) => ownerOf(context).variant !== 'beforeAfter'
						},
						framingField({ image: ['image', 'after'] }),
						{
							name: 'caption',
							type: 'string',
							title: 'Describe the photo',
							description: 'For people who can’t see it, and for Google. Not shown under the photo.'
						}
					],
					preview: { select: { title: 'caption', media: 'image' } }
				}
			]
		},
		{
			...hangField,
			title: 'Photos reach into the next section',
			description: 'The photos overlap the top of the section below. Wide screens only.'
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Gallery', select: { title: 'heading', media: 'images.0.image' } }
};

/**
 * A video, map, booking widget or playlist from a known provider. Only listed
 * providers, and only as an iframe: running a site owner's own HTML or JS is a
 * separate, sandboxed block (docs/PLAN.md, M3).
 */
export const embed: TypeReference = {
	type: 'embed',
	title: 'Video or embed',
	description: 'A YouTube video, a Google map, a Calendly booking, a playlist.',
	icon: CirclePlay,
	fields: [
		...sectionHeaderFields,
		{
			name: 'url',
			type: 'string',
			title: 'Link',
			stega: false,
			description: `Paste the link from ${EMBED_SERVICES}. For Instagram or TikTok, one post’s link. ${EMBED_REQUEST}`,
			validation: (Rule) => Rule.required().custom(checkEmbedUrl)
		},
		{
			name: 'aspect',
			type: 'string',
			title: 'Shape',
			initialValue: 'auto',
			list: [
				{ title: 'Fits the link', value: 'auto' },
				{ title: 'Wide (16:9)', value: 'video' },
				{ title: 'Square', value: 'square' },
				{ title: 'Tall', value: 'tall' }
			],
			description:
				'Fits the link: tall for forms, booking pages and posts, square for Spotify, wide for videos and maps.',
			options: { layout: 'dropdown' }
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Video or embed', select: { title: 'heading', subtitle: 'url' } }
};

export const faq: TypeReference = {
	type: 'faq',
	title: 'FAQ',
	description: 'Questions people ask, with answers that open.',
	icon: CircleHelp,
	fields: [
		variantField(
			[
				{ title: 'Beside the heading', value: 'beside' },
				{ title: 'Below the heading', value: 'below' },
				{ title: 'Two columns', value: 'twoColumns' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.faq)
		),
		{
			name: 'answers',
			type: 'string',
			title: 'Answers',
			initialValue: 'open',
			list: [
				{ title: 'Open on a click', value: 'open' },
				{ title: 'Always shown', value: 'shown' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		},
		...sectionHeaderFields,
		{
			name: 'items',
			type: 'array',
			title: 'Questions',
			of: [
				{
					type: 'object',
					name: 'faqItem',
					title: 'Question',
					fields: [
						{
							name: 'question',
							type: 'string',
							title: 'Question',
							validation: (Rule) => Rule.required()
						},
						{ name: 'answer', type: 'text', title: 'Answer', rows: 4 }
					],
					preview: { select: { title: 'question', subtitle: 'answer' } }
				}
			]
		},
		{
			name: 'moreLine',
			type: 'string',
			title: 'Line at the end',
			placeholder: 'Still have questions?',
			description:
				'Shown in a panel after the questions, with the buttons below beside it. Empty: the buttons on their own.'
		},
		linkListField({ description: 'Like “Ask us” or “Read more in the help centre”.' }),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'FAQ', select: { title: 'heading' } }
};
