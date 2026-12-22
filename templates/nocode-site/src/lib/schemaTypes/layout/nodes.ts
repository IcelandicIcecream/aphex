import {
	parentOf,
	type Field,
	type FieldVisibilityContext,
	type SchemaType
} from '@aphexcms/cms-core';
import { nodeInsertMenu } from '../insert-menus';
import {
	AlignLeft,
	Newspaper,
	ClipboardList,
	MapPin,
	SeparatorHorizontal,
	Sheet,
	Sparkle,
	Clapperboard,
	CodeXml,
	Code,
	GalleryHorizontal,
	Hash,
	Heading,
	Image,
	LayoutGrid,
	List,
	ListCollapse,
	MousePointerClick,
	MoveHorizontal,
	MoveVertical,
	PanelTop,
	Quote,
	Rows3,
	Shapes,
	Square,
	Star,
	Tag
} from '@lucide/svelte';
import { linkField, linkListField } from '../fields/link';
import { framingField } from '../fields/framing';
import { EMBED_REQUEST, EMBED_SERVICES, checkEmbedUrl } from '../fields/embed';
import { linkAnnotation } from '../post';
import { choice, containerStyleField, dropdown, pick } from './style';
import { iconImageField, symbolField } from '../blocks/shared';
import { postsBlock } from '../blocks/posts';

/** A section's own fields, by name, for a part that offers the same choice. */
const fieldsOf = (type: { fields?: unknown }, names: string[]): Field[] =>
	names
		.map((name) => (type.fields as Field[]).find((field) => field.name === name))
		.filter((field): field is Field => !!field);

/**
 * The layout language: everything a custom section is built from, as registered
 * object types so a container can hold any of them, other containers included
 * (a grid of boxes, each a stack of a photo, a tag and a heading; tabs whose
 * panels hold a grid). The names are what's stored as `_type`; the first twelve
 * kept the names they had when a section was one level deep, so stored sections
 * still read.
 *
 * Containers: stack, grid, box, tabs, accordion, carousel. Each takes the same
 * Style (layout/style.ts). Leaves: the rest.
 */

const COLORS = choice([
	['ink', 'Text colour'],
	['accent', 'Accent'],
	['accent2', 'Second accent'],
	['muted', 'Quiet']
]);

const rotateField: Field = {
	name: 'rotate',
	type: 'number',
	title: 'Tilt',
	description: 'Degrees, −12 to 12. For posters and collage; keep it to one or two things.',
	initialValue: 0,
	min: -12,
	max: 12,
	step: 1
};

const size = (values: [string, string][], initial: string, title = 'Size') =>
	pick('size', title, values, initial);

/**
 * An exact text size, for when the sizes above aren't it: in rem (1 is body text),
 * shrinking with the screen so it still fits a phone. Folded under Advanced.
 */
const exactSizeField: Field = {
	name: 'exactSize',
	type: 'number',
	title: 'Exact size',
	description:
		'In rem: 1 is body text, 4 a large heading. Shrinks on small screens so it still fits. Empty: the size above.',
	min: 0.6,
	max: 14,
	step: 0.05,
	fieldset: 'advanced'
};
const advancedFieldset = [{ name: 'advanced', title: 'Advanced', options: { collapsed: true } }];
const sml: [string, string][] = [
	['s', 'Small'],
	['m', 'Medium'],
	['l', 'Large']
];

// ---------------------------------------------------------------------------
// Leaves
// ---------------------------------------------------------------------------

const leaves: SchemaType[] = [
	{
		type: 'object',
		name: 'compLabel',
		title: 'Label',
		description: 'A short line above a heading.',
		icon: Tag,
		fields: [
			{ name: 'text', type: 'string', title: 'Text', validation: (Rule) => Rule.required() },
			pick(
				'look',
				'Look',
				[
					['plain', 'A line of text'],
					['chip', 'A chip, like a tag']
				],
				'plain'
			)
		],
		preview: {
			select: { title: 'text' },
			prepare: ({ title }) => ({ title: String(title ?? ''), subtitle: 'Label' })
		}
	},
	{
		type: 'object',
		name: 'compHeading',
		title: 'Heading',
		description: 'Any size, up to as wide as the page.',
		icon: Heading,
		fieldsets: advancedFieldset,
		fields: [
			{
				name: 'text',
				type: 'text',
				title: 'Text',
				rows: 2,
				description: 'Put *asterisks* around words to set them in the accent.',
				validation: (Rule) => Rule.required()
			},
			size(
				[
					['s', 'Small'],
					['m', 'Medium'],
					['l', 'Large'],
					['xl', 'Extra large'],
					['display', 'Display'],
					['giant', 'Giant: as wide as the page']
				],
				'l'
			),
			{
				name: 'outline',
				type: 'boolean',
				title: 'Outlined letters',
				initialValue: false,
				// Thin outlines only read at display sizes; the renderer draws them only there.
				hidden: ({ siblingData }) => siblingData.size !== 'display' && siblingData.size !== 'giant'
			},
			{
				name: 'color',
				type: 'string',
				title: 'Colour',
				initialValue: 'ink',
				list: COLORS,
				options: dropdown
			},
			{ name: 'italic', type: 'boolean', title: 'Italic', initialValue: false },
			exactSizeField,
			rotateField
		],
		preview: { select: { title: 'text', subtitle: 'size' } }
	},
	{
		type: 'object',
		name: 'compText',
		title: 'Text',
		description: 'Paragraphs and lists, with bold, italic and links.',
		icon: AlignLeft,
		fieldsets: advancedFieldset,
		fields: [
			{
				// Rich: bold, italic, links (a page by reference, so it follows the page), lists.
				name: 'content',
				type: 'array',
				title: 'Text',
				of: [
					{
						type: 'block',
						styles: [{ title: 'Paragraph', value: 'normal' }],
						lists: [
							{ title: 'Bullets', value: 'bullet' },
							{ title: 'Numbers', value: 'number' }
						],
						marks: {
							decorators: [
								{ title: 'Bold', value: 'strong' },
								{ title: 'Italic', value: 'em' }
							],
							annotations: [linkAnnotation]
						}
					}
				]
			},
			{
				// Plain text, from before Text took bold and links: still shown while it's
				// the only text, and offered only while it holds some.
				name: 'text',
				type: 'text',
				title: 'Plain text (older)',
				rows: 4,
				description:
					'Text written before Text took bold and links. Copy it into Text above, then clear this.',
				hidden: ({ siblingData }) => !siblingData.text
			},
			size(
				[
					['small', 'Small'],
					['normal', 'Normal'],
					['large', 'Large']
				],
				'normal'
			),
			{
				name: 'color',
				type: 'string',
				title: 'Colour',
				initialValue: 'ink',
				list: COLORS,
				options: dropdown
			},
			exactSizeField
		],
		preview: {
			select: { rich: 'content.0.children.0.text', plain: 'text' },
			prepare: ({ rich, plain }) => ({
				title: String(rich ?? plain ?? '').slice(0, 80),
				subtitle: 'Text'
			})
		}
	},
	{
		type: 'object',
		name: 'compImage',
		title: 'Photo or illustration',
		description: 'In any frame, or none.',
		icon: Image,
		fields: [
			{ name: 'image', type: 'image', title: 'Image', validation: (Rule) => Rule.required() },
			pick(
				'ratio',
				'Shape of the frame',
				[
					['4 / 5', 'Portrait 4:5'],
					['3 / 4', 'Portrait 3:4'],
					['1 / 1', 'Square'],
					['4 / 3', 'Landscape 4:3'],
					['16 / 9', 'Wide 16:9'],
					['21 / 9', 'Panorama'],
					['auto', 'As the image is']
				],
				'4 / 5'
			),
			pick(
				'shape',
				'Corners',
				[
					['brand', 'As the brand'],
					['square', 'Square'],
					['round', 'Round'],
					['arch', 'Arch'],
					['circle', 'Circle'],
					['none', 'No frame (illustrations, logos, cut-outs)']
				],
				'brand'
			),
			framingField({ frame: false }),
			{
				name: 'maxHeight',
				type: 'number',
				title: 'At most (rem)',
				description: 'Caps the height, for icons and small art. Empty: no cap.',
				min: 1,
				max: 60,
				step: 1
			},
			rotateField
		],
		preview: {
			select: { title: 'ratio', media: 'image' },
			prepare: ({ media }) => ({ title: 'Image', media: media as string | undefined })
		}
	},
	// Live content: the same choices as the Latest posts section (its own field
	// definitions), filled in by the server (server/site.ts), so a custom layout
	// still updates itself.
	{
		type: 'object',
		name: 'compPosts',
		title: 'Latest posts',
		description: 'Your newest blog posts, or the ones you pick, always up to date.',
		icon: Newspaper,
		fields: [
			...fieldsOf(postsBlock, ['source', 'category', 'posts', 'count']),
			pick(
				'look',
				'Shown as',
				[
					['cards', 'Cards with photos'],
					['list', 'A list of titles']
				],
				'cards'
			),
			{
				name: 'columns',
				type: 'number',
				title: 'Across',
				initialValue: 3,
				min: 1,
				max: 4,
				step: 1,
				options: { layout: 'slider' },
				hidden: ({ siblingData }) => siblingData.look === 'list'
			}
		],
		preview: { prepare: () => ({ title: 'Latest posts' }) }
	},
	{
		type: 'object',
		name: 'compIcon',
		title: 'Icon',
		description: 'One icon, from the library or your own.',
		icon: Sparkle,
		fields: [
			symbolField,
			{
				...iconImageField,
				description:
					'Your own icon, best as an SVG or a PNG with a see-through background. Shown instead of the icon above.'
			},
			size(
				[
					['s', 'Small'],
					['m', 'Medium'],
					['l', 'Large'],
					['xl', 'Extra large']
				],
				'm'
			),
			{ name: 'tile', type: 'boolean', title: 'On a coloured tile', initialValue: false }
		],
		preview: {
			select: { media: 'iconImage' },
			prepare: ({ media }) => ({ title: 'Icon', media: media as string | undefined })
		}
	},
	{
		type: 'object',
		name: 'compDivider',
		title: 'Divider',
		description: 'A line between things.',
		icon: SeparatorHorizontal,
		fields: [
			pick(
				'line',
				'Line',
				[
					['solid', 'Solid'],
					['dashed', 'Dashed'],
					['dotted', 'Dotted'],
					['thick', 'Thick']
				],
				'solid'
			),
			pick(
				'length',
				'Length',
				[
					['full', 'All the way across'],
					['short', 'Short']
				],
				'full'
			),
			{
				name: 'color',
				type: 'string',
				title: 'Colour',
				initialValue: 'muted',
				list: COLORS,
				options: dropdown
			},
			size(sml, 'm', 'Space around it')
		],
		preview: { prepare: () => ({ title: 'Divider' }) }
	},
	{
		type: 'object',
		name: 'compTable',
		title: 'Table',
		description: 'Rows and columns: opening hours, sizes, a comparison, a timetable.',
		icon: Sheet,
		fields: [
			{
				name: 'rows',
				type: 'array',
				title: 'Rows',
				description: 'Each row its cells, left to right.',
				of: [
					{
						type: 'object',
						name: 'compTableRow',
						title: 'Row',
						fields: [{ name: 'cells', type: 'array', title: 'Cells', of: [{ type: 'string' }] }],
						preview: {
							select: { cells: 'cells' },
							prepare: ({ cells }) => ({ title: Array.isArray(cells) ? cells.join(' · ') : 'Row' })
						}
					}
				]
			},
			{ name: 'header', type: 'boolean', title: 'First row is headings', initialValue: true },
			{
				name: 'striped',
				type: 'boolean',
				title: 'Stripes',
				description: 'Every other row shaded, for long tables.',
				initialValue: false
			}
		],
		preview: { prepare: () => ({ title: 'Table' }) }
	},
	{
		type: 'object',
		name: 'compForm',
		title: 'Form',
		description: 'One of your forms: an enquiry, a booking request, a sign-up.',
		icon: ClipboardList,
		fields: [
			{
				name: 'form',
				type: 'reference',
				title: 'Form',
				to: [{ type: 'form' }],
				validation: (Rule) => Rule.required()
			},
			{
				name: 'compact',
				type: 'boolean',
				title: 'Compact',
				description: 'Fields side by side where they fit, for a short form like an email sign-up.',
				initialValue: false
			}
		],
		preview: {
			select: { title: 'form.title' },
			prepare: ({ title }) => ({ title: String(title ?? 'Form'), subtitle: 'Form' })
		}
	},
	{
		type: 'object',
		name: 'compMap',
		title: 'Map',
		description: 'A map of an address. Empty: your business address.',
		icon: MapPin,
		fields: [
			{
				name: 'address',
				type: 'text',
				title: 'Address',
				rows: 2,
				description:
					'Empty: the address in Site settings, under Business. The map is Google’s, loaded when someone scrolls to it.'
			},
			pick(
				'aspect',
				'Shape',
				[
					['video', 'Wide'],
					['square', 'Square'],
					['tall', 'Tall']
				],
				'video'
			)
		],
		preview: {
			select: { title: 'address' },
			prepare: ({ title }) => ({ title: String(title || 'Your business address'), subtitle: 'Map' })
		}
	},
	{
		type: 'object',
		name: 'compVideo',
		title: 'Video',
		description: 'A short clip that plays silently on a loop, in a frame like a photo.',
		icon: Clapperboard,
		fields: [
			{
				name: 'video',
				type: 'file',
				title: 'Video',
				description:
					'MP4 or WebM, a few seconds long and under a few MB. It plays without sound and with no controls.',
				accept: 'video/mp4,video/webm,.mp4,.webm',
				validation: (Rule) => Rule.required()
			},
			{
				name: 'poster',
				type: 'image',
				title: 'Still',
				description:
					'Optional, and recommended. Shown while it loads and to visitors who turn motion off.'
			},
			pick(
				'ratio',
				'Shape of the frame',
				[
					['4 / 5', 'Portrait 4:5'],
					['1 / 1', 'Square'],
					['4 / 3', 'Landscape 4:3'],
					['16 / 9', 'Wide 16:9'],
					['21 / 9', 'Panorama']
				],
				'16 / 9'
			),
			pick(
				'shape',
				'Corners',
				[
					['brand', 'As the brand'],
					['square', 'Square'],
					['round', 'Round'],
					['arch', 'Arch'],
					['circle', 'Circle']
				],
				'brand'
			),
			rotateField
		],
		preview: {
			select: { media: 'poster' },
			prepare: ({ media }) => ({ title: 'Video', media: media as string | undefined })
		}
	},
	{
		type: 'object',
		name: 'compEmbed',
		title: 'Embed',
		description:
			'A video, an Instagram or TikTok post, a form (Typeform, Tally, Google Forms), a map, a booking page or a playlist.',
		icon: CodeXml,
		fields: [
			{
				name: 'url',
				type: 'string',
				title: 'Link',
				stega: false,
				description: `Paste the link from ${EMBED_SERVICES}. For Instagram or TikTok, one post’s link. ${EMBED_REQUEST}`,
				validation: (Rule) => Rule.required().custom(checkEmbedUrl)
			},
			pick(
				'aspect',
				'Shape',
				[
					['auto', 'Fits the link'],
					['video', 'Wide (16:9)'],
					['square', 'Square'],
					['tall', 'Tall']
				],
				'auto',
				{
					description:
						'Fits the link: tall for forms, booking pages and posts, square for Spotify, wide for videos and maps.'
				}
			)
		],
		preview: {
			select: { title: 'url' },
			prepare: ({ title }) => ({ title: String(title ?? 'Embed'), subtitle: 'Embed' })
		}
	},
	{
		type: 'object',
		name: 'compButtons',
		title: 'Buttons',
		description: 'One or two, or text links.',
		icon: MousePointerClick,
		fields: [linkListField({})],
		preview: { prepare: () => ({ title: 'Buttons' }) }
	},
	{
		type: 'object',
		name: 'compList',
		title: 'List',
		description: 'Points marked with dashes, ticks, numbers or arrows.',
		icon: List,
		fields: [
			{ name: 'items', type: 'array', title: 'Items', of: [{ type: 'string' }] },
			pick(
				'marker',
				'Marker',
				[
					['dash', 'Dashes'],
					['check', 'Ticks'],
					['number', 'Numbers'],
					['arrow', 'Arrows'],
					['none', 'Nothing']
				],
				'dash'
			)
		],
		preview: { prepare: () => ({ title: 'List' }) }
	},
	{
		type: 'object',
		name: 'compStat',
		title: 'Figure',
		description: 'A big number with what it means.',
		icon: Hash,
		fields: [
			{
				name: 'value',
				type: 'string',
				title: 'Figure',
				placeholder: '1952',
				validation: (Rule) => Rule.required()
			},
			{ name: 'label', type: 'string', title: 'What it is', placeholder: 'the year we opened' }
		],
		preview: { select: { title: 'value', subtitle: 'label' } }
	},
	{
		type: 'object',
		name: 'compQuote',
		title: 'Quote',
		description: 'Someone’s words, with their name.',
		icon: Quote,
		fields: [
			{
				name: 'quote',
				type: 'text',
				title: 'Quote',
				rows: 3,
				validation: (Rule) => Rule.required()
			},
			{ name: 'name', type: 'string', title: 'Who said it' },
			{
				name: 'detail',
				type: 'string',
				title: 'Detail',
				description: 'A role, a business, a suburb.'
			},
			{ name: 'stars', type: 'number', title: 'Stars', min: 1, max: 5, step: 1 },
			size(
				[
					['normal', 'Normal'],
					['large', 'Large']
				],
				'large'
			)
		],
		preview: { select: { title: 'quote', subtitle: 'name' } }
	},
	{
		type: 'object',
		name: 'compRating',
		title: 'Rating',
		description: 'Stars and a line, like “4.8 · 70K ratings”.',
		icon: Star,
		fields: [
			// A slider, so the score can't go past five (a typed 7 drew five stars anyway).
			{
				name: 'score',
				type: 'number',
				title: 'Stars',
				min: 0,
				max: 5,
				step: 0.1,
				initialValue: 5,
				options: { layout: 'slider' }
			},
			{ name: 'text', type: 'string', title: 'Line', placeholder: '4.8 · 70K ratings' }
		],
		preview: {
			select: { title: 'text' },
			prepare: ({ title }) => ({ title: `★ ${String(title ?? '')}` })
		}
	},
	{
		type: 'object',
		name: 'compShape',
		title: 'Shape',
		description: 'A flat shape in a brand colour, for collage.',
		icon: Shapes,
		fields: [
			pick(
				'shape',
				'Shape',
				[
					['circle', 'Circle'],
					['square', 'Square'],
					['pill', 'Pill'],
					['arch', 'Arch'],
					['star', 'Burst'],
					['rule', 'Thick line']
				],
				'circle'
			),
			{
				name: 'color',
				type: 'string',
				title: 'Colour',
				initialValue: 'accent',
				list: COLORS.filter((c) => c.value !== 'muted'),
				options: dropdown
			},
			size(sml, 'm'),
			rotateField
		],
		preview: {
			select: { title: 'shape' },
			prepare: ({ title }) => ({ title: `Shape: ${String(title ?? '')}` })
		}
	},
	{
		type: 'object',
		name: 'compLogos',
		title: 'Row of logos',
		description: 'Partners, payment methods, app-store badges.',
		icon: Rows3,
		fields: [
			{
				name: 'logos',
				type: 'array',
				title: 'Logos',
				of: [
					{
						type: 'object',
						name: 'compLogo',
						title: 'Logo',
						fields: [
							{
								name: 'image',
								type: 'image',
								title: 'Logo',
								validation: (Rule) => Rule.required()
							},
							{
								name: 'name',
								type: 'string',
								title: 'Name',
								description: 'Read out by screen readers.'
							},
							{ name: 'url', type: 'string', title: 'Link', stega: false }
						],
						preview: { select: { title: 'name', media: 'image' } }
					}
				]
			},
			size(sml, 'm', 'Height')
		],
		preview: { prepare: () => ({ title: 'Row of logos' }) }
	},
	{
		type: 'object',
		name: 'compCode',
		title: 'Code',
		description: 'Code in a monospaced box.',
		icon: Code,
		fields: [
			{ name: 'filename', type: 'string', title: 'File name', placeholder: 'post.ts' },
			{ name: 'code', type: 'text', title: 'Code', rows: 10, validation: (Rule) => Rule.required() }
		],
		preview: {
			select: { title: 'filename' },
			prepare: ({ title }) => ({ title: String(title || 'Code') })
		}
	},
	{
		type: 'object',
		name: 'compSpace',
		title: 'Space',
		description: 'Room between two things.',
		icon: MoveVertical,
		fields: [size(sml, 'm')],
		preview: {
			select: { title: 'size' },
			prepare: ({ title }) => ({ title: `Space: ${String(title ?? '')}` })
		}
	}
];

// ---------------------------------------------------------------------------
// Containers
// ---------------------------------------------------------------------------

/** Every node, by name: what a container's `children` may hold. */
export const NODE_TYPES = [
	'compStack',
	'compGrid',
	'compBox',
	'compTabs',
	'compAccordion',
	'compCarousel',
	'compMarquee',
	...leaves.map((leaf) => leaf.name)
] as const;

const children = (title = 'Contents'): Field => ({
	name: 'children',
	type: 'array',
	title,
	of: NODE_TYPES.map((type) => ({ type })),
	options: { insertMenu: nodeInsertMenu }
});

const GAPS: [string, string][] = [
	['none', 'None'],
	['xs', 'Tiny'],
	['s', 'Small'],
	['m', 'Medium'],
	['l', 'Large'],
	['xl', 'Extra large']
];

/** How much of a grid a container takes when it's in one. */
const spanField: Field = {
	name: 'span',
	type: 'number',
	title: 'Columns it spans in a grid',
	description: 'When this sits in a grid. Empty: one column.',
	min: 1,
	max: 12,
	step: 1
};

/** Tabs across the top show only titles: an item's summary and links are for a list beside the panel. */
const titlesOnly = ({ siblingData, documentData }: FieldVisibilityContext) => {
	const owner = parentOf(documentData, siblingData);
	return owner?._type === 'compTabs' && owner.placement === 'top';
};

const panelItem = {
	type: 'object',
	name: 'compPanel',
	title: 'Item',
	fields: [
		{ name: 'title', type: 'string', title: 'Title', validation: (Rule) => Rule.required() },
		{ name: 'icon', type: 'image', title: 'Icon', description: 'A small image beside the title.' },
		{
			name: 'summary',
			type: 'text',
			title: 'Summary',
			rows: 2,
			description: 'A line under the title in the list.',
			hidden: titlesOnly
		},
		{
			...linkListField({
				name: 'links',
				title: 'Links in the list',
				description: 'Shown under the title while it’s open, like “Invoices ›”.',
				appearances: false
			}),
			hidden: titlesOnly
		},
		children('Panel')
	] satisfies Field[],
	preview: { select: { title: 'title', media: 'icon' } }
};

// Each container lists its contents first: that is what it's opened for, and
// its arrangement settings follow.
const containers: SchemaType[] = [
	{
		type: 'object',
		name: 'compStack',
		title: 'Stack',
		description: 'Things one after another, down or across.',
		icon: Rows3,
		fields: [
			children(),
			pick(
				'direction',
				'Direction',
				[
					['column', 'Down'],
					['row', 'Across']
				],
				'column'
			),
			{
				name: 'wrap',
				type: 'boolean',
				title: 'Wrap onto more lines',
				initialValue: true,
				hidden: ({ siblingData }) => siblingData.direction !== 'row'
			},
			{
				name: 'stackOnPhones',
				type: 'boolean',
				title: 'Go down on phones',
				initialValue: true,
				hidden: ({ siblingData }) => siblingData.direction !== 'row'
			},
			pick('gap', 'Space between', GAPS, 'm'),
			pick(
				'align',
				'Line up',
				[
					['stretch', 'Fill'],
					['start', 'Start'],
					['center', 'Centre'],
					['end', 'End'],
					['baseline', 'Text baselines']
				],
				'stretch'
			),
			pick(
				'justify',
				'Spread',
				[
					['start', 'Start'],
					['center', 'Centre'],
					['end', 'End'],
					['between', 'Spread out']
				],
				'start'
			),
			spanField,
			containerStyleField()
		],
		preview: {
			select: { title: 'direction' },
			prepare: ({ title }) => ({ title: title === 'row' ? 'Stack across' : 'Stack' })
		}
	},
	{
		type: 'object',
		name: 'compGrid',
		title: 'Grid',
		description: 'Columns of anything: cards, figures, logos, photos.',
		icon: LayoutGrid,
		fields: [
			children('Items'),
			{
				name: 'columns',
				type: 'number',
				title: 'Columns',
				initialValue: 3,
				min: 1,
				max: 12,
				step: 1
			},
			{
				name: 'columnsTablet',
				type: 'number',
				title: 'Columns on tablets',
				description: 'Empty: two, or fewer if there are fewer.',
				min: 1,
				max: 6,
				step: 1
			},
			{
				name: 'columnsPhone',
				type: 'number',
				title: 'Columns on phones',
				initialValue: 1,
				min: 1,
				max: 3,
				step: 1
			},
			pick(
				'flow',
				'Arrangement',
				[
					['rows', 'In rows'],
					['masonry', 'Staggered (a wall of different heights)']
				],
				'rows'
			),
			pick('gap', 'Space between', GAPS, 'm'),
			// A staggered wall is columns of different heights: nothing to line up.
			pick(
				'align',
				'Line up',
				[
					['stretch', 'Same height'],
					['start', 'Top'],
					['center', 'Middle'],
					['end', 'Bottom']
				],
				'stretch',
				{
					hidden: ({ siblingData }) => siblingData.flow === 'masonry'
				}
			),
			{
				name: 'dividers',
				type: 'boolean',
				title: 'Lines between',
				description: 'Drawn as the brand draws lines.',
				initialValue: false
			},
			spanField,
			containerStyleField()
		],
		preview: {
			select: { title: 'columns' },
			prepare: ({ title }) => ({ title: `Grid, ${title ?? 3} across` })
		}
	},
	{
		type: 'object',
		name: 'compBox',
		title: 'Box',
		description: 'A card or a panel: its own background, padding, border, shadow, and a link.',
		icon: Square,
		fields: [
			children(),
			pick(
				'over',
				'Put the rest over the first',
				[
					['none', 'No: one after another'],
					['top-left', 'Over it, top left'],
					['top-right', 'Over it, top right'],
					['bottom-left', 'Over it, bottom left'],
					['bottom-right', 'Over it, bottom right'],
					['center', 'Over it, in the middle'],
					['bottom', 'Over it, along the bottom']
				],
				'none',
				{
					description:
						'A badge on a photo’s corner, words over a picture. The first thing is the base; to lay several things over it, put them in a Stack. What comes later sits in front.'
				}
			),
			pick('gap', 'Space between', GAPS, 's'),
			pick(
				'align',
				'Contents sit',
				[
					['start', 'At the top'],
					['center', 'In the middle'],
					['end', 'At the bottom'],
					['between', 'Spread top to bottom']
				],
				'start'
			),
			{
				name: 'bleed',
				type: 'boolean',
				title: 'First image to the edges',
				description: 'A photo first in the box runs to its edges, above the padding.',
				initialValue: false
			},
			linkField({ name: 'link', title: 'Whole box links to' }),
			spanField,
			{
				...containerStyleField(),
				initialValue: { padding: 'm', border: 'line' }
			} as Field
		],
		preview: { prepare: () => ({ title: 'Box' }) }
	},
	{
		type: 'object',
		name: 'compTabs',
		title: 'Tabs',
		description: 'A list of items; choosing one shows its panel. Across the top or beside.',
		icon: PanelTop,
		fields: [
			{ name: 'items', type: 'array', title: 'Items', of: [panelItem] },
			pick(
				'placement',
				'Where the list sits',
				[
					['top', 'Across the top'],
					['side', 'Beside the panel']
				],
				'side'
			),
			pick(
				'look',
				'The chosen item',
				[
					['pill', 'Filled'],
					['outline', 'Outlined, as the brand draws lines'],
					['underline', 'Underlined'],
					['bar', 'A bar beside it']
				],
				'outline'
			),
			spanField,
			containerStyleField()
		],
		preview: { prepare: () => ({ title: 'Tabs' }) }
	},
	{
		type: 'object',
		name: 'compAccordion',
		title: 'Accordion',
		description: 'Items that open one at a time.',
		icon: ListCollapse,
		fields: [
			{ name: 'items', type: 'array', title: 'Items', of: [panelItem] },
			{ name: 'firstOpen', type: 'boolean', title: 'First item open', initialValue: true },
			spanField,
			containerStyleField()
		],
		preview: { prepare: () => ({ title: 'Accordion' }) }
	},
	{
		type: 'object',
		name: 'compCarousel',
		title: 'Carousel',
		description: 'A row that scrolls sideways, with arrows.',
		icon: GalleryHorizontal,
		fields: [
			children('Slides'),
			{
				name: 'perView',
				type: 'number',
				title: 'Showing at once',
				initialValue: 3,
				min: 1,
				max: 5,
				step: 1
			},
			{
				name: 'perViewPhone',
				type: 'number',
				title: 'Showing at once on phones',
				initialValue: 1,
				min: 1,
				max: 2,
				step: 0.5
			},
			pick('gap', 'Space between', GAPS, 'm'),
			{ name: 'arrows', type: 'boolean', title: 'Arrows', initialValue: true },
			spanField,
			containerStyleField()
		],
		preview: { prepare: () => ({ title: 'Carousel' }) }
	},
	{
		type: 'object',
		name: 'compMarquee',
		title: 'Moving row',
		description:
			'Things drifting past in a loop: logos, photos, words, cards. It stops while the mouse is over it.',
		icon: MoveHorizontal,
		fields: [
			children('Things in the row'),
			pick(
				'direction',
				'Moves',
				[
					['left', 'To the left'],
					['right', 'To the right']
				],
				'left'
			),
			pick(
				'speed',
				'Speed',
				[
					['slow', 'Slow'],
					['normal', 'Normal'],
					['fast', 'Fast']
				],
				'normal'
			),
			pick('gap', 'Space between', GAPS, 'm'),
			{ name: 'fade', type: 'boolean', title: 'Fade at the ends', initialValue: true },
			spanField,
			containerStyleField()
		],
		preview: { prepare: () => ({ title: 'Moving row' }) }
	}
];

export const layoutNodes: SchemaType[] = [...containers, ...leaves];

/** Every node type, for an `of` list. */
export const nodeRefs = () => NODE_TYPES.map((type) => ({ type }));
