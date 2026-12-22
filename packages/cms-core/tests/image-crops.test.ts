import { describe, expect, it } from 'vitest';
import {
	DEFAULT_IMAGE_CROPS,
	findCrop,
	invalidImageCrops,
	resolveImageCrops
} from '../src/lib/image/crops';
import { injectAssetData, type ResolvedAsset } from '../src/lib/preview/assets';

const card = { width: 800, height: 500 };

describe('resolveImageCrops', () => {
	it('gives the defaults with no config, and with images turned off', () => {
		expect(resolveImageCrops(undefined)).toEqual(DEFAULT_IMAGE_CROPS);
		expect(resolveImageCrops(null)).toEqual(DEFAULT_IMAGE_CROPS);
	});

	it('adds an app’s crops and lets it redefine a default', () => {
		const crops = resolveImageCrops({ crops: { card, square: { width: 500, height: 500 } } });
		expect(crops.card).toEqual(card);
		expect(crops.square).toEqual({ width: 500, height: 500 });
		expect(crops.wide).toEqual(DEFAULT_IMAGE_CROPS.wide);
	});

	it('drops a crop that isn’t a whole width and height, and names it', () => {
		const bad = {
			zero: { width: 0, height: 500 },
			fraction: { width: 800.5, height: 500 },
			huge: { width: 20000, height: 500 },
			missing: { width: 800 }
		} as unknown as Record<string, { width: number; height: number }>;
		const crops = resolveImageCrops({ crops: { card, ...bad } });
		expect(Object.keys(crops)).toContain('card');
		for (const name of Object.keys(bad)) expect(crops).not.toHaveProperty(name);
		expect(invalidImageCrops({ crops: { card, ...bad } })).toEqual(Object.keys(bad));
	});
});

describe('findCrop', () => {
	it('finds the site’s crop, then a default', () => {
		const crops = resolveImageCrops({ crops: { card } });
		expect(findCrop('card', crops)).toEqual(card);
		expect(findCrop('portrait', undefined)).toEqual(DEFAULT_IMAGE_CROPS.portrait);
	});

	it('shows the whole photo for no crop or an unknown name', () => {
		expect(findCrop(undefined, DEFAULT_IMAGE_CROPS)).toBeUndefined();
		expect(findCrop('nonsense', DEFAULT_IMAGE_CROPS)).toBeUndefined();
	});
});

describe('injectAssetData', () => {
	it('carries the crops onto each image', () => {
		const doc = { cover: { asset: { _ref: 'a1' } } };
		const resolved = new Map<string, ResolvedAsset>([
			['a1', { url: '/media/a1.jpg', crops: { card } }]
		]);
		injectAssetData(doc, resolved);
		expect(doc.cover.asset).toMatchObject({ url: '/media/a1.jpg', crops: { card } });
	});
});
