import type { TypeReference } from '@aphexcms/cms-core';
import { Quote, Users, BadgeDollarSign, ReceiptText, MapPin, ClipboardList } from '@lucide/svelte';
import {
	anchorField,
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
	tagsField,
	variantField,
	showLayoutName
} from './shared';
import { blockStyleField } from '../layout/style';
import { linkField, linkListField } from '../fields/link';
import { framingField } from '../fields/framing';
import { pictures } from '../pictures';
import { LAYOUT_PICTURES } from '../pictures/layouts';

export const testimonials: TypeReference = showLayoutName({
	type: 'testimonials',
	title: 'Testimonials',
	description: 'What your customers say about you.',
	icon: Quote,
	fields: [
		variantField(
			[
				{ title: 'Cards', value: 'cards' },
				{ title: 'One big quote', value: 'spotlight' },
				{ title: 'Wall', value: 'wall' },
				{ title: 'Moving rows', value: 'rows' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.testimonials)
		),
		...sectionHeaderFields,
		ratingField,
		{
			name: 'items',
			type: 'array',
			title: 'Quotes',
			of: [
				{
					type: 'object',
					name: 'testimonial',
					title: 'Quote',
					fields: [
						{
							name: 'quote',
							type: 'text',
							title: 'Quote',
							rows: 3,
							validation: (Rule) => Rule.required()
						},
						{ name: 'name', type: 'string', title: 'Name' },
						{
							name: 'detail',
							type: 'string',
							title: 'Detail',
							description: 'A role, a business, a suburb, “Regular since 2019”.'
						},
						{ name: 'stars', type: 'number', title: 'Stars', min: 1, max: 5, step: 1 },
						{
							name: 'metric',
							type: 'string',
							title: 'Result',
							description: 'A number that backs it up, like “3× more jobs”.',
							// One big quote shows the words, not the number.
							hidden: (context) => ownerOf(context).variant === 'spotlight'
						},
						{ name: 'avatar', type: 'image', title: 'Photo or logo' }
					],
					preview: { select: { title: 'name', subtitle: 'quote', media: 'avatar' } }
				}
			]
		},
		linkListField({ description: 'Like “Read all reviews”.' }),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Testimonials', select: { title: 'heading', subtitle: 'variant' } }
});

export const team: TypeReference = {
	type: 'team',
	title: 'Team',
	description: 'The people behind the business.',
	icon: Users,
	fields: [
		variantField(
			[
				{ title: 'Grid', value: 'grid' },
				{ title: 'List with bios', value: 'list' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.team)
		),
		...sectionHeaderFields,
		{
			name: 'members',
			type: 'array',
			title: 'People',
			of: [
				{
					type: 'object',
					name: 'teamMember',
					title: 'Person',
					fields: [
						{ name: 'name', type: 'string', title: 'Name', validation: (Rule) => Rule.required() },
						{ name: 'role', type: 'string', title: 'Role' },
						{ name: 'bio', type: 'text', title: 'Bio', rows: 3 },
						// The list with bios has no portraits.
						{
							name: 'photo',
							type: 'image',
							title: 'Photo',
							hidden: (context) => ownerOf(context).variant === 'list'
						},
						framingField({
							image: 'photo',
							hidden: (context) => ownerOf(context).variant === 'list'
						}),
						linkField({ title: 'Link', appearances: false })
					],
					preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } }
				}
			]
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Team', select: { title: 'heading' } }
};

/** Plans: SaaS tiers, packages, memberships. With an optional comparison table. */
export const pricing: TypeReference = {
	type: 'pricing',
	title: 'Pricing',
	description: 'Plans or packages side by side.',
	icon: BadgeDollarSign,
	fields: [
		variantField(
			[
				{ title: 'Side by side', value: 'cards' },
				{ title: 'One plan, with a pitch', value: 'single' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.pricing)
		),
		{
			name: 'tags',
			type: 'array',
			title: 'Moving tags',
			description:
				'Optional. Short words drifting under the pitch, like what the plan covers: “Weddings”, “Portraits”. A photo makes each a chip with a picture.',
			hidden: ({ siblingData }) => siblingData.variant !== 'single',
			of: [
				{
					type: 'object',
					name: 'pricingTag',
					title: 'Tag',
					fields: [
						{
							name: 'label',
							type: 'string',
							title: 'Words',
							validation: (Rule) => Rule.required()
						},
						{ name: 'image', type: 'image', title: 'Photo' }
					],
					preview: { select: { title: 'label', media: 'image' } }
				}
			]
		},
		...sectionHeaderFields,
		{
			name: 'billingToggle',
			type: 'boolean',
			title: 'Monthly / yearly switch',
			description: 'Shows a switch when plans have a yearly price.',
			// One plan, with a pitch shows the first plan alone: no switch, no table.
			hidden: ({ siblingData }) => siblingData.variant === 'single'
		},
		{
			name: 'yearlyNote',
			type: 'string',
			title: 'Yearly note',
			placeholder: 'Save up to 30%',
			hidden: ({ siblingData }) =>
				siblingData.billingToggle !== true || siblingData.variant === 'single'
		},
		{
			name: 'plans',
			type: 'array',
			title: 'Plans',
			of: [
				{
					type: 'object',
					name: 'plan',
					title: 'Plan',
					fields: [
						{ name: 'name', type: 'string', title: 'Name', validation: (Rule) => Rule.required() },
						{ name: 'description', type: 'string', title: 'Description' },
						{
							name: 'price',
							type: 'string',
							title: 'Price',
							placeholder: '$9.99',
							description: 'As it should read: “$9.99”, “Free”, “From $120”, “Let’s talk”.'
						},
						{ name: 'period', type: 'string', title: 'Per', placeholder: '/month' },
						{
							name: 'yearlyPrice',
							type: 'string',
							title: 'Price when paid yearly',
							description: 'Shown when the switch is on yearly.',
							hidden: (context) => ownerOf(context).billingToggle !== true
						},
						{
							name: 'originalPrice',
							type: 'string',
							title: 'Was',
							description: 'Shown struck through.'
						},
						// One plan, with a pitch shows a single plan and no badges.
						{
							name: 'badge',
							type: 'string',
							title: 'Badge',
							placeholder: 'Most popular',
							hidden: (context) => ownerOf(context).variant === 'single'
						},
						{
							name: 'highlighted',
							type: 'boolean',
							title: 'Make this one stand out',
							description:
								'With One plan, with a pitch: the plan that’s shown (otherwise the first).'
						},
						{
							name: 'featuresIntro',
							type: 'string',
							title: 'Above the list',
							placeholder: 'Everything in Starter, plus:',
							description:
								'Optional. A line over what’s included, so a bigger plan lists only what it adds.'
						},
						stringListField('features', 'What’s included'),
						linkField({ name: 'link', title: 'Button', appearances: true })
					],
					preview: { select: { title: 'name', subtitle: 'price' } }
				}
			]
		},
		{
			name: 'comparison',
			type: 'array',
			title: 'Comparison table',
			description:
				'Optional. One row per feature, one value per plan in the same order as the plans. Use ✓ and — for yes and no.',
			hidden: ({ siblingData }) => siblingData.variant === 'single',
			of: [
				{
					type: 'object',
					name: 'comparisonRow',
					title: 'Row',
					fields: [
						{
							name: 'label',
							type: 'string',
							title: 'Feature',
							validation: (Rule) => Rule.required()
						},
						stringListField('values', 'Values, one per plan')
					],
					preview: { select: { title: 'label' } }
				}
			]
		},
		{ name: 'footnote', type: 'text', title: 'Small print', rows: 2 },
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Pricing', select: { title: 'heading' } }
};

/**
 * Prices typed into the page: a salon's services, a tradie's rates, a short café
 * board. A restaurant's real menu is the Menus feature instead (../menu.ts): its
 * dishes are data, with dietary marks and a link of their own.
 */
export const priceList: TypeReference = {
	type: 'priceList',
	title: 'Price list',
	description: 'Services or items with prices, typed into the page.',
	icon: ReceiptText,
	fields: [
		variantField(
			[
				{ title: 'Columns', value: 'columns' },
				{ title: 'Single list', value: 'list' },
				{ title: 'Table', value: 'table' },
				{ title: 'Split', value: 'split' },
				{ title: 'Centred', value: 'centred' },
				{ title: 'Cards with photos', value: 'cards' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.priceList)
		),
		...sectionHeaderFields,
		{
			name: 'categories',
			type: 'array',
			title: 'Sections',
			of: [
				{
					type: 'object',
					name: 'priceCategory',
					title: 'Section',
					fields: [
						{
							name: 'name',
							type: 'string',
							title: 'Name',
							placeholder: 'Breakfast',
							validation: (Rule) => Rule.required()
						},
						introField,
						{
							name: 'items',
							type: 'array',
							title: 'Items',
							of: [
								{
									type: 'object',
									name: 'priceItem',
									title: 'Item',
									fields: [
										{
											name: 'name',
											type: 'string',
											title: 'Name',
											validation: (Rule) => Rule.required()
										},
										{ name: 'description', type: 'string', title: 'Description' },
										{ name: 'price', type: 'string', title: 'Price', placeholder: '$18' },
										{
											name: 'duration',
											type: 'string',
											title: 'How long it takes',
											placeholder: '45 min'
										},
										tagsField('tags', 'Tags', 'V, GF, New'),
										{
											name: 'image',
											type: 'image',
											title: 'Photo',
											// Only “Cards with photos” shows them: item → section → block.
											hidden: (context) =>
												(ownerOf({
													siblingData: ownerOf(context),
													documentData: context.documentData
												}).variant ?? 'columns') !== 'cards'
										},
										framingField({
											frame: false,
											hidden: (context) =>
												(ownerOf({
													siblingData: ownerOf(context),
													documentData: context.documentData
												}).variant ?? 'columns') !== 'cards'
										})
									],
									preview: { select: { title: 'name', subtitle: 'price', media: 'image' } }
								}
							]
						}
					],
					preview: { select: { title: 'name' } }
				}
			]
		},
		{
			name: 'footnote',
			type: 'text',
			title: 'Small print',
			rows: 2,
			placeholder: 'Surcharge on public holidays.'
		},
		linkListField(),
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Price list', select: { title: 'heading' } }
};

/**
 * Address, hours, phone, email and a map, read from the site settings, so they
 * live in one place however many pages show them.
 */
export const contact: TypeReference = {
	type: 'contact',
	title: 'Contact and hours',
	description: 'Address, opening hours and how to reach you, from Business in Site settings.',
	icon: MapPin,
	fields: [
		...sectionHeaderFields,
		{ name: 'showHours', type: 'boolean', title: 'Show opening hours', initialValue: true },
		// `showMap` from when a map was planned: it's a link that opens one.
		{
			name: 'showMap',
			type: 'boolean',
			title: 'Link to directions',
			description: 'Opens a map of your address.',
			initialValue: true
		},
		{
			name: 'form',
			type: 'reference',
			title: 'Contact form',
			description: 'Optional, shown with the details.',
			to: [{ type: 'form' }]
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Contact and hours', select: { title: 'heading' } }
};

export const formBlock: TypeReference = {
	type: 'formBlock',
	title: 'Form',
	description: 'A form people fill in: enquiries, bookings, sign-ups.',
	icon: ClipboardList,
	fields: [
		{ name: 'eyebrow', type: 'string', title: 'Eyebrow' },
		headingField,
		introField,
		headAlignField,
		{
			// A `form` document from @aphexcms/plugin-forms, built in the admin. Its
			// submissions are stored and emailed by the plugin.
			name: 'form',
			type: 'reference',
			title: 'Form',
			to: [{ type: 'form' }],
			validation: (Rule) => Rule.required()
		},
		symbolField,
		emojiField,
		iconImageField,
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Form', select: { title: 'heading' } }
};
