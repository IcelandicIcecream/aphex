import { defineType } from '@aphexcms/cms-core';
import { checkBlogSlug, DEFAULT_BLOG_SLUG } from './fields/page-slug';
import type { Field, TypeReference } from '@aphexcms/cms-core';
import { verificationCode } from '../site/verification';
import { BLOG_LAYOUT_OPTIONS, POST_LAYOUT_OPTIONS } from '../site/page-layouts';
import { withPictures } from './pictures';
import { BLOG_LAYOUTS, POST_LAYOUTS } from './pictures/layouts';
import { BUSINESS_TYPES, isBusinessType } from '../site/business-types';
import { ga4Id, matomoBase, matomoSiteId, readTrackers, TRACKER_NAMES } from '../site/analytics';
import { Settings } from '@lucide/svelte';
import { LOOK_ICONS } from './look-icons';
import { linkField, linkFields, linkListField } from './fields/link';
import {
	DEFAULT_THEME,
	FOOTER_KEYS,
	HEADER_KEYS,
	SHUFFLE,
	THEMES,
	moveLookTokens,
	presetFieldName,
	resolveLook,
	themeInfo
} from '../themes/catalog';
import {
	LOOK_KEYS,
	LOOK_SPEC,
	WEIGHTS,
	fixContrast,
	isHexColor,
	type Look,
	type TokenSpec
} from '../themes/look';
import { isFontName, lookFaces } from '../themes/fonts';
import { LANGUAGES } from '../themes/i18n';

/**
 * Everything a site has one of: its name, look, header, footer and business
 * details. One document rather than separate header/footer singletons, so a
 * template or an API call sets up a site's frame in a single write.
 *
 * A singleton: one per organization, i.e. one per site. Drafts, like pages: a new
 * theme or menu is previewed before it goes live.
 */

const DAYS = [
	{ title: 'Monday', value: 'monday' },
	{ title: 'Tuesday', value: 'tuesday' },
	{ title: 'Wednesday', value: 'wednesday' },
	{ title: 'Thursday', value: 'thursday' },
	{ title: 'Friday', value: 'friday' },
	{ title: 'Saturday', value: 'saturday' },
	{ title: 'Sunday', value: 'sunday' }
];

/** The colours almost every brand sets, side by side at the top of Fine-tune. */
const ESSENTIAL_COLOURS: (keyof Look)[] = ['background', 'text', 'accent'];
/** Then the font pairing and the two shape choices that change a site most. */
const ESSENTIAL_LOOK: (keyof Look)[] = [...ESSENTIAL_COLOURS, 'fonts', 'corners', 'buttons'];
/** The rest of Fine-tune, folded into one section per part of LOOK_SPEC. */
const LOOK_SECTIONS: { of: TokenSpec['section']; fieldset: string; title: string }[] = [
	{ of: 'Colour', fieldset: 'moreColours', title: 'More colours' },
	{ of: 'Type', fieldset: 'type', title: 'Type' },
	{ of: 'Shape', fieldset: 'shape', title: 'Shape' },
	{ of: 'Layout', fieldset: 'layout', title: 'Layout' },
	{ of: 'Images and texture', fieldset: 'images', title: 'Photos, texture and motion' }
];

/**
 * What a Fine-tune setting is while it's empty, for the form to show beside it:
 * the style's value, or, for one the site works out (a colour from the others, a
 * font from the pairing), what it works out to. Worked out by the same functions
 * that draw the page, from the look with this one setting cleared.
 */
function inheritedLook(key: keyof Look, settings: Record<string, unknown>): unknown {
	const cleared = (value: unknown) => ({
		...(value && typeof value === 'object' ? value : {}),
		[key]: ''
	});
	const look = resolveLook({
		...settings,
		look: cleared(settings.look),
		headerLook: cleared(settings.headerLook),
		footerLook: cleared(settings.footerLook)
	});
	if (key === 'accent2' || key === 'inverse' || key === 'onAccent') return fixContrast(look)[key];
	if (key === 'headingFont') return lookFaces(look).heading.family;
	if (key === 'bodyFont') return lookFaces(look).body.family;
	return look[key];
}

/**
 * Settings that do nothing unless another is a certain way, judged on the look the
 * site renders with (style plus anything set by hand), so a setting the style
 * turns on counts too. Hidden ones keep their value: the renderer reads them under
 * the same condition.
 */
const LOOK_APPLIES: {
	[K in keyof Look]?: (look: Look, settings: Record<string, unknown>) => boolean;
} = {
	shadowColor: (look) => look.shadows === 'hard',
	menuColour: (look) => look.menu !== 'bar',
	logoSize: (_look, settings) => hasImage(settings.logo) || hasImage(settings.logoInverse)
};

/** An image field with a file in it: a cleared one can be stored as an empty object. */
function hasImage(value: unknown): boolean {
	return (
		typeof value === 'object' && value !== null && Boolean((value as { asset?: unknown }).asset)
	);
}

/** The theme in use, as stored (unset means the default theme). */
const activeTheme = (data: Record<string, unknown> | undefined) => themeInfo(data?.theme).id;

/**
 * One Fine-tune setting, stored at `<object>.<key>`: empty means the style's,
 * and the form shows what that is. `title` names it where its tab already says
 * what it's part of (the Header tab's "Layout", not "Header").
 */
function lookTokenField(key: keyof Look, fieldset?: string, title?: string): Field {
	const spec = LOOK_SPEC[key];
	const applies = LOOK_APPLIES[key];
	const base = {
		name: key,
		// Empty means the style's: the form shows it, marks a change, offers a reset.
		inherits: {
			from: 'the style',
			value: ({ documentData }: { documentData: Record<string, unknown> }) =>
				inheritedLook(key, documentData)
		},
		...(applies
			? {
					hidden: ({ documentData }: { documentData?: Record<string, unknown> }) =>
						!applies(resolveLook(documentData), documentData ?? {})
				}
			: {}),
		title: title ?? spec.title,
		...(fieldset ? { fieldset } : {}),
		...(spec.description ? { description: spec.description } : {})
	};
	if (spec.kind === 'font') {
		return {
			...base,
			type: 'string',
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || isFontName(value)
						? true
						: 'A font’s name, such as Playfair Display: letters, numbers and spaces.'
				)
		};
	}
	if (spec.kind === 'color') {
		return {
			...base,
			type: 'string',
			// A swatch picker (plugin-color-picker), still stored as "#rrggbb".
			input: 'color',
			inputOptions: { hexOnly: true },
			// Shown only if the style's colour can't be worked out.
			placeholder: 'From the style',
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || isHexColor(value)
						? true
						: 'Use a hex colour, such as #4f46e5.'
				)
		};
	}
	// A few choices read better as one row of buttons than as a dropdown. Keep
	// their names short in LOOK_SPEC and explain them in the description.
	const segmented = spec.options.length <= 4;
	const icons = LOOK_ICONS[key];
	return {
		...base,
		type: 'string',
		list: spec.options.map((option) => ({
			...option,
			icon: (icons as Record<string, typeof Settings> | undefined)?.[option.value]
		})),
		options: { layout: segmented ? 'tabs' : 'dropdown', showTitles: true }
	};
}

/**
 * The Look tab: theme, its preset (or 🎲 Shuffle), then any token set by hand
 * (the look: the visual half of the brand kit), the company's own fonts and
 * voice, then custom CSS. Generated from the catalog and LOOK_SPEC, so a new theme,
 * preset or token appears here without editing this file.
 */
/** Header settings named for the Header tab they sit on. */
const HEADER_TITLES: Partial<Record<keyof Look, string>> = {
	header: 'Layout',
	menu: 'Menu style',
	navText: 'Menu lettering'
};

const themeFields: Field[] = [
	{
		name: 'theme',
		type: 'string',
		title: 'Theme',
		initialValue: DEFAULT_THEME,
		list: THEMES.map((theme) => ({ title: theme.name, value: theme.id })),
		input: 'site-theme',
		// Shown once there's more than one theme to choose from.
		hidden: () => THEMES.length < 2,
		group: 'theme'
	},
	...THEMES.map(
		(theme): Field => ({
			name: presetFieldName(theme.id),
			type: 'string',
			title: 'Style',
			description: 'A starting point. Change any part of it under Fine-tune.',
			initialValue: theme.presets[0].id,
			list: [
				...theme.presets.map((preset) => ({ title: preset.name, value: preset.id })),
				// Retired styles: not offered, but a site that chose one is still valid.
				...theme.retired.map((preset) => ({ title: `${preset.name} (retired)`, value: preset.id })),
				// Rolled with the picker's "Try a random look", not listed as a style.
				{ title: 'Random look', value: SHUFFLE }
			],
			input: 'site-preset',
			inputOptions: { theme: theme.id },
			hidden: ({ documentData }) => activeTheme(documentData) !== theme.id,
			group: 'theme'
		})
	),
	{
		name: 'shuffleSeed',
		type: 'number',
		title: 'Shuffle number',
		description: 'Which random look. Set by the Style picker’s “Roll again”.',
		initialValue: 1,
		min: 1,
		max: 9999,
		step: 1,
		// The Style picker shows and rolls it: a number on its own means nothing to an owner.
		hidden: () => true,
		group: 'theme'
	},
	{
		name: 'look',
		type: 'object',
		title: 'Fine-tune',
		// Colours and font names, never shown as text: no click-to-edit markers.
		stega: false,
		description:
			'Change any part of the style. Anything left empty is the style’s own, and text colours are adjusted where needed so everything stays readable.',
		group: 'theme',
		// What most people change is in the open; every other token is a section away.
		// Layout only: each token is stored at `look.<key>` either way.
		fieldsets: [
			{ name: 'colours', title: 'Colours', options: { columns: 3 } },
			...LOOK_SECTIONS.map(({ fieldset, title }) => ({
				name: fieldset,
				title,
				options: { collapsed: true, columns: 2 }
			}))
		],
		fields: [...ESSENTIAL_LOOK, ...LOOK_KEYS.filter((key) => !ESSENTIAL_LOOK.includes(key))]
			.filter((key) => !HEADER_KEYS.includes(key) && !FOOTER_KEYS.includes(key))
			.map((key) =>
				lookTokenField(
					key,
					ESSENTIAL_COLOURS.includes(key)
						? 'colours'
						: ESSENTIAL_LOOK.includes(key)
							? undefined
							: LOOK_SECTIONS.find((section) => section.of === LOOK_SPEC[key].section)?.fieldset
				)
			)
	},
	{
		name: 'brandFonts',
		type: 'array',
		title: 'Font files',
		fieldset: 'advanced',
		stega: false,
		description:
			'Your own font files (WOFF2 is best). Give each the name it has, then use that name as the heading or text font above. One entry per weight and style.',
		group: 'theme',
		of: [
			{
				type: 'object',
				name: 'brandFont',
				title: 'Font file',
				fields: [
					{
						name: 'family',
						type: 'string',
						title: 'Name',
						placeholder: 'Acme Sans',
						validation: (Rule) =>
							Rule.required().custom((value) =>
								value === undefined || value === null || value === '' || isFontName(value)
									? true
									: 'Letters, numbers and spaces only.'
							)
					},
					{
						name: 'file',
						type: 'file',
						title: 'File',
						accept: '.woff2,.woff,.otf,.ttf',
						validation: (Rule) => Rule.required()
					},
					{
						name: 'weight',
						type: 'string',
						title: 'Weight',
						initialValue: '400',
						list: WEIGHTS.map((weight) => ({ title: weight, value: weight })),
						options: { layout: 'dropdown' }
					},
					{ name: 'italic', type: 'boolean', title: 'Italic', initialValue: false }
				],
				preview: { select: { title: 'family', subtitle: 'weight' } }
			}
		]
	},
	{
		name: 'brandVoice',
		type: 'object',
		title: 'Voice',
		fieldset: 'advanced',
		description: 'How you sound. Used when an assistant writes or edits copy for you.',
		group: 'theme',
		fields: [
			{
				name: 'tone',
				type: 'text',
				title: 'Tone',
				rows: 3,
				placeholder: 'Warm, plain-spoken, a little dry. Short sentences.'
			},
			{
				name: 'use',
				type: 'array',
				title: 'Words we use',
				of: [{ type: 'string' }],
				placeholder: 'mate, fresh, local',
				options: { layout: 'tags' }
			},
			{
				name: 'avoid',
				type: 'array',
				title: 'Words we never use',
				of: [{ type: 'string' }],
				placeholder: 'cheap, solutions, synergy',
				options: { layout: 'tags' }
			}
		]
	},
	{
		name: 'customCss',
		type: 'text',
		stega: false,
		title: 'Custom CSS',
		fieldset: 'css',
		rows: 8,
		input: 'site-css',
		description:
			'Applies to every page of this site. Open “Selectors you can use” for the names to aim at.',
		group: 'layouts',
		validation: (Rule) =>
			Rule.custom((value) => {
				if (typeof value !== 'string' || value === '') return true;
				if (value.length > 20000) return 'Keep custom CSS under 20,000 characters.';
				// Written into a <style> element: `<` is the only way out of one.
				if (value.includes('<')) return 'Custom CSS can’t contain “<”.';
				return true;
			})
	}
];

/** A link in a dropdown. */
const navChild: TypeReference = {
	type: 'object',
	name: 'navChild',
	title: 'Link',
	fields: [
		...linkFields(),
		{ name: 'description', type: 'string', title: 'Description' },
		{
			name: 'image',
			type: 'image',
			title: 'Photo',
			description: 'Shown when the header’s Dropdowns are set to Photos.'
		}
	],
	preview: { select: { title: 'label', subtitle: 'description', media: 'image' } }
};

/** Starts a column in a dropdown: the links after it, up to the next heading, sit under it. */
const navHeading: TypeReference = {
	type: 'object',
	name: 'navHeading',
	title: 'Column heading',
	fields: [
		{ name: 'label', type: 'string', title: 'Heading', validation: (Rule) => Rule.required() }
	],
	preview: {
		select: { title: 'label' },
		prepare: ({ title }) => ({
			title: (title as string) || 'Column heading',
			subtitle: 'Column heading'
		})
	}
};

/** A menu entry: a link, or a dropdown of links when it has children. */
const navItem = {
	type: 'object',
	name: 'navItem',
	title: 'Menu item',
	fields: [
		...linkFields(),
		{
			name: 'children',
			type: 'array',
			title: 'Dropdown',
			description:
				'Links shown under this item. A description under each makes it a larger menu. Add a column heading to start a new column.',
			of: [navChild, navHeading]
		},
		{
			// Only for a dropdown, and only drawn while the site has a post that's live.
			name: 'beside',
			type: 'string',
			title: 'Beside the links',
			description:
				'Latest posts opens this dropdown across the page, with your three newest posts beside its links.',
			initialValue: 'none',
			list: [
				{ title: 'Nothing', value: 'none' },
				{ title: 'Latest posts', value: 'posts' }
			],
			options: { layout: 'tabs' },
			hidden: ({ siblingData }) => !(siblingData.children as unknown[] | undefined)?.length
		}
	] satisfies Field[],
	preview: { select: { title: 'label', subtitle: 'url' } }
};

export const siteSettings = defineType({
	type: 'document',
	name: 'siteSettings',
	title: 'Site settings',
	description: 'Name, theme, header, footer and business details',
	icon: Settings,
	singleton: true,
	// The header and footer settings once lived in Fine-tune: a save moves them to their tabs.
	hooks: { beforeValidate: [({ data }) => ({ ...data, ...moveLookTokens(data) })] },
	groups: [
		{ name: 'general', title: 'General', default: true },
		{ name: 'theme', title: 'Look' },
		// How each kind of page is laid out unless it picks otherwise, and the site's own CSS.
		{ name: 'layouts', title: 'Layouts' },
		{ name: 'header', title: 'Header' },
		{ name: 'footer', title: 'Footer' },
		{ name: 'business', title: 'Business' },
		{ name: 'blog', title: 'Blog' },
		{ name: 'search', title: 'Search & stats' }
	],
	// Layout only: every field is stored at the top level either way.
	fieldsets: [
		{
			name: 'advanced',
			title: 'Advanced',
			description: 'Your own font files and how you sound.',
			options: { collapsed: true }
		},
		{ name: 'blogLayouts', title: 'Blog' },
		{
			name: 'css',
			title: 'Custom CSS',
			description: 'For anything the settings can’t do. A page or post can add its own.',
			options: { collapsed: true }
		},
		{ name: 'reach', title: 'How to reach you' },
		{ name: 'hours', title: 'Opening hours' },
		{ name: 'apps', title: 'App store links', options: { collapsed: true, columns: 2 } },
		{ name: 'engines', title: 'Search engine codes', options: { collapsed: true } },
		{ name: 'stats', title: 'Visitor stats', options: { collapsed: true } }
	],
	preview: { select: { title: 'name' } },
	// The home page, so a change of theme, menu or footer shows as it's made.
	previewUrl: (_doc, orgId) => (orgId ? `/preview/${orgId}/?aphex-preview` : null),
	fields: [
		{
			name: 'name',
			type: 'string',
			title: 'Site name',
			description: 'Shown in the header when there’s no logo, and in browser tabs.',
			group: 'general',
			validation: (Rule) => Rule.required()
		},
		{ name: 'tagline', type: 'string', title: 'Tagline', group: 'general' },
		{
			name: 'description',
			type: 'text',
			title: 'Description',
			rows: 3,
			description: 'What search engines and link previews show for pages without their own.',
			group: 'general'
		},
		{
			name: 'language',
			type: 'string',
			title: 'Language',
			description:
				'The language your site is written in. Sets the words the theme adds itself (“Closed”, “Send”, weekday names) and tells search engines and screen readers.',
			initialValue: 'en',
			list: LANGUAGES.map(({ title, value }) => ({ title, value })),
			options: { layout: 'dropdown' },
			group: 'general'
		},

		// The blog's own page, /blog unless they pick another address. Its posts are
		// documents of their own (./post.ts).
		{
			name: 'blogTitle',
			type: 'string',
			title: 'Name',
			description:
				'The blog’s heading, and the label of links to it. “News”, “Journal”, “Recipes”.',
			placeholder: 'Blog',
			group: 'blog'
		},
		{
			// A changed address redirects from the old one, posts included
			// (src/lib/server/redirects.ts), so links people saved keep working.
			name: 'blogPath',
			type: 'string',
			title: 'Address',
			description:
				'Where the blog lives on your site: “news” puts it at /news and posts at /news/your-post. Links to the old address keep working.',
			placeholder: DEFAULT_BLOG_SLUG,
			stega: false,
			group: 'blog',
			validation: (Rule) => Rule.custom((value) => checkBlogSlug(value))
		},
		{
			name: 'blogIntro',
			type: 'text',
			title: 'Intro',
			rows: 2,
			description: 'A line under the heading: what you write about.',
			placeholder: 'News, new dishes and the odd recipe from our kitchen.',
			group: 'blog'
		},
		{
			// One post, so two can't both claim the top. Only the blog's first page of
			// everything: a category's page stays newest first.
			name: 'featuredPost',
			type: 'reference',
			title: 'Featured post',
			description:
				'Stays at the top of the blog, ahead of newer posts. Leave it empty and the newest is on top.',
			to: [{ type: 'post' }],
			group: 'blog'
		},
		{
			name: 'blogLayout',
			type: 'string',
			title: 'Blog page',
			description:
				'How the blog page lays out its posts. Newest first in every one, after a featured post (Blog tab).',
			fieldset: 'blogLayouts',
			initialValue: 'featured',
			list: withPictures(BLOG_LAYOUT_OPTIONS, BLOG_LAYOUTS),
			options: { layout: 'cards' },
			group: 'layouts'
		},
		{
			name: 'postLayout',
			type: 'string',
			title: 'Default post layout',
			description: 'Where a post’s cover photo goes. A post can pick another for itself.',
			fieldset: 'blogLayouts',
			initialValue: 'title',
			list: withPictures(POST_LAYOUT_OPTIONS, POST_LAYOUTS),
			options: { layout: 'cards' },
			group: 'layouts'
		},
		{
			// Never shown on the site: where an AI building it reads the business from.
			name: 'currentWebsite',
			type: 'string',
			title: 'Your current website',
			description:
				'If you had a website before, or an Instagram. Your AI reads it to build this one. Not shown on your site.',
			placeholder: 'https://',
			stega: false,
			group: 'general'
		},

		// The logos are on the Header tab too, beside the header's other settings.
		{ name: 'logo', type: 'image', title: 'Logo', group: ['theme', 'header'] },
		{
			name: 'logoInverse',
			type: 'image',
			title: 'Logo for dark backgrounds',
			description: 'A light version, used where the header sits on the inverse colour.',
			group: ['theme', 'header']
		},
		{ name: 'favicon', type: 'image', title: 'Browser tab icon', group: 'theme' },
		...themeFields,

		{
			name: 'announcement',
			type: 'object',
			title: 'Announcement bar',
			description: 'A strip across the top of every page: an offer, a closure, news.',
			group: 'header',
			fields: [{ name: 'text', type: 'string', title: 'Text' }, linkField({ title: 'Link' })]
		},
		{
			name: 'navItems',
			type: 'array',
			title: 'Menu',
			description: 'New pages aren’t added here by themselves. Five or six at most.',
			group: 'header',
			of: [navItem]
		},
		linkListField({
			name: 'headerButtons',
			title: 'Header buttons',
			description: 'Like “Book now”, or “Log in” and “Try it free”.',
			group: 'header'
		}),
		linkListField({
			name: 'actionBar',
			title: 'Phone action bar',
			description:
				'One to three buttons kept at the bottom of the screen on phones: “Call”, “Order online”, “Book a table”. Empty: no bar.',
			group: 'header'
		}),

		{
			name: 'headerLook',
			type: 'object',
			title: 'How the header looks',
			description: 'Empty means your style’s own.',
			stega: false,
			group: 'header',
			fields: HEADER_KEYS.map((key) => lookTokenField(key, undefined, HEADER_TITLES[key]))
		},

		{
			name: 'footerHeading',
			type: 'string',
			title: 'Closing line',
			description:
				'Optional. A last line set large at the top of the footer, on every page: “Your next room starts here.”',
			group: 'footer'
		},
		linkListField({
			name: 'footerButtons',
			title: 'Closing buttons',
			description: 'Under the closing line: “Book a consultation”.',
			group: 'footer'
		}),
		{
			name: 'footerImage',
			type: 'image',
			title: 'Footer photo',
			description: 'Optional. The whole footer sits on it, darkened so the words read.',
			group: 'footer'
		},
		{
			name: 'footerColumns',
			type: 'array',
			title: 'Footer columns',
			group: 'footer',
			of: [
				{
					type: 'object',
					name: 'footerColumn',
					title: 'Column',
					fields: [
						{ name: 'title', type: 'string', title: 'Heading' },
						linkListField({ name: 'links', title: 'Links', appearances: false })
					],
					preview: { select: { title: 'title' } }
				}
			]
		},
		{
			name: 'footerText',
			type: 'string',
			title: 'Footer line',
			description: 'Copyright, a company or tax number, a disclaimer.',
			group: 'footer'
		},
		linkListField({
			name: 'legalLinks',
			title: 'Legal links',
			description: 'Privacy, terms.',
			appearances: false,
			group: 'footer'
		}),
		{
			name: 'showCredit',
			type: 'boolean',
			title: 'Show “Made with Aphex CMS”',
			description: 'A small link in the footer, after your legal links. Thanks for leaving it on.',
			initialValue: true,
			group: 'footer'
		},
		{
			name: 'footerLook',
			type: 'object',
			title: 'How the footer looks',
			description: 'Empty means your style’s own.',
			stega: false,
			group: 'footer',
			fields: FOOTER_KEYS.map((key) =>
				lookTokenField(key, undefined, key === 'footer' ? 'Background' : undefined)
			)
		},

		{
			name: 'businessType',
			type: 'string',
			title: 'Kind of business',
			description:
				'Tells search engines what you are, so results can show your hours, phone and address. It doesn’t change how the site looks.',
			initialValue: 'LocalBusiness',
			list: BUSINESS_TYPES,
			options: { layout: 'dropdown' },
			// The API takes any string; search engines ignore a type they don't know.
			validation: (Rule) =>
				Rule.custom((value) =>
					!value || isBusinessType(value) ? true : 'Choose one from the list.'
				),
			group: 'business'
		},
		{ name: 'phone', type: 'string', title: 'Phone', group: 'business', fieldset: 'reach' },
		{
			name: 'email',
			type: 'string',
			title: 'Email',
			description:
				'Shown on your site, and where form messages go. If it isn’t the one you sign in with, we email it first to check it’s yours.',
			group: 'business',
			fieldset: 'reach'
		},
		{
			name: 'address',
			type: 'text',
			title: 'Address',
			rows: 3,
			description: 'Shown in the footer and the Contact block, with a link to directions.',
			group: 'business',
			fieldset: 'reach'
		},
		{
			name: 'openingHours',
			type: 'array',
			title: 'Days',
			description: 'Shown in the Contact block, and to search engines.',
			group: 'business',
			fieldset: 'hours',
			of: [
				{
					type: 'object',
					name: 'openingHoursRow',
					title: 'Day',
					fieldsets: [{ name: 'times', title: 'Times', options: { columns: 2 } }],
					fields: [
						{
							name: 'day',
							type: 'string',
							title: 'Day',
							list: DAYS,
							options: { layout: 'dropdown' },
							validation: (Rule) => Rule.required()
						},
						{ name: 'closed', type: 'boolean', title: 'Closed' },
						{
							name: 'opens',
							type: 'string',
							title: 'Opens',
							placeholder: '07:00',
							stega: false,
							fieldset: 'times',
							hidden: ({ siblingData }) => siblingData.closed === true
						},
						{
							name: 'closes',
							type: 'string',
							title: 'Closes',
							placeholder: '15:00',
							stega: false,
							fieldset: 'times',
							hidden: ({ siblingData }) => siblingData.closed === true
						}
					],
					preview: {
						select: { day: 'day', closed: 'closed', opens: 'opens', closes: 'closes' },
						prepare: ({ day, closed, opens, closes }) => {
							const text = (v: unknown) =>
								typeof v === 'string' && v.trim() ? v.trim() : undefined;
							const value = text(day);
							const title = DAYS.find((d) => d.value === value)?.title ?? value ?? 'Day';
							if (closed === true) return { title, subtitle: 'Closed' };
							const from = text(opens);
							const to = text(closes);
							const subtitle =
								from && to
									? `${from} – ${to}`
									: from
										? `From ${from}`
										: to
											? `Until ${to}`
											: undefined;
							return { title, subtitle };
						}
					}
				}
			]
		},
		{
			name: 'hoursNote',
			type: 'string',
			title: 'Note',
			placeholder: 'Closed public holidays',
			group: 'business',
			fieldset: 'hours'
		},
		{
			name: 'socials',
			type: 'array',
			title: 'Social links',
			group: 'business',
			of: [
				{
					type: 'object',
					name: 'social',
					title: 'Social link',
					fields: [
						{
							name: 'platform',
							type: 'string',
							title: 'Platform',
							list: [
								{ title: 'Instagram', value: 'instagram' },
								{ title: 'Facebook', value: 'facebook' },
								{ title: 'TikTok', value: 'tiktok' },
								{ title: 'LinkedIn', value: 'linkedin' },
								{ title: 'YouTube', value: 'youtube' },
								{ title: 'X', value: 'x' },
								{ title: 'WhatsApp', value: 'whatsapp' },
								{ title: 'Google reviews', value: 'google' },
								{ title: 'Other', value: 'other' }
							],
							options: { layout: 'dropdown' }
						},
						{
							name: 'url',
							type: 'url',
							title: 'URL',
							stega: false,
							validation: (Rule) => Rule.required()
						}
					],
					preview: { select: { title: 'platform', subtitle: 'url' } }
				}
			]
		},
		{
			name: 'appStoreUrl',
			type: 'url',
			title: 'App Store',
			group: 'business',
			fieldset: 'apps',
			stega: false
		},
		{
			name: 'playStoreUrl',
			type: 'url',
			title: 'Google Play',
			group: 'business',
			fieldset: 'apps',
			stega: false
		},
		{
			name: 'shareImage',
			type: 'image',
			title: 'Share image',
			description: 'Shown when a page is shared, if it has none of its own.',
			group: 'search'
		},
		{
			name: 'googleVerification',
			type: 'string',
			title: 'Google Search Console code',
			description:
				'To see how you show up on Google. In Search Console, add your site’s address as a “URL prefix” property, choose “HTML tag”, and paste the tag (or just its code) here. Publish, then press Verify there.',
			placeholder: '<meta name="google-site-verification" content="…" />',
			group: 'search',
			fieldset: 'engines',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || verificationCode(value)
						? true
						: 'That doesn’t look like a verification code. Paste the tag Google gave you.'
				)
		},
		{
			name: 'bingVerification',
			type: 'string',
			title: 'Bing Webmaster Tools code',
			description:
				'Bing also powers DuckDuckGo and Yahoo search. In Bing Webmaster Tools choose “HTML Meta Tag” and paste it here.',
			placeholder: '<meta name="msvalidate.01" content="…" />',
			group: 'search',
			fieldset: 'engines',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || verificationCode(value)
						? true
						: 'That doesn’t look like a verification code. Paste the tag Bing gave you.'
				)
		},
		{
			name: 'ahrefsVerification',
			type: 'string',
			title: 'Ahrefs code',
			description:
				'For Ahrefs Webmaster Tools (free): in its site verification choose “HTML tag” and paste it here. Semrush needs no code: it reads your site by itself.',
			placeholder: '<meta name="ahrefs-site-verification" content="…" />',
			group: 'search',
			fieldset: 'engines',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || verificationCode(value)
						? true
						: 'That doesn’t look like a verification code. Paste the tag Ahrefs gave you.'
				)
		},
		{
			name: 'trackingCode',
			type: 'text',
			title: 'Tracking code',
			description: `Paste the code your stats tool gives you, and publish. ${Object.values(TRACKER_NAMES).join(', ')} work, and more than one at once: paste each code under the other. Some tools, like Google Analytics, use cookies, so in some countries you need a cookie notice too.`,
			placeholder:
				'<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>',
			rows: 6,
			group: 'search',
			fieldset: 'stats',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					typeof value !== 'string' || !value.trim() || readTrackers(value).length > 0
						? true
						: `That isn’t a code we know. Paste the whole code from ${Object.values(TRACKER_NAMES).join(', ')}.`
				)
		},
		// The one-tool fields from before the box above. They still work, and show
		// only while they hold something, so a site that set them up keeps its stats.
		{
			name: 'ga4',
			type: 'string',
			title: 'Google Analytics measurement ID',
			description:
				'From before the Tracking code box, and still working. To change it, clear it and paste your code in Tracking code instead.',
			hidden: ({ siblingData }) => !siblingData?.ga4,
			placeholder: 'G-XXXXXXXXXX',
			group: 'search',
			fieldset: 'stats',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || ga4Id(value)
						? true
						: 'That doesn’t look like a measurement ID. It starts with G-, like G-AB12CD34EF.'
				)
		},
		{
			name: 'matomoUrl',
			type: 'string',
			title: 'Matomo address',
			description:
				'From before the Tracking code box, and still working. To change it, clear it and the site ID, and paste your Matomo code in Tracking code instead.',
			hidden: ({ siblingData }) => !siblingData?.matomoUrl && !siblingData?.matomoSiteId,
			placeholder: 'https://yourname.matomo.cloud',
			group: 'search',
			fieldset: 'stats',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value) =>
					value === undefined || value === null || value === '' || matomoBase(value)
						? true
						: 'That doesn’t look like a Matomo address. It starts with https://.'
				)
		},
		{
			name: 'matomoSiteId',
			type: 'string',
			title: 'Matomo site ID',
			description: 'A number. In Matomo: Administration, then Websites, then Manage.',
			hidden: ({ siblingData }) => !siblingData?.matomoUrl && !siblingData?.matomoSiteId,
			placeholder: '1',
			group: 'search',
			fieldset: 'stats',
			stega: false,
			validation: (Rule) =>
				Rule.custom((value, context) => {
					if (value === undefined || value === null || value === '')
						return context?.document?.matomoUrl
							? 'Matomo needs the site ID as well as the address.'
							: true;
					return matomoSiteId(value) ? true : 'The site ID is a number, like 1.';
				})
		}
	]
});

export default siteSettings;
