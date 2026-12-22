import type { FramingValue } from './framing';
// What a hero shows as its picture: an image, or a video with an optional still.
// One answer for the schema's hidden rules (schemaTypes/blocks/marketing.ts), the
// renderer (themes/base/blocks/Hero.svelte) and the site review, so a field the
// owner can't see is never what the page draws.

type HeroFields = {
	variant?: unknown;
	movingStyle?: unknown;
	wordStyle?: unknown;
	media?: unknown;
	image?: unknown;
	video?: unknown;
};

/**
 * The layout a hero is drawn in. Moving photos (`stream`) come as columns beside
 * the words or, with `movingStyle: 'cards'`, as cards under them (`parade`);
 * Words on photo (`overlay`) set big and scattered with `wordStyle: 'big'`
 * (`scatter`). `parade` and `scatter` were layouts of their own, and pages made
 * then still say so (scripts/tidy-sections.mjs moves them).
 */
export function heroLayout(block: HeroFields): string {
	const chosen = String(block.variant ?? 'centered');
	if (chosen === 'stream' && block.movingStyle === 'cards') return 'parade';
	if (chosen === 'overlay' && block.wordStyle === 'big') return 'scatter';
	return chosen;
}

function hasAsset(value: unknown): boolean {
	return typeof value === 'object' && value !== null && 'asset' in value && Boolean(value.asset);
}

/**
 * Minimal and poster are words only; stream and parade show their moving photos
 * instead (with too few, they fall back to centred words, never to a picture the
 * owner can't see).
 */
export function layoutHasPicture(block: HeroFields): boolean {
	return !['minimal', 'poster', 'stream', 'parade'].includes(heroLayout(block));
}

export function isVideoHero(block: HeroFields): boolean {
	return block.media === 'video';
}

/** Whether the chosen kind of picture has its file. */
export function heroHasPicture(block: HeroFields): boolean {
	return isVideoHero(block) ? hasAsset(block.video) : hasAsset(block.image);
}

/** One moving photo in a hero: its picture, its words, and the `photos` entry it came from. */
export interface MovingPhoto {
	image: unknown;
	label?: string;
	note?: string;
	/** Its photo options (site/framing.ts): the entry's own. */
	framing?: FramingValue | null;
	/** The index in `photos`, for the editor's click-to-edit. */
	i: number;
}

type PhotoEntry = {
	_type?: string;
	image?: unknown;
	label?: string;
	note?: string;
	framing?: FramingValue | null;
};

/**
 * A hero's moving photos in order. Entries without a picture are skipped.
 */
export function movingPhotos(photos: unknown, hasImage: (image: never) => boolean): MovingPhoto[] {
	if (!Array.isArray(photos)) return [];
	return (photos as PhotoEntry[]).flatMap((entry, i): MovingPhoto[] => {
		return entry && hasImage(entry.image as never)
			? [{ image: entry.image, label: entry.label, note: entry.note, framing: entry.framing, i }]
			: [];
	});
}
