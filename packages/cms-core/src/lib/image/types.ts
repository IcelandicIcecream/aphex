/**
 * The shape `<Image>` consumes: an image field value after asset injection.
 *
 * Declared here rather than imported from the admin types so this entrypoint
 * stays free of anything server- or admin-shaped — it is imported by public
 * marketing pages, and a stray import is how a barrel drags the admin bundle
 * onto them. The dependency runs the other way instead: `types/asset.ts` builds
 * its `ImageAsset` on top of {@link InjectedAsset}, so the set of fields
 * injection produces is declared exactly once and a document's own type can't
 * disagree with what `<Image>` reads off it.
 */
/**
 * The part of an image that matters (a face, the plate), as fractions of the image
 * from its top left: `{ x: 0.5, y: 0.3 }`. Set on the image itself, so the same
 * photo keeps its focus everywhere it's used.
 */
export interface FocalPoint {
	x: number;
	y: number;
}

export interface InjectedAsset {
	_ref?: string;
	/** Populated by `injectAssetUrls`; absent means the ref didn't resolve. */
	url?: string;
	/** The asset's own default alt, shared across placements. */
	alt?: string;
	width?: number;
	height?: number;
	/** Pre-built responsive candidates. Absent when the pipeline is off. */
	srcset?: string;
	/** The image's own focal point. Absent when none was set. */
	focalPoint?: FocalPoint;
	/** The site's named crops (`images.crops` plus the defaults), for `<Image crop>`. */
	crops?: Record<string, { width: number; height: number }>;
}

export interface ImageValue {
	asset?: InjectedAsset;
	/** Per-placement alt override, which takes precedence over the asset's. */
	alt?: string;
	/**
	 * Per-placement focal point, which takes precedence over the asset's. Sanity
	 * stores one here (with `width` and `height`, which aren't read), so an imported
	 * image keeps its focus.
	 */
	hotspot?: { x: number; y: number };
}
