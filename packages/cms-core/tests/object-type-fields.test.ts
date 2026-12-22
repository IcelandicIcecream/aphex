/**
 * A field typed with a registered object type (`{ name: 'cta', type: 'button' }`), as
 * an array item could always name one; and reserved names checked only where they can
 * clash, a document's own fields.
 *
 * Run: pnpm -F @aphexcms/cms-core test
 */
import { describe, expect, it } from 'vitest';
import { expandObjectTypeFields } from '../src/lib/schema-utils/object-type-fields';
import { validateSchemaReferences } from '../src/lib/schema-utils/validator';
import { generateTypes } from '../src/lib/type-gen';
import type { SchemaType } from '../src/lib/types/schemas';

const button = {
	name: 'button',
	type: 'object',
	title: 'Button',
	fields: [
		{ name: 'text', type: 'string' },
		{ name: 'link', type: 'url' },
		// A field called `type` inside an object is just data.
		{ name: 'type', type: 'string', list: ['primary', 'secondary'] }
	]
} as unknown as SchemaType;

const hero = {
	name: 'hero',
	type: 'object',
	fields: [
		{ name: 'heading', type: 'string' },
		{ name: 'cta', type: 'button' }
	]
} as unknown as SchemaType;

const page = {
	name: 'page',
	type: 'document',
	groups: [{ name: 'content', title: 'Content' }],
	fields: [
		{ name: 'title', type: 'string' },
		{ name: 'cta', type: 'button', title: 'Main button', group: 'content' },
		{ name: 'top', type: 'hero' },
		{ name: 'blocks', type: 'array', of: [{ type: 'hero' }, { type: 'button' }] }
	]
} as unknown as SchemaType;

const schemas = [button, hero, page];

describe('a field typed with an object type', () => {
	it('expands to an object with the type’s fields; what the field says wins', () => {
		const expanded = expandObjectTypeFields(schemas);
		const cta = expanded.find((s) => s.name === 'page')!.fields.find((f) => f.name === 'cta')!;
		expect(cta).toMatchObject({
			type: 'object',
			objectType: 'button',
			title: 'Main button',
			group: 'content'
		});
		expect((cta as { fields: { name: string }[] }).fields.map((f) => f.name)).toEqual([
			'text',
			'link',
			'type'
		]);
	});

	it('expands through an object type that has one, and leaves array items naming one alone', () => {
		const expanded = expandObjectTypeFields(schemas);
		const fields = expanded.find((s) => s.name === 'page')!.fields;
		const top = fields.find((f) => f.name === 'top') as unknown as {
			fields: { name: string; type: string; objectType?: string }[];
		};
		expect(top.fields.find((f) => f.name === 'cta')).toMatchObject({
			type: 'object',
			objectType: 'button'
		});
		expect(fields.find((f) => f.name === 'blocks')).toMatchObject({
			of: [{ type: 'hero' }, { type: 'button' }]
		});
	});

	it('is accepted by the schema check, raw or expanded', () => {
		expect(() => validateSchemaReferences(schemas)).not.toThrow();
		expect(() => validateSchemaReferences(expandObjectTypeFields(schemas))).not.toThrow();
		// Expanding twice changes nothing.
		const once = expandObjectTypeFields(schemas);
		expect(expandObjectTypeFields(once)).toEqual(once);
	});

	it('an object type that contains itself is refused, pointing at an array', () => {
		const node = {
			name: 'node',
			type: 'object',
			fields: [
				{ name: 'label', type: 'string' },
				{ name: 'child', type: 'node' }
			]
		} as unknown as SchemaType;
		expect(() => validateSchemaReferences([node])).toThrow(
			/can't contain itself directly: use an array of "node"/
		);
	});

	it('generates the named interface, and registers each object type as a field type', () => {
		const output = generateTypes(schemas);
		expect(output).toMatch(/cta\?: Button;/);
		expect(output).toMatch(/top\?: Hero;/);
		expect(output).toMatch(/import type \{ ObjectTypeField \} from '@aphexcms\/cms-core';/);
		expect(output).toMatch(
			/interface FieldTypeMap \{\n\s+button: ObjectTypeField<'button'>;\n\s+hero: ObjectTypeField<'hero'>;/
		);
	});

	it('generates no field-type registration without object types', () => {
		const output = generateTypes([
			{
				name: 'note',
				type: 'document',
				fields: [{ name: 'title', type: 'string' }]
			} as unknown as SchemaType
		]);
		expect(output).not.toMatch(/FieldTypeMap|ObjectTypeField/);
	});
});

describe('reserved field names', () => {
	it('are refused on a document’s own fields', () => {
		const doc = {
			name: 'post',
			type: 'document',
			fields: [{ name: 'status', type: 'string' }]
		} as unknown as SchemaType;
		expect(() => validateSchemaReferences([doc])).toThrow(/reserved field name "status"/);
	});

	it('are fine inside an object, an object type or an array item', () => {
		const doc = {
			name: 'post',
			type: 'document',
			fields: [
				{ name: 'meta', type: 'object', fields: [{ name: 'publishedAt', type: 'datetime' }] },
				{
					name: 'steps',
					type: 'array',
					of: [{ type: 'object', name: 'step', fields: [{ name: 'status', type: 'string' }] }]
				}
			]
		} as unknown as SchemaType;
		expect(() => validateSchemaReferences([button, doc])).not.toThrow();
	});
});
