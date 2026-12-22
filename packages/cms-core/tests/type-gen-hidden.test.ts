/**
 * A required field that can be hidden is optional in the generated type:
 * validation skips a hidden field, so a document saved while it was hidden
 * (a screenshot under "assistant demo") doesn't have it.
 */
import { describe, expect, it } from 'vitest';
import { generateTypes } from '../src/lib/type-gen';
import type { SchemaType } from '../src/lib/types/schemas';

const schemas: SchemaType[] = [
	{
		type: 'document',
		name: 'feature',
		title: 'Feature',
		fields: [
			{ name: 'title', type: 'string', title: 'Title', validation: (Rule) => Rule.required() },
			{ name: 'visual', type: 'string', title: 'Visual', list: ['screenshot', 'demo'] },
			{
				name: 'media',
				type: 'image',
				title: 'Screenshot',
				hidden: ({ siblingData }) => siblingData.visual === 'demo',
				validation: (Rule) => Rule.required()
			},
			{
				name: 'stamp',
				type: 'string',
				title: 'Stamp',
				hidden: true,
				validation: (Rule) => Rule.required()
			},
			{
				name: 'label',
				type: 'string',
				title: 'Label',
				hidden: false,
				validation: (Rule) => Rule.required()
			}
		]
	}
];

describe('type generation: hidden required fields', () => {
	const out = generateTypes(schemas);

	it('keeps an always-shown required field required', () => {
		expect(out).toMatch(/\n\s*title: string;/);
	});

	it('makes a required field that can be hidden optional', () => {
		expect(out).toMatch(/\n\s*media\?: ImageValue;/);
		expect(out).toMatch(/\n\s*stamp\?: string;/);
	});

	it('keeps `hidden: false` required', () => {
		expect(out).toMatch(/\n\s*label: string;/);
	});
});
