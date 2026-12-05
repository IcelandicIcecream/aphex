import type { AnnotationDefinition, Field, ObjectType } from '@aphexcms/cms-core';
import { defineType } from '@aphexcms/cms-core';
import {
	Bookmark,
	Code,
	Image,
	Images,
	Lightbulb,
	Link,
	Minus,
	MousePointerClick,
	Newspaper,
	SquarePlay,
	Tags,
	UserRound
} from '@lucide/svelte';
import { checkPageSlug } from './fields/page-slug';
import { photoSetImages, photoSetLayout, photoSetPreview } from './fields/photo-set';
import { framingField } from './fields/framing';
import { pageCssField } from './fields/page-css';
import { picture, withPictures } from './pictures';
import { LAYOUT_PICTURES, POST_LAYOUTS, SAME_AS_SITE } from './pictures/layouts';
import { POST_LAYOUT_OPTIONS } from '../site/page-layouts';
import { checkEmbedUrl } from './fields/embed';
import { linkFields } from './fields/link';
import { symbolField } from './blocks/shared';

/**
 * The blog: news, updates, recipes, guides. Every site has one, at `/blog`, and a
 * post at `/blog/<slug>`. An empty blog shows nowhere: the "Latest posts" block
 * draws nothing and nothing links to it until the owner adds one.
 *
 * Where a page is built from blocks, a post is writing: one rich-text body, with
 * photos, videos, quotes and buttons between its paragraphs. A post has one
 * category at most, which is what a small business's blog needs ("News",
 * "Recipes", "Events") and what the database can filter on directly.
 */

/** Today, as the `date` field stores it. */
export function today(): string {
	return new Date().toISOString().slice(0, 10);
}

/** A video or other embed between paragraphs. */
const postEmbed: ObjectType = {
	type: 'object',
	name: 'postEmbed',
	title: 'Video or embed',
	icon: SquarePlay,
	description: 'YouTube, Vimeo, Spotify, SoundCloud or a Google map.',
	fields: [
		{
			name: 'url',
			type: 'string',
			title: 'Link',
			stega: false,
			placeholder: 'https://www.youtube.com/watch?v=…',
			validation: (Rule) => Rule.required().custom(checkEmbedUrl)
		},
		{ name: 'caption', type: 'string', title: 'Caption' }
	],
	preview: { title: 'Video or embed', select: { title: 'caption', subtitle: 'url' } }
};

/**
 * A link shown as a card: the page's title, summary, site and picture, read from
 * the page when the link is pasted (app/LinkPreviewInput.svelte) and kept here, so
 * the post never waits on someone else's site. The picture and icon are that
 * site's own addresses.
 */
const postBookmark: ObjectType = {
	type: 'object',
	name: 'postBookmark',
	title: 'Link preview',
	icon: Bookmark,
	description: 'A link as a card, with its page’s title, summary and picture.',
	fields: [
		{
			name: 'link',
			type: 'object',
			title: 'Link',
			input: 'link-preview',
			validation: (Rule) =>
				Rule.custom((value) =>
					typeof (value as { url?: unknown })?.url === 'string' &&
					(value as { url: string }).url.trim()
						? true
						: 'Paste a link.'
				),
			fields: [
				{ name: 'url', type: 'string', title: 'Link', stega: false },
				{ name: 'title', type: 'string', title: 'Title' },
				{ name: 'description', type: 'text', title: 'Summary', rows: 2 },
				{ name: 'publisher', type: 'string', title: 'Site' },
				{ name: 'thumbnail', type: 'string', title: 'Picture', stega: false },
				{ name: 'icon', type: 'string', title: 'Icon', stega: false }
			]
		}
	],
	preview: { title: 'Link preview', select: { title: 'link.title', subtitle: 'link.url' } }
};

/** A button between paragraphs: "Book a table", "See the menu". */
const postButton: ObjectType = {
	type: 'object',
	name: 'postButton',
	title: 'Button',
	icon: MousePointerClick,
	description: 'A button to a page, a post or any link.',
	fields: linkFields({ appearances: true }),
	preview: { title: 'Button', select: { title: 'label', subtitle: 'url' } }
};

/**
 * Code between paragraphs, shown as written with a Copy button: for a web studio's
 * how-to, a coding class. No colours for each language: a plain panel reads in
 * every theme. Never stega-encoded, so a copy is exactly what was typed.
 */
const postCode: ObjectType = {
	type: 'object',
	name: 'postCode',
	title: 'Code',
	icon: Code,
	description: 'A command or a snippet, with a Copy button.',
	fields: [
		{
			name: 'code',
			type: 'text',
			title: 'Code',
			rows: 8,
			stega: false,
			validation: (Rule) => Rule.required()
		},
		{
			name: 'language',
			type: 'string',
			title: 'Label',
			description: 'Optional. Shown above the code: JavaScript, Terminal, HTML.',
			placeholder: 'Terminal'
		}
	],
	preview: { title: 'Code', select: { title: 'language', subtitle: 'code' } }
};

/** A photo between paragraphs, with an optional caption and width. */
const postImage: ObjectType = {
	type: 'object',
	name: 'postImage',
	title: 'Photo',
	icon: Image,
	fields: [
		{ name: 'image', type: 'image', title: 'Photo', validation: (Rule) => Rule.required() },
		{
			name: 'alt',
			type: 'string',
			title: 'Describe the photo',
			description: 'For people who can’t see it, and for Google.'
		},
		{ name: 'caption', type: 'string', title: 'Caption' },
		{
			name: 'size',
			type: 'string',
			title: 'Size',
			initialValue: 'text',
			list: [
				{ title: 'As wide as the text', value: 'text' },
				{ title: 'Wider', value: 'wide' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		},
		framingField()
	],
	preview: { title: 'Photo', select: { title: 'caption', media: 'image' } }
};

/**
 * Several photos together, in the layouts the page's Gallery block has that suit
 * a column of text (parts/PhotoSet.svelte): a grid, masonry, rows or a
 * slideshow. One caption for them all.
 */
const postGallery: ObjectType = {
	type: 'object',
	name: 'postGallery',
	title: 'Gallery',
	icon: Images,
	description: 'Two or more photos together: a grid, rows or a slideshow.',
	fields: [
		photoSetImages('postGalleryImage', 2),
		photoSetLayout,
		{
			name: 'size',
			type: 'string',
			title: 'Size',
			initialValue: 'text',
			list: [
				{ title: 'As wide as the text', value: 'text' },
				{ title: 'Wider', value: 'wide' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		},
		{ name: 'caption', type: 'string', title: 'Caption' }
	],
	preview: photoSetPreview('caption')
};

/** A note set apart from the text: a tip, a warning, opening hours over the holidays. */
const postCallout: ObjectType = {
	type: 'object',
	name: 'postCallout',
	title: 'Callout',
	icon: Lightbulb,
	description: 'A note set apart from the text: a tip, a warning, a date to remember.',
	fields: [
		{
			...symbolField,
			description: 'Optional. Search by what it shows: lightbulb, warning, calendar.'
		},
		{ name: 'title', type: 'string', title: 'Heading', placeholder: 'Good to know' },
		{ name: 'text', type: 'text', title: 'Text', rows: 3, validation: (Rule) => Rule.required() },
		{
			name: 'tone',
			type: 'string',
			title: 'Look',
			initialValue: 'tint',
			list: [
				{ title: 'Tinted', value: 'tint' },
				{ title: 'Outlined', value: 'line' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		}
	],
	preview: { title: 'Callout', select: { title: 'title', subtitle: 'text' } }
};

/** A break between parts of a post. */
const postDivider: ObjectType = {
	type: 'object',
	name: 'postDivider',
	title: 'Divider',
	icon: Minus,
	description: 'A break between parts: a line, three dots or space.',
	fields: [
		{
			name: 'style',
			type: 'string',
			title: 'Look',
			initialValue: 'line',
			list: [
				{ title: 'A line', value: 'line' },
				{ title: 'Three dots', value: 'dots' },
				{ title: 'Space', value: 'space' }
			],
			options: { layout: 'radio', direction: 'horizontal' }
		}
	],
	preview: { title: 'Divider', select: { subtitle: 'style' } }
};

export const postBodyTypes: ObjectType[] = [
	postImage,
	postGallery,
	postEmbed,
	postBookmark,
	postButton,
	postCallout,
	postCode,
	postDivider
];

/** A link in running text: a post's, a project's case study, a custom section's text. */
export const linkAnnotation: AnnotationDefinition = {
	// As every other link (fields/link.ts): a page, post or the blog by
	// reference, so the link follows it when its address changes. The
	// URL is `href`, its name from before links could name a page: one
	// stored without a `linkType` is a URL.
	name: 'link',
	title: 'Link',
	icon: Link,
	fields: [
		{
			name: 'linkType',
			type: 'string',
			title: 'Link to',
			// A URL first, as most links in text are, and so a link from
			// before, without a `linkType`, opens on the URL it has.
			initialValue: 'custom',
			list: [
				{ title: 'A URL', value: 'custom' },
				{ title: 'A page', value: 'page' },
				{ title: 'A post', value: 'post' },
				{ title: 'The blog', value: 'blog' }
			],
			options: { layout: 'tabs' }
		},
		{
			name: 'page',
			type: 'reference',
			title: 'Page',
			to: [{ type: 'page' }],
			// Weak: a link may name a page that isn't live yet (the site leaves it out
			// until it is), so two pages that link to each other can both go live.
			weak: true,
			hidden: ({ siblingData }) => (siblingData.linkType ?? 'custom') !== 'page'
		},
		{
			name: 'post',
			type: 'reference',
			title: 'Post',
			to: [{ type: 'post' }],
			// Weak: a link may name a page that isn't live yet (the site leaves it out
			// until it is), so two pages that link to each other can both go live.
			weak: true,
			hidden: ({ siblingData }) => (siblingData.linkType ?? 'custom') !== 'post'
		},
		{
			name: 'href',
			type: 'string',
			title: 'URL',
			stega: false,
			description: 'https://…, a path like /about, tel: or mailto:',
			hidden: ({ siblingData }) => (siblingData.linkType ?? 'custom') !== 'custom'
		},
		{ name: 'blank', type: 'boolean', title: 'Open in a new tab' }
	]
};

/** A post's body: writing with photos, embeds and buttons between paragraphs. Projects reuse it for a case study. */
export const body: Field = {
	name: 'body',
	type: 'array',
	title: 'Post',
	group: 'content',
	of: [
		{
			type: 'block',
			// The post's title is the page's one H1, so the body starts at H2. Three
			// named levels are enough for a post, and plain names keep owners from
			// picking a level by its size and skipping one.
			styles: [
				{ title: 'Paragraph', value: 'normal' },
				{ title: 'Heading', value: 'h2' },
				{ title: 'Subheading', value: 'h3' },
				{ title: 'Small heading', value: 'h4' },
				{ title: 'Quote', value: 'blockquote' }
			],
			lists: [
				{ title: 'Bullets', value: 'bullet' },
				{ title: 'Numbers', value: 'number' }
			],
			marks: {
				decorators: [
					{ title: 'Bold', value: 'strong' },
					{ title: 'Italic', value: 'em' },
					{ title: 'Code', value: 'code' }
				],
				annotations: [linkAnnotation]
			}
		},
		{ type: 'postImage' },
		{ type: 'postGallery' },
		{ type: 'postEmbed' },
		{ type: 'postBookmark' },
		{ type: 'postButton' },
		{ type: 'postCallout' },
		{ type: 'postCode' },
		{ type: 'postDivider' }
	]
};

export const post = defineType({
	type: 'document',
	name: 'post',
	title: 'Post',
	description: 'News, updates and stories for your blog',
	icon: Newspaper,
	groups: [
		{ name: 'content', title: 'Post', default: true },
		// Writing first: the Post tab is the title, the cover and the body; what a
		// post says about itself elsewhere (summary, date, category, author) is Details.
		{ name: 'details', title: 'Details' },
		{ name: 'seo', title: 'SEO' },
		{ name: 'advanced', title: 'Advanced' }
	],
	preview: { select: { title: 'title', subtitle: 'date', media: 'cover' } },
	orderings: [
		{ title: 'Newest first', name: 'dateDesc', by: [{ field: 'date', direction: 'desc' }] }
	],
	previewUrl: (doc, orgId) => {
		const slug = doc.slug;
		if (typeof slug !== 'string' || !slug || !orgId) return null;
		return `/preview/${orgId}/blog/${slug}?aphex-preview`;
	},
	hooks: {
		// Every post has a date to sort and show by, including one an API or agent
		// wrote without it: the day it was first saved, which the owner can change.
		beforeValidate: [({ data }) => (data.date ? data : { ...data, date: today() })]
	},
	fields: [
		{
			name: 'title',
			type: 'string',
			title: 'Title',
			group: 'content',
			placeholder: 'Our new spring menu is here',
			validation: (Rule) => Rule.required()
		},
		{
			name: 'slug',
			type: 'slug',
			title: 'Link',
			source: 'title',
			group: 'content',
			// Under the title: without it the post has no address, so no preview.
			description: 'The post’s address: /blog/our-spring-menu. “From title” fills it in.',
			validation: (Rule) => Rule.required().custom(checkPageSlug)
		},
		{
			name: 'cover',
			type: 'image',
			title: 'Cover photo',
			group: 'content',
			description: 'Shown at the top of the post, on the blog’s list and when the link is shared.'
		},
		// On the blog's list only the crop, zoom and colour apply: the list keeps one frame.
		{ ...framingField({ image: 'cover' }), name: 'coverFraming', group: 'content' },
		body,
		{
			name: 'layout',
			type: 'string',
			title: 'Layout',
			group: 'advanced',
			description:
				'Where this post’s cover photo goes. The default is in Site settings, under Layouts.',
			initialValue: 'site',
			list: [
				{ title: 'Same as the site', value: 'site', icon: picture(SAME_AS_SITE) },
				...withPictures(POST_LAYOUT_OPTIONS, POST_LAYOUTS)
			],
			options: { layout: 'cards' }
		},
		pageCssField('advanced', 'post'),
		{
			name: 'excerpt',
			type: 'text',
			title: 'Summary',
			rows: 2,
			group: 'details',
			description:
				'A sentence or two, shown under the title and on the blog’s list. Also what Google shows.'
		},
		{
			name: 'date',
			type: 'date',
			title: 'Date',
			group: 'details',
			description: 'Shown on the post. Posts are listed newest first.',
			initialValue: today
		},
		{
			name: 'category',
			type: 'reference',
			title: 'Category',
			group: 'details',
			to: [{ type: 'postCategory' }],
			description: 'Optional. Visitors can see all the posts in a category.'
		},
		{
			name: 'writer',
			type: 'reference',
			title: 'Written by',
			group: 'details',
			to: [{ type: 'postAuthor' }],
			description:
				'Optional. Their photo and name go under the title, and a few words about them at the end.'
		}
	]
});

/** Who writes the posts: one profile each, picked on a post, so their photo and words are the same on every one. */
export const postAuthor = defineType({
	type: 'document',
	name: 'postAuthor',
	title: 'Author',
	description: 'Who writes your posts: a name, a photo and a few words',
	icon: UserRound,
	preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
	fields: [
		{
			name: 'name',
			type: 'string',
			title: 'Name',
			placeholder: 'Sam Taylor',
			validation: (Rule) => Rule.required()
		},
		{
			name: 'photo',
			type: 'image',
			title: 'Photo',
			description: 'Shown small and round beside their name.'
		},
		{
			name: 'role',
			type: 'string',
			title: 'Role',
			placeholder: 'Head chef',
			description: 'Optional. Shown under their name.'
		},
		{
			name: 'bio',
			type: 'text',
			title: 'About them',
			rows: 3,
			description: 'Optional. A sentence or two, shown at the end of each of their posts.'
		}
	]
});

export const postCategory = defineType({
	type: 'document',
	name: 'postCategory',
	title: 'Post category',
	description: 'Groups your posts: News, Recipes, Events',
	icon: Tags,
	preview: { select: { title: 'title', subtitle: 'slug' } },
	fields: [
		{
			name: 'title',
			type: 'string',
			title: 'Name',
			placeholder: 'News',
			validation: (Rule) => Rule.required()
		},
		{
			name: 'slug',
			type: 'slug',
			title: 'Link',
			source: 'title',
			description: 'Its address: /blog?category=news.',
			validation: (Rule) => Rule.required().custom(checkPageSlug)
		},
		{
			name: 'description',
			type: 'text',
			title: 'Description',
			rows: 2,
			description: 'Optional. Shown above its posts.'
		}
	]
});
