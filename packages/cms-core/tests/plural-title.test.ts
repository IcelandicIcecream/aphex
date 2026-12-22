import { describe, expect, it } from 'vitest';
import { pluralize, pluralTitle } from '../src/lib/utils/pluralize';

describe('pluralTitle', () => {
	it('makes a singular title plural', () => {
		expect(pluralTitle('Page')).toBe('Pages');
		expect(pluralTitle('Category')).toBe('Categories');
		expect(pluralTitle('Electronic Press Kit')).toBe('Electronic Press Kits');
	});

	it('keeps a title that is plural already, as Sanity schemas often are', () => {
		expect(pluralTitle('Pages')).toBe('Pages');
		expect(pluralTitle('Artists')).toBe('Artists');
		expect(pluralTitle('Invoice settings')).toBe('Invoice settings');
	});

	it('leaves pluralize as it was for words', () => {
		expect(pluralize('address')).toBe('addresses');
	});
});
