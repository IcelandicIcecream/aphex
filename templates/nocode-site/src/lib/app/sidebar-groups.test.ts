import { describe, expect, it } from 'vitest';
import { schemaTypes } from '../schemaTypes';
import { SIDEBAR_GROUPS } from './sidebar-groups';

describe('sidebar groups', () => {
	it('puts every document type under a heading', () => {
		// The forms plugin brings these two; the rest are the site's own.
		const documents = [
			...schemaTypes.filter((schema) => schema.type === 'document').map((schema) => schema.name),
			'form',
			'formSubmission'
		];
		// A type left out lands in an unheaded group, which reads as a stray gap.
		expect(documents.filter((name) => !SIDEBAR_GROUPS[name])).toEqual([]);
	});
});
