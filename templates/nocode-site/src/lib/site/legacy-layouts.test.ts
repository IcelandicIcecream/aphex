import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { blocks } from '$lib/schemaTypes/blocks';
import { schemaTypes } from '$lib/schemaTypes';
import { RENAMED_LAYOUTS, upToDate } from './legacy-layouts';
import { featuresLayout } from './layouts';
import { heroLayout } from './hero-media';

type Declared = {
	name?: string;
	type?: string;
	fields?: { name: string; list?: { value: string }[] }[];
};
const sections = [...(blocks as Declared[]), ...(schemaTypes as Declared[])];
const layoutsOf = (type: string) =>
	sections
		.find((s) => (s.name ?? s.type) === type)
		?.fields?.find((f) => f.name === 'variant')
		?.list?.map((o) => o.value) ?? [];

describe('merged layouts', () => {
	it('brings an old block up to date, and leaves a current one as it is', () => {
		expect(upToDate({ _type: 'mediaText', variant: 'bleedRight', heading: 'A' })).toEqual({
			_type: 'mediaText',
			variant: 'bleed',
			side: 'right',
			heading: 'A'
		});
		const current = { _type: 'mediaText', variant: 'bleed', side: 'left' };
		expect(upToDate(current)).toBe(current);
	});

	it('each old layout is gone from its block, and becomes one the block still offers', () => {
		for (const [type, renamed] of Object.entries(RENAMED_LAYOUTS)) {
			const offered = layoutsOf(type);
			for (const [old, now] of Object.entries(renamed)) {
				expect(offered, `${type} still offers ${old}`).not.toContain(old);
				expect(offered, `${type}.${old} ⇒ ${now.variant}`).toContain(now.variant);
			}
		}
	});

	it('an old layout draws as it did: the new layout and its option pick the same drawing', () => {
		const photo = { asset: { _ref: 'image-1' } };
		for (const old of Object.keys(RENAMED_LAYOUTS.features)) {
			expect(
				featuresLayout(upToDate({ _type: 'features', variant: old, items: [{ image: photo }] })),
				old
			).toBe(old);
		}
		for (const old of ['parade', 'scatter'])
			expect(heroLayout(upToDate({ _type: 'hero', variant: old }))).toBe(old);
	});
});
