import type { Field, FieldVisibilityContext } from '@aphexcms/cms-core';
import {
	ArrowDown,
	ArrowDownLeft,
	ArrowDownRight,
	ArrowLeft,
	ArrowRight,
	ArrowUp,
	ArrowUpLeft,
	ArrowUpRight,
	Crosshair
} from '@lucide/svelte';
import { ZOOM } from '../../site/framing';
import { choice } from '../layout/style';

/**
 * Photo options, folded under a photo: fit, focus, zoom, frame shape, corners and
 * colour. Stored beside the image as `framing` and drawn by Art.svelte through
 * site/framing.ts. Every choice starts at "as the design", so nothing changes
 * until the owner (or their AI) plays with it.
 *
 * `frame: false` leaves out shape and corners, for a part that already has its
 * own (a custom section's Image). `hidden` adds to "no photo yet": pass the
 * photo field's own condition.
 */
export function framingField({
	image = 'image',
	frame = true,
	hidden
}: {
	image?: string | string[];
	frame?: boolean;
	hidden?: (context: FieldVisibilityContext) => boolean;
} = {}): Field {
	const images = Array.isArray(image) ? image : [image];
	const hasPhoto = (data: Record<string, unknown>) =>
		images.some((name) => (data[name] as { asset?: unknown } | undefined)?.asset);
	return {
		name: 'framing',
		type: 'object',
		title: 'Photo options',
		description: 'Crop, zoom, shape and colour for this photo.',
		// Drawn folded to one line, with a Reset (app/PhotoOptions.svelte, the brand plugin).
		input: 'photo-options',
		// Only once there's a photo, and wherever the photo itself shows.
		hidden: (context) => !hasPhoto(context.siblingData) || (hidden?.(context) ?? false),
		fields: [
			{
				name: 'fit',
				type: 'string',
				title: 'Fit',
				initialValue: 'fill',
				list: choice([
					['fill', 'Fill the frame'],
					['whole', 'Whole photo']
				]),
				options: { layout: 'tabs' }
			},
			{
				name: 'backing',
				type: 'string',
				title: 'Behind the photo',
				description: 'What shows either side when the photo is narrower or shorter than its frame.',
				initialValue: 'frame',
				list: choice([
					['frame', 'Frame colour'],
					['none', 'Nothing']
				]),
				options: { layout: 'tabs' },
				hidden: ({ siblingData }) => siblingData.fit !== 'whole'
			},
			{
				name: 'focus',
				type: 'string',
				title: 'Keep in view',
				description: 'The part that stays when the photo is cropped or zoomed.',
				initialValue: 'center',
				list: [
					{ value: 'top left', title: 'Top left', icon: ArrowUpLeft },
					{ value: 'top', title: 'Top', icon: ArrowUp },
					{ value: 'top right', title: 'Top right', icon: ArrowUpRight },
					{ value: 'left', title: 'Left', icon: ArrowLeft },
					{ value: 'center', title: 'Centre', icon: Crosshair },
					{ value: 'right', title: 'Right', icon: ArrowRight },
					{ value: 'bottom left', title: 'Bottom left', icon: ArrowDownLeft },
					{ value: 'bottom', title: 'Bottom', icon: ArrowDown },
					{ value: 'bottom right', title: 'Bottom right', icon: ArrowDownRight }
				],
				options: { layout: 'tabs' }
			},
			{
				name: 'zoom',
				type: 'number',
				title: 'Zoom',
				initialValue: ZOOM.min,
				min: ZOOM.min,
				max: ZOOM.max,
				step: 5,
				options: { layout: 'slider', unit: '%' }
			},
			...(frame
				? ([
						{
							name: 'ratio',
							type: 'string',
							title: 'Frame',
							description: 'Where the photo fills the section, the section keeps its size.',
							initialValue: 'design',
							list: choice([
								['design', 'As the design'],
								['4 / 5', 'Portrait'],
								['1 / 1', 'Square'],
								['3 / 2', 'Landscape'],
								['16 / 9', 'Wide'],
								['21 / 9', 'Panorama']
							]),
							options: { layout: 'tabs' }
						},
						{
							name: 'corners',
							type: 'string',
							title: 'Corners',
							initialValue: 'brand',
							list: choice([
								['brand', 'As the brand'],
								['square', 'Square'],
								['round', 'Round'],
								['arch', 'Arch'],
								['circle', 'Circle']
							]),
							options: { layout: 'tabs' }
						}
					] as Field[])
				: []),
			{
				name: 'tone',
				type: 'string',
				title: 'Colour',
				initialValue: 'brand',
				list: choice([
					['brand', 'As the brand'],
					['natural', 'Natural'],
					['mono', 'Black and white'],
					['warm', 'Warm'],
					['tint', 'Brand colour']
				]),
				options: { layout: 'tabs' }
			}
		]
	} as Field;
}
