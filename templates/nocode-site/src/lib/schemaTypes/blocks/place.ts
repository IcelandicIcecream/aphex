import type { TypeReference } from '@aphexcms/cms-core';
import { MapPinned, SeparatorHorizontal } from '@lucide/svelte';
import {
	anchorField,
	sectionHeaderFields,
	showLayoutName,
	stringListField,
	toneField,
	variantField
} from './shared';
import { blockStyleField } from '../layout/style';
import { linkListField } from '../fields/link';
import { framingField } from '../fields/framing';
import { pictures } from '../pictures';
import { LAYOUT_PICTURES } from '../pictures/layouts';

/**
 * Blocks for places people come to: restaurants first (docs/CONCEPTS.md, phase A),
 * then salons, clinics and trades with more than one shop.
 */

/**
 * A strip between sections: a ribbon of words in the accent colour, a row of a
 * single ornament, or a printed pattern (checks, scallops, stripes). Decoration
 * with one job, to change the pace between two sections, so it holds a few words
 * at most and never a heading.
 */
export const divider: TypeReference = showLayoutName({
	type: 'divider',
	title: 'Divider',
	description: 'A strip between sections: a ribbon of words, an ornament or a pattern.',
	icon: SeparatorHorizontal,
	fields: [
		variantField(
			[
				{ title: 'Ribbon', value: 'ribbon' },
				{ title: 'Ribbon that moves', value: 'ticker' },
				{ title: 'Ornament', value: 'ornament' },
				{ title: 'Checks', value: 'checks' },
				{ title: 'Scallops', value: 'scallop' },
				{ title: 'Stripes', value: 'stripes' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.divider)
		),
		{
			...stringListField(
				'words',
				'Words',
				'Two to six short ones: what you serve, where you are. “Wood-fired”, “Open late”.'
			),
			hidden: ({ siblingData }) =>
				!['ribbon', 'ticker'].includes(String(siblingData.variant ?? 'ribbon'))
		},
		{
			name: 'ornament',
			type: 'string',
			title: 'Ornament',
			initialValue: 'star',
			list: [
				{ title: '✦ Star', value: 'star' },
				{ title: '◆ Diamond', value: 'diamond' },
				{ title: '❦ Leaf', value: 'leaf' },
				{ title: '— Rule', value: 'rule' }
			],
			options: { layout: 'dropdown' },
			hidden: ({ siblingData }) => siblingData.variant !== 'ornament'
		},
		{
			name: 'colour',
			type: 'string',
			title: 'Colour',
			initialValue: 'accent',
			list: [
				{ title: 'Accent', value: 'accent' },
				{ title: 'Second accent', value: 'accent2' },
				{ title: 'Text colour', value: 'ink' }
			],
			options: { layout: 'radio' }
		},
		anchorField
	],
	preview: { title: 'Divider', select: { title: 'words.0', subtitle: 'variant' } }
});

/**
 * Where to find you, when there's more than one place, or one that deserves a
 * card: each with its street and district, its hours, and the links that matter
 * there (directions, an ordering app, a booking page). A place still to open says
 * so instead of showing hours.
 */
export const locations: TypeReference = showLayoutName({
	type: 'locations',
	title: 'Locations',
	description: 'Your shops or branches as cards: address, hours and links for each.',
	icon: MapPinned,
	fields: [
		variantField(
			[
				{ title: 'Cards', value: 'cards' },
				{ title: 'Rows', value: 'rows' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.locations)
		),
		...sectionHeaderFields,
		{
			name: 'items',
			type: 'array',
			title: 'Locations',
			of: [
				{
					type: 'object',
					name: 'location',
					title: 'Location',
					fields: [
						{
							name: 'name',
							type: 'string',
							title: 'Name',
							placeholder: 'Bangsar',
							validation: (Rule) => Rule.required()
						},
						{
							name: 'address',
							type: 'text',
							title: 'Address',
							rows: 2,
							description: 'As it should read. “Get directions” opens a map search for it.'
						},
						{
							...stringListField('hours', 'Hours', 'One line each: “Mon–Thu 11am–10pm”.'),
							hidden: ({ siblingData }) => siblingData.status === 'soon'
						},
						{
							name: 'status',
							type: 'string',
							title: 'Status',
							initialValue: 'open',
							list: [
								{ title: 'Open', value: 'open' },
								{ title: 'Coming soon', value: 'soon' }
							],
							options: { layout: 'radio' }
						},
						{ name: 'note', type: 'string', title: 'Note', placeholder: 'Dine-in and pickup' },
						{ name: 'image', type: 'image', title: 'Photo' },
						framingField(),
						linkListField({
							description: 'Order online, book a table. Directions is added for you.'
						})
					],
					preview: { select: { title: 'name', subtitle: 'address', media: 'image' } }
				}
			]
		},
		{
			name: 'showDirections',
			type: 'boolean',
			title: 'Add “Get directions” to each',
			initialValue: true
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Locations', select: { title: 'heading', subtitle: 'variant' } }
});
