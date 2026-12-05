import { describe, expect, it } from 'vitest';
import { initialValueProblems } from '@aphexcms/cms-core/utils/item-initial-value';
import { blocks } from '$lib/schemaTypes/blocks';
import { PLACEHOLDERS, STARTING_VALUES } from './starting-values';

/** The sections an owner adds most: each starts looking finished. */
const MAIN = ['hero', 'features', 'mediaText', 'stats', 'testimonials', 'faq', 'pricing', 'cta'];

describe('starting values', () => {
	it('every main section has one, on the block the page offers', () => {
		const offered = (blocks as { type: string; initialValue?: unknown }[])
			.filter((block) => block.initialValue)
			.map((block) => block.type);
		expect(offered.sort()).toEqual([...MAIN].sort());
	});

	it('names only real fields and choices (the check core runs when the site starts)', () => {
		const problems = (blocks as Parameters<typeof initialValueProblems>[0][]).flatMap((block) =>
			initialValueProblems(block).map((problem) => `${(block as { type: string }).type} ${problem}`)
		);
		expect(problems).toEqual([]);
	});

	it('leaves out photos and buttons, which need the owner', () => {
		const leftIn = Object.entries(STARTING_VALUES).flatMap(([type, value]) =>
			['image', 'links', 'photos'].filter((key) => key in value).map((key) => `${type}.${key}`)
		);
		expect(leftIn).toEqual([]);
	});

	it('lists its words as placeholders, and no settings or icon names', () => {
		expect(PLACEHOLDERS.has('Your headline, *in a few words*')).toBe(true);
		expect(PLACEHOLDERS.has('Customer’s name')).toBe(true);
		expect(PLACEHOLDERS.has('centered')).toBe(false);
		expect(PLACEHOLDERS.has('star')).toBe(false);
	});
});
