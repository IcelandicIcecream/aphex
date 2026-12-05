/**
 * The layout a block actually draws, where that differs from the one chosen. The
 * renderer draws with it and the form hides settings by it, so a setting is shown
 * exactly when the page uses it.
 */

/** An image field holding a file, as the editor stores it (a reference, not yet a URL). */
export function hasPhoto(value: unknown): boolean {
	return (
		typeof value === 'object' && value !== null && Boolean((value as { asset?: unknown }).asset)
	);
}

/** Features drawn as a grid of items: grid, cards, tiles and words over photos. */
export const FEATURE_GRIDS = ['grid', 'cards', 'tiles', 'overlay', 'overlayTop', 'bento'];

/**
 * The layout a Features block's choice and its option draw (Grid in cards is
 * `cards`, a big List is `index`…): the names the layouts had when each was its
 * own, so a block saved then (site/legacy-layouts.ts) draws the same.
 */
function drawnAs(block: {
	variant?: unknown;
	itemStyle?: unknown;
	wordsAt?: unknown;
	hoverStyle?: unknown;
	listStyle?: unknown;
}): string {
	const chosen = typeof block.variant === 'string' ? block.variant : 'grid';
	if (chosen === 'grid' && block.itemStyle === 'cards') return 'cards';
	if (chosen === 'overlay' && block.wordsAt === 'top') return 'overlayTop';
	if (chosen === 'reveal' && block.hoverStyle === 'widen') return 'panels';
	if (chosen === 'list' && block.listStyle === 'big') return 'index';
	return chosen;
}

/**
 * A Features block's layout. The layouts built around photos (tiles, alternating
 * rows, words over photos) fall back to cards when no item has one. The renderer
 * passes its own photo check (resolved images); the form uses the stored one.
 */
export function featuresLayout(
	block: {
		variant?: unknown;
		items?: unknown;
		itemStyle?: unknown;
		wordsAt?: unknown;
		hoverStyle?: unknown;
		listStyle?: unknown;
	},
	isPhoto: (image: never) => boolean = hasPhoto
): string {
	const chosen = drawnAs(block);
	const items = Array.isArray(block.items) ? (block.items as { image?: unknown }[]) : [];
	const photos = items.some((item) => isPhoto(item?.image as never));
	if (
		(chosen === 'tiles' ||
			chosen === 'alternating' ||
			chosen === 'overlay' ||
			chosen === 'overlayTop' ||
			chosen === 'reveal' ||
			chosen === 'panels' ||
			chosen === 'strip') &&
		!photos
	)
		return 'cards';
	return chosen;
}
