import type { Field, PreviewConfig } from '@aphexcms/cms-core';
import { framingField } from './framing';
import { withPictures } from '../pictures';
import { LAYOUT_PICTURES } from '../pictures/layouts';

/**
 * A set of photos where they sit among other things (a post's Gallery, a menu's
 * Photos): the same photos list, the same words and the same four layouts, drawn
 * by PhotoSet.svelte. The page's Gallery block has more layouts of its own, and
 * the same words for its photos.
 */

export const PHOTO_SET_LAYOUTS = [
	{ title: 'Rows', value: 'rows' },
	{ title: 'Grid', value: 'grid' },
	{ title: 'Masonry', value: 'masonry' },
	{ title: 'Slideshow', value: 'slideshow' }
];

/** The photos, each with its description and photo options. `item` is its stored `_type`. */
export function photoSetImages(item: string, min = 1): Field {
	return {
		name: 'images',
		type: 'array',
		title: 'Photos',
		validation: (Rule) => Rule.required().min(min),
		of: [
			{
				type: 'object',
				name: item,
				title: 'Photo',
				fields: [
					{ name: 'image', type: 'image', title: 'Photo', validation: (Rule) => Rule.required() },
					{
						name: 'alt',
						type: 'string',
						title: 'Describe the photo',
						description: 'For people who can’t see it, and for Google.'
					},
					framingField({ frame: false })
				],
				preview: { select: { title: 'alt', media: 'image' } }
			}
		]
	};
}

export const photoSetLayout: Field = {
	name: 'layout',
	type: 'string',
	title: 'Layout',
	initialValue: 'rows',
	list: withPictures(PHOTO_SET_LAYOUTS, LAYOUT_PICTURES.gallery),
	options: { layout: 'cards' }
};

/** "3 photos", the layout under it, the first photo beside it: `title` when there's a caption. */
export function photoSetPreview(caption?: string): PreviewConfig {
	return {
		select: {
			images: 'images',
			layout: 'layout',
			media: 'images.0.image',
			...(caption ? { caption } : {})
		},
		prepare: ({ images, layout, media, caption: text }) => {
			const count = Array.isArray(images) ? images.length : 0;
			const counted = count === 1 ? '1 photo' : `${count} photos`;
			const layoutTitle =
				PHOTO_SET_LAYOUTS.find((option) => option.value === layout)?.title ?? 'Rows';
			return {
				title: typeof text === 'string' && text.trim() ? text : counted,
				subtitle:
					typeof text === 'string' && text.trim() ? `${counted} · ${layoutTitle}` : layoutTitle,
				media: media as never
			};
		}
	};
}
