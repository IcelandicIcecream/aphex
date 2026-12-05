import { describe, expect, it } from 'vitest';
import { validateDocumentData } from '../src/lib/field-validation/utils';
import type { SchemaType } from '../src/lib/types/schemas';

// A page-builder block referenced by name (`{ type: 'cta' }`) carries no `fields`
// of its own — they live on the registered schema. Before validation was handed
// the registry, every field inside such a block went unchecked on save and publish.
const cta: SchemaType = {
	type: 'object',
	name: 'cta',
	title: 'CTA',
	fields: [
		{ name: 'label', type: 'string', title: 'Label', validation: (Rule) => Rule.required() },
		{ name: 'href', type: 'url', title: 'Link' }
	]
};

const page: SchemaType = {
	type: 'document',
	name: 'page',
	title: 'Page',
	fields: [
		{ name: 'title', type: 'string', title: 'Title' },
		{ name: 'layout', type: 'array', title: 'Layout', of: [{ type: 'cta' }] }
	]
};

// Item errors are reported on the array field, one message per item path.
function messagesFor(result: Awaited<ReturnType<typeof validateDocumentData>>, field: string) {
	return result.errors.filter((e) => e.field === field).flatMap((e) => e.errors);
}

describe('array items of registered types', () => {
	it('validates block fields against the registered schema when given the registry', async () => {
		const result = await validateDocumentData(
			page,
			{ title: 'Home', layout: [{ _type: 'cta', _key: 'a', href: 'not a url' }] },
			{ schemas: [cta, page] }
		);

		expect(result.isValid).toBe(false);
		const messages = messagesFor(result, 'layout');
		expect(messages.some((m) => m.startsWith('Field "layout[0].label"'))).toBe(true);
		expect(messages.some((m) => m.startsWith('Field "layout[0].href"'))).toBe(true);
	});

	it('leaves block contents unchecked without a registry (nothing to check against)', async () => {
		const result = await validateDocumentData(page, {
			title: 'Home',
			layout: [{ _type: 'cta', _key: 'a', href: 'not a url' }]
		});

		expect(result.isValid).toBe(true);
	});

	it('tolerates keys from fields a registered block has since dropped', async () => {
		const result = await validateDocumentData(
			page,
			{ title: 'Home', layout: [{ _type: 'cta', _key: 'a', label: 'Go', legacyColor: 'red' }] },
			{ schemas: [cta, page] }
		);

		expect(result.isValid).toBe(true);
	});

	it('still rejects unknown keys on inline object items', async () => {
		const inline: SchemaType = {
			...page,
			fields: [
				{
					name: 'layout',
					type: 'array',
					title: 'Layout',
					of: [{ type: 'ctaInline', fields: cta.fields }]
				}
			]
		};
		const result = await validateDocumentData(
			inline,
			{ layout: [{ _type: 'ctaInline', _key: 'a', label: 'Go', legacyColor: 'red' }] },
			{ schemas: [cta] }
		);

		expect(result.isValid).toBe(false);
		expect(messagesFor(result, 'layout')[0]).toMatch(
			/^Field "layout\[0\]\.legacyColor" Unknown field/
		);
	});

	it('rejects an object item with no _type instead of guessing the single declared type', async () => {
		const result = await validateDocumentData(
			page,
			{ title: 'Home', layout: [{ _key: 'a', label: 'Go' }] },
			{ schemas: [cta, page] }
		);

		expect(result.isValid).toBe(false);
		expect(messagesFor(result, 'layout')[0]).toMatch(/^Field "layout\[0\]" is missing a "_type"/);
		expect(result.structuralErrors.map((e) => e.field)).toContain('layout');
	});

	it('still resolves primitive items of a single-type array by position', async () => {
		const tags: SchemaType = {
			...page,
			fields: [{ name: 'tags', type: 'array', title: 'Tags', of: [{ type: 'string' }] }]
		};
		const result = await validateDocumentData(tags, { tags: ['a', 'b'] });
		expect(result.isValid).toBe(true);
	});
});

describe('array item keys', () => {
	it('refuses two items with one _key, naming both, as a structural error', async () => {
		const result = await validateDocumentData(
			page,
			{
				title: 'Home',
				layout: [
					{ _type: 'cta', _key: 'a', label: 'One' },
					{ _type: 'cta', _key: 'b', label: 'Two' },
					{ _type: 'cta', _key: 'a', label: 'Three' }
				]
			},
			{ schemas: [cta, page] }
		);
		expect(result.isValid).toBe(false);
		expect(result.structuralErrors.flatMap((e) => e.errors)).toEqual([
			'Field "layout[2]" has _key "a", already used by layout[0]: give each item its own _key'
		]);
	});

	it('lets items with their own keys, or none yet, through', async () => {
		const result = await validateDocumentData(
			page,
			{
				title: 'Home',
				layout: [
					{ _type: 'cta', _key: 'a', label: 'One' },
					{ _type: 'cta', label: 'Two' }
				]
			},
			{ schemas: [cta, page] }
		);
		expect(result.structuralErrors).toEqual([]);
	});
});

describe('skimmed copies', () => {
	it('refuses a skimmed item written back, wherever it sits', async () => {
		const result = await validateDocumentData(
			page,
			{
				title: 'Home',
				layout: [
					{ _type: 'cta', _key: 'a', label: 'One' },
					{ _type: 'cta', _key: 'b', _skim: 'Two' }
				]
			},
			{ schemas: [cta, page] }
		);
		expect(result.isValid).toBe(false);
		expect(result.structuralErrors.map((e) => e.field)).toEqual(['layout[1]']);
		expect(result.structuralErrors[0].errors[0]).toMatch(/skimmed summary/);
	});
});

describe('an image with fields of its own in a list', () => {
	const post: SchemaType = {
		type: 'document',
		name: 'post',
		title: 'Post',
		fields: [
			{
				name: 'body',
				type: 'array',
				title: 'Body',
				of: [
					{ type: 'block' },
					{ type: 'image', fields: [{ name: 'alt', type: 'string', title: 'Alt' }] }
				]
			}
		]
	};
	const image = {
		_type: 'image',
		_key: 'a',
		asset: { _type: 'reference', _ref: 'x' },
		crop: { top: 0, bottom: 0, left: 0, right: 0 },
		hotspot: { x: 0.5, y: 0.5, width: 1, height: 1 },
		alt: 'A stage'
	};

	it('keeps its asset, crop and hotspot', async () => {
		const result = await validateDocumentData(post, { body: [image] }, { schemas: [post] });
		expect(messagesFor(result, 'body')).toEqual([]);
	});

	it('still refuses a field it doesn’t have', async () => {
		const result = await validateDocumentData(
			post,
			{ body: [{ ...image, caption: 'x' }] },
			{ schemas: [post] }
		);
		expect(messagesFor(result, 'body').join(' ')).toMatch(/caption/);
	});
});
