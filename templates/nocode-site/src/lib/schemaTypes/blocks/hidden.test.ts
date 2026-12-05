import { describe, expect, it } from 'vitest';
import { isFieldVisible, type Field, type TypeReference } from '@aphexcms/cms-core';
import { features } from './marketing';
import { priceList, pricing } from './business';

/** Settings that only apply in some layouts are hidden in the others, judged on the page as stored. */

const field = (fields: Field[] | undefined, name: string): Field => {
	const found = fields?.find((f) => f.name === name);
	if (!found) throw new Error(`no field ${name}`);
	return found;
};
const itemFields = (type: TypeReference, array: string) => {
	const items = field(type.fields, array) as { of: TypeReference[] };
	return items.of[0].fields!;
};
const photo = { asset: { _ref: 'image-1' } };

describe('Features', () => {
	const block = (variant: string, withPhoto = false) => ({
		_key: 'f',
		_type: 'features',
		variant,
		items: [{ _key: 'f1', title: 'One', ...(withPhoto ? { image: photo } : {}) }]
	});
	const visible = (name: string, b: ReturnType<typeof block>, onItem = false) => {
		const page = { blocks: [b] };
		const fields = onItem ? itemFields(features, 'items') : features.fields!;
		return isFieldVisible(field(fields, name), onItem ? b.items[0] : b, page);
	};

	it('a simple list is words only: no photo, tag, icon or columns', () => {
		expect(visible('image', block('list'), true)).toBe(false);
		expect(visible('tag', block('list'), true)).toBe(false);
		expect(visible('icon', block('list'), true)).toBe(false);
		expect(visible('columns', block('list'))).toBe(false);
	});

	it('a grid shows them all, and the image style once an item has a photo', () => {
		expect(visible('tag', block('grid'), true)).toBe(true);
		expect(visible('columns', block('grid'))).toBe(true);
		expect(visible('imageStyle', block('grid'))).toBe(false);
		expect(visible('imageStyle', block('grid', true))).toBe(true);
	});

	it('alternating rows without photos are drawn as cards, so the card settings show', () => {
		expect(visible('columns', block('alternating'))).toBe(true);
		expect(visible('columns', block('alternating', true))).toBe(false);
	});
});

describe('Pricing', () => {
	it('a plan’s yearly price shows only with the monthly / yearly switch on', () => {
		const plan = { _key: 'p1', name: 'Pro' };
		const yearly = field(itemFields(pricing, 'plans'), 'yearlyPrice');
		expect(
			isFieldVisible(yearly, plan, { blocks: [{ _key: 'b', billingToggle: false, plans: [plan] }] })
		).toBe(false);
		expect(
			isFieldVisible(yearly, plan, { blocks: [{ _key: 'b', billingToggle: true, plans: [plan] }] })
		).toBe(true);
	});
});

describe('Price list', () => {
	it('an item’s photo shows only in “Cards with photos”, two levels up', () => {
		const item = { _key: 'i1', name: 'Toast' };
		const page = (variant?: string) => ({
			blocks: [
				{ _key: 'b', variant, categories: [{ _key: 'c1', name: 'Breakfast', items: [item] }] }
			]
		});
		const category = itemFields(priceList, 'categories');
		const items = field(category, 'items') as { of: TypeReference[] };
		const image = field(items.of[0].fields, 'image');
		expect(isFieldVisible(image, item, page('cards'))).toBe(true);
		expect(isFieldVisible(image, item, page('columns'))).toBe(false);
		expect(isFieldVisible(image, item, page(undefined))).toBe(false);
	});
});
