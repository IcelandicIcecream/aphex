/**
 * Named crops: the sizes a site shows its photos at, named once in
 * `aphex.config.ts` (`images.crops`) and used by name: `<Image crop="card">`.
 *
 * Plain functions with no server imports, so `<Image>` can use them in the
 * browser. `<Image>` fills the crop's shape with the photo, keeping the
 * editor's focal point in view.
 */

/** A crop's size in pixels. Its shape is width ÷ height. */
export interface ImageCrop {
	width: number;
	height: number;
}

/** Crop names to sizes. */
export type ImageCrops = Record<string, ImageCrop>;

/** Always available. An app's `images.crops` adds to these, or redefines one by name. */
export const DEFAULT_IMAGE_CROPS: Readonly<ImageCrops> = Object.freeze({
	square: { width: 1000, height: 1000 },
	landscape: { width: 1200, height: 900 },
	wide: { width: 1600, height: 900 },
	portrait: { width: 800, height: 1000 },
	banner: { width: 2100, height: 900 },
	og: { width: 1200, height: 630 }
});

function isCrop(value: unknown): value is ImageCrop {
	if (!value || typeof value !== 'object') return false;
	const { width, height } = value as Record<string, unknown>;
	return (
		Number.isInteger(width) &&
		Number.isInteger(height) &&
		(width as number) > 0 &&
		(height as number) > 0 &&
		(width as number) <= 10000 &&
		(height as number) <= 10000
	);
}

type CropsConfig = { crops?: Record<string, ImageCrop> } | null | undefined;

/**
 * The defaults with an app's own crops on top. An entry that isn't a whole
 * width and height is left out; `invalidImageCrops` names them, for a warning
 * at boot.
 */
export function resolveImageCrops(images: CropsConfig): ImageCrops {
	const crops: ImageCrops = { ...DEFAULT_IMAGE_CROPS };
	for (const [name, crop] of Object.entries(images?.crops ?? {})) {
		if (isCrop(crop)) crops[name] = { width: crop.width, height: crop.height };
	}
	return crops;
}

/** Names in `images.crops` that aren't a whole width and height. */
export function invalidImageCrops(images: CropsConfig): string[] {
	return Object.entries(images?.crops ?? {})
		.filter(([, crop]) => !isCrop(crop))
		.map(([name]) => name);
}

/** The crop named `name`: the site's own, else a default. `undefined` shows the whole photo. */
export function findCrop(
	name: string | undefined,
	crops: Readonly<ImageCrops> | undefined
): ImageCrop | undefined {
	if (!name) return undefined;
	const crop = crops?.[name] ?? DEFAULT_IMAGE_CROPS[name];
	return isCrop(crop) ? crop : undefined;
}
