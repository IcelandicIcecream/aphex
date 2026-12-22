import type { Component } from 'svelte';
import LayoutPicture from './LayoutPicture.svelte';

type Picture = Component<{ class?: string }>;

/**
 * A drawing as the component core's `cards` layout takes for an option's icon:
 * the one LayoutPicture, with this drawing in it. (A Svelte component is a
 * function of where it goes and its props, so this hands it one more prop.)
 */
export function picture(body: string): Picture {
	const drawn = ((anchor: unknown, props: { class?: string }) =>
		(LayoutPicture as unknown as (anchor: unknown, props: object) => unknown)(anchor, {
			get class() {
				return props?.class;
			},
			body
		})) as unknown as Picture;
	return drawn;
}

/** Each layout's picture, by value, for `variantField`. */
export const pictures = (drawings: Record<string, string>): Record<string, Picture> =>
	Object.fromEntries(Object.entries(drawings).map(([value, body]) => [value, picture(body)]));

/** A list's options with their pictures, for `options.layout: 'cards'`. */
export const withPictures = <T extends { value: string }>(
	list: T[],
	drawings: Record<string, string>
) =>
	list.map((option) => ({
		...option,
		icon: drawings[option.value] ? picture(drawings[option.value]) : undefined
	}));
