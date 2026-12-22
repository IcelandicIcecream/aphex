// Turns asset refs into what a page needs to draw them: url, alt, dimensions and
// srcset. Shared by `AssetService.injectAssetUrls` and by the Local API, which
// fills images in on any read with `depth` 1 or more. Kept apart from
// `AssetService` so the Local API doesn't load the upload path (and sharp) with it.

import type { DatabaseAdapter } from '../db/interfaces/index';
import type { Asset } from '../types/index';
import { cmsLogger } from '../utils/logger';
import type { ResolvedAsset } from '../preview/assets';
import {
	buildSrcset,
	canGenerateVariants,
	configHashFor,
	type ImageConfig
} from '../images/variants';
import { DEFAULT_IMAGE_CROPS, type ImageCrops } from '../image/crops';

/**
 * Maximum asset ids per `IN (...)`.
 *
 * Bounded because SQLite caps bound parameters per statement (999 on older
 * builds), so a page holding enough images would turn a working-but-slow render
 * into a hard query error. Typical pages fit in a single batch.
 */
const ASSET_LOOKUP_CHUNK_SIZE = 200;

function chunk<T>(items: T[], size: number): T[][] {
	const out: T[][] = [];
	for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
	return out;
}

/**
 * Responsive `srcset` for an image, or undefined when there's nothing to offer.
 * Non-images and SVGs get none: an SVG is already resolution-independent.
 */
export function srcsetFor(asset: Asset, images: ImageConfig | null): string | undefined {
	if (!images || !canGenerateVariants(asset)) return undefined;
	return buildSrcset(asset.id, images, configHashFor(images), asset.width);
}

/**
 * Look up `ids` in each organization in turn, the first one first, until all are
 * found. Refs that resolve nowhere are left out. Fails soft: a failed lookup
 * leaves its images without URLs rather than failing the page.
 */
export async function resolveAssetRefs(
	database: DatabaseAdapter,
	organizationIds: string[],
	ids: Iterable<string>,
	images: ImageConfig | null,
	crops: ImageCrops = DEFAULT_IMAGE_CROPS
): Promise<Map<string, ResolvedAsset>> {
	const resolved = new Map<string, ResolvedAsset>();
	let wanted = [...new Set(ids)];
	try {
		for (const organizationId of organizationIds) {
			if (wanted.length === 0) break;
			// One query per batch, not per ref: this runs on every public page render.
			// `limit` is explicit because the adapter's default is 20, which would
			// quietly drop images from the pages with the most of them.
			await Promise.all(
				chunk(wanted, ASSET_LOOKUP_CHUNK_SIZE).map(async (batch) => {
					const result = await database.findManyAssetsAdvanced(organizationId, {
						where: { id: { in: batch } },
						limit: batch.length
					});
					for (const asset of result.docs) {
						if (!asset.url) continue;
						resolved.set(asset.id, {
							url: asset.url,
							alt: asset.alt ?? undefined,
							width: asset.width ?? undefined,
							height: asset.height ?? undefined,
							srcset: srcsetFor(asset, images),
							focalPoint: asset.focalPoint ?? undefined,
							crops
						});
					}
				})
			);
			wanted = wanted.filter((id) => !resolved.has(id));
		}
	} catch (error) {
		cmsLogger.warn('[assets] Could not resolve asset URLs:', error);
	}
	return resolved;
}
