import { describe, it, expect } from 'vitest';
import { injectAssetData, type ResolvedAsset } from '../src/lib/preview/assets';
import { validateValueShape } from '../src/lib/field-validation/utils';
import { focalPointSchema, updateAssetRequest } from '../src/lib/api/schemas/assets';
import type { ImageField } from '../src/lib/types/schemas';

const field: ImageField = { name: 'photo', type: 'image', hotspot: true };
const image = (extra: Record<string, unknown> = {}) => ({
	_type: 'image',
	asset: { _type: 'reference', _ref: 'a1' },
	...extra
});

describe('focal point: the image value', () => {
	it('takes a placement hotspot of fractions, including Sanity’s ellipse', () => {
		expect(validateValueShape(field, image({ hotspot: { x: 0.2, y: 0.8 } }))).toBeNull();
		expect(
			validateValueShape(field, image({ hotspot: { x: 0.5, y: 0.5, width: 0.3, height: 0.4 } }))
		).toBeNull();
		expect(validateValueShape(field, image())).toBeNull();
	});

	it('refuses one outside the image or not a point', () => {
		expect(validateValueShape(field, image({ hotspot: { x: 50, y: 50 } }))).toMatch(/fraction/);
		expect(validateValueShape(field, image({ hotspot: { x: 0.5 } }))).toMatch(/fraction/);
		expect(validateValueShape(field, image({ hotspot: 'centre' }))).toMatch(/fraction/);
	});
});

describe('focal point: the image itself', () => {
	it('is a pair of fractions, and null clears it', () => {
		expect(focalPointSchema.safeParse({ x: 0, y: 1 }).success).toBe(true);
		expect(focalPointSchema.safeParse({ x: 1.2, y: 0.5 }).success).toBe(false);
		expect(updateAssetRequest.safeParse({ focalPoint: null }).success).toBe(true);
	});

	it('travels with the image into the page', () => {
		const doc = { hero: image() };
		const resolved = new Map<string, ResolvedAsset>([
			['a1', { url: '/media/a1/x.jpg', focalPoint: { x: 0.3, y: 0.4 } }]
		]);
		injectAssetData(doc, resolved);
		expect(doc.hero.asset).toMatchObject({
			url: '/media/a1/x.jpg',
			focalPoint: { x: 0.3, y: 0.4 }
		});
	});

	it('is dropped from the page once it is cleared', () => {
		const doc = { hero: image() };
		injectAssetData(doc, new Map([['a1', { url: '/u', focalPoint: { x: 0.3, y: 0.4 } }]]));
		injectAssetData(doc, new Map([['a1', { url: '/u' }]]));
		expect(doc.hero.asset).not.toHaveProperty('focalPoint');
	});
});
