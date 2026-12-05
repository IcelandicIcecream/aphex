import type { Field, TypeReference } from '@aphexcms/cms-core';
import {
	AlignVerticalJustifyCenter,
	AlignVerticalJustifyEnd,
	AlignVerticalJustifyStart,
	LayoutDashboard,
	StretchVertical,
	TextAlignCenter,
	TextAlignEnd,
	TextAlignStart
} from '@lucide/svelte';
import { anchorField, hangField, toneField } from './shared';
import { nodeRefs } from '../layout/nodes';
import { nodeInsertMenu } from '../insert-menus';
import { blockStyleField, enterField } from '../layout/style';

/**
 * A composed section: the rung of the ladder above blocks (docs/PLAN.md, "The
 * bet"). Where a block offers a few fixed layouts, a composition is laid out on a
 * twelve-column grid: columns placed anywhere on it, on rows of their own or
 * overlapping, nudged up or down, layered, and filled with small parts (a label,
 * a heading of any size and angle, text, a photograph in any frame, buttons, a
 * list, a figure, a quote, a shape). Editorial grids, collage, a poster, a giant
 * wordmark: layouts no block has, still made of data, so still editable by the
 * owner and writable by an agent.
 *
 * On a phone every column takes the full width, in order (or in `mobileOrder`),
 * and offsets are dropped: a composition can't break a small screen.
 */

const choice = (pairs: [string, string][]) => pairs.map(([value, title]) => ({ value, title }));
const dropdown = { layout: 'dropdown' } as const;

const alignField = (
	name: string,
	title: string,
	values: [string, string][],
	initialValue: string
): Field => ({
	name,
	type: 'string',
	title,
	initialValue,
	list: choice(values),
	options: dropdown
});

/** A few short choices as one row of buttons, with an icon where one says it. */
const buttonsField = (
	name: string,
	title: string,
	values: [string, string, typeof LayoutDashboard?][],
	initialValue: string,
	extra: Partial<Field> = {}
): Field =>
	({
		name,
		type: 'string',
		title,
		initialValue,
		list: values.map(([value, title, icon]) => ({ value, title, ...(icon ? { icon } : {}) })),
		options: { layout: 'tabs', showTitles: true },
		...extra
	}) as Field;

const column: TypeReference = {
	type: 'object',
	name: 'compColumn',
	title: 'Column',
	// Contents first: what a column holds is why it's opened; where it sits on the
	// grid is set once and rarely revisited, so it's folded.
	fieldsets: [
		{ name: 'place', title: 'Where it sits', options: { collapsed: true, columns: 2 } },
		{ name: 'look', title: 'Look', options: { collapsed: true, columns: 2 } },
		{ name: 'phones', title: 'On phones and tablets', options: { collapsed: true, columns: 2 } }
	],
	fields: [
		// Any node, containers included: a column can hold a grid of boxes, tabs, a carousel.
		{
			name: 'parts',
			type: 'array',
			title: 'Contents',
			of: nodeRefs(),
			options: { insertMenu: nodeInsertMenu }
		},
		{
			name: 'span',
			type: 'number',
			title: 'Width',
			description: 'In twelfths of the page: 6 is half, 4 a third, 12 the whole width.',
			fieldset: 'place',
			initialValue: 6,
			min: 1,
			max: 12,
			step: 1,
			options: { layout: 'slider' }
		},
		{
			name: 'start',
			type: 'number',
			title: 'Starts at',
			description:
				'Which twelfth it starts on (1 is the left edge). Empty: after the column before.',
			fieldset: 'place',
			min: 1,
			max: 12,
			step: 1
		},
		{
			name: 'row',
			type: 'number',
			title: 'Row',
			description: 'Put columns on the same row number to overlap them. Empty: next free row.',
			fieldset: 'place',
			min: 1,
			max: 6,
			step: 1
		},
		{
			name: 'nudge',
			type: 'number',
			title: 'Move up or down',
			description: 'Negative moves it up. Wide screens only.',
			fieldset: 'place',
			initialValue: 0,
			min: -8,
			max: 8,
			step: 1
		},
		{
			name: 'front',
			type: 'boolean',
			title: 'In front of overlapping columns',
			fieldset: 'place',
			initialValue: false
		},
		{
			name: 'sticky',
			type: 'boolean',
			title: 'Stays in view while the rest scrolls',
			description: 'For a heading or photo beside a long column. Wide screens only.',
			fieldset: 'place',
			initialValue: false
		},
		{ ...enterField, fieldset: 'look' },
		// The section's own hang (site.css, [data-hang]): this column reaches past its bottom edge.
		{
			...hangField,
			title: 'Reaches into the next section',
			description:
				'For a photo in the bottom row: it overlaps the top of the section below. Wide screens only.',
			fieldset: 'place'
		},
		buttonsField(
			'align',
			'Vertical position',
			[
				['start', 'Top', AlignVerticalJustifyStart],
				['center', 'Middle', AlignVerticalJustifyCenter],
				['end', 'Bottom', AlignVerticalJustifyEnd]
			],
			'start',
			{ fieldset: 'look' }
		),
		buttonsField(
			'measure',
			'Contents width',
			[
				['full', 'Whole column'],
				['wide', 'Wide'],
				['narrow', 'Narrow']
			],
			'full',
			{
				fieldset: 'look',
				description: 'Wide: about 48 characters a line, for large text.'
			}
		),
		buttonsField(
			'textAlign',
			'Text alignment',
			[
				['start', 'Left', TextAlignStart],
				['center', 'Centre', TextAlignCenter],
				['end', 'Right', TextAlignEnd]
			],
			'start',
			{ fieldset: 'look' }
		),
		{
			...alignField(
				'panel',
				'Panel',
				[
					['none', 'None'],
					['surface', 'Second background'],
					['accent', 'Accent'],
					['highlight', 'Second accent'],
					['inverse', 'Inverse']
				],
				'none'
			),
			fieldset: 'look'
		},
		// Drawn on the panel only (Composition.svelte), so nothing to texture without one.
		buttonsField(
			'texture',
			'Panel texture',
			[
				['none', 'None'],
				['grid', 'Grid paper'],
				['dots', 'Dots']
			],
			'none',
			{
				fieldset: 'look',
				hidden: ({ siblingData }) => !siblingData.panel || siblingData.panel === 'none'
			}
		),
		{
			name: 'spanTablet',
			type: 'number',
			title: 'Width on tablets',
			description:
				'In twelfths, like Width: 6 is half. Empty: as on a wide screen. Set, it flows in rows there, without its start, row or nudge.',
			fieldset: 'phones',
			min: 1,
			max: 12,
			step: 1
		},
		buttonsField(
			'spanPhone',
			'Width on phones',
			[
				['full', 'Whole width'],
				['half', 'Half']
			],
			'full',
			{
				fieldset: 'phones',
				description: 'Half: two side by side, for small photos, stats or logos.'
			}
		),
		{
			name: 'hideOnPhones',
			type: 'boolean',
			title: 'Hide on phones',
			description: 'For art that only works beside or over other columns.',
			fieldset: 'phones',
			initialValue: false
		},
		{
			name: 'mobileOrder',
			type: 'number',
			title: 'Order on phones',
			description: 'Lower comes first. Empty: as listed.',
			fieldset: 'phones',
			min: 1,
			max: 12,
			step: 1
		}
	],
	preview: {
		select: { span: 'span', start: 'start' },
		prepare: ({ span, start }) => ({
			title: `Column, ${span ?? 6}/12${start ? ` from ${start}` : ''}`
		})
	}
};

export const composition: TypeReference = {
	type: 'composition',
	title: 'Custom section',
	description: 'Your own layout, from columns of headings, photos, buttons and more.',
	icon: LayoutDashboard,
	// What it holds first; then its size, its background, and the rarely needed.
	fieldsets: [
		{ name: 'size', title: 'Size and spacing', options: { columns: 2 } },
		{ name: 'background', title: 'Background' },
		{ name: 'advanced', title: 'Advanced', options: { collapsed: true } }
	],
	fields: [
		{
			name: 'name',
			type: 'string',
			title: 'Name',
			description: 'For you, in the block list. Not shown on the site.'
		},
		{ name: 'columns', type: 'array', title: 'Columns', of: [column] },
		buttonsField(
			'width',
			'Width',
			[
				['page', 'Page'],
				['wide', 'Wider'],
				['full', 'Edge to edge']
			],
			'page',
			{ fieldset: 'size' }
		),
		buttonsField(
			'height',
			'Height',
			[
				['auto', 'Its contents'],
				['tall', 'Tall'],
				['screen', 'Screen']
			],
			'auto',
			{
				fieldset: 'size',
				description: 'Its contents: as tall as what’s in it. Screen: the whole screen.'
			}
		),
		buttonsField(
			'gap',
			'Space between columns',
			[
				['none', 'None'],
				['s', 'S'],
				['m', 'M'],
				['l', 'L']
			],
			'm',
			{ fieldset: 'size' }
		),
		buttonsField(
			'align',
			'Vertical position',
			[
				['start', 'Top', AlignVerticalJustifyStart],
				['center', 'Middle', AlignVerticalJustifyCenter],
				['end', 'Bottom', AlignVerticalJustifyEnd],
				['stretch', 'Same height', StretchVertical]
			],
			'center',
			{ fieldset: 'size', description: 'Same height: columns stretch to the tallest, for panels.' }
		),
		{ ...toneField, fieldset: 'background' },
		{
			name: 'backgroundImage',
			type: 'image',
			title: 'Background photo',
			fieldset: 'background',
			description: 'Behind everything, edge to edge. Text on it gets a scrim so it stays readable.'
		},
		{
			name: 'scrim',
			type: 'string',
			title: 'Scrim',
			initialValue: 'dark',
			list: choice([
				['dark', 'Dark'],
				['light', 'Light'],
				['brand', 'The inverse colour'],
				['none', 'None: a texture or pattern, not a photo']
			]),
			options: dropdown,
			fieldset: 'background',
			hidden: ({ siblingData }) => !siblingData.backgroundImage
		},
		// Inside the folded Advanced section already, so not folded a second time.
		{ ...blockStyleField({ folded: false }), fieldset: 'advanced' },
		{ ...anchorField, fieldset: 'advanced' }
	],
	preview: {
		select: { title: 'name' },
		prepare: ({ title }) => ({ title: String(title || 'Custom section') })
	}
};
