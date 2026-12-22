import { describe, expect, it } from 'vitest';
import { buildSearchText } from './utils';

describe('buildSearchText', () => {
	it('reads plain fields and nested objects', () => {
		expect(
			buildSearchText(['title', 'seo.title', 'count'], {
				title: ' Home ',
				seo: { title: 'Welcome' },
				count: 3
			})
		).toBe('Home Welcome 3');
	});

	it('indexes every item of a list of text', () => {
		const data = { health: { issues: ['Voice failed', 'Slow replies'] } };
		expect(buildSearchText(['health.issues'], data)).toBe('Voice failed Slow replies');
	});

	it('reads a field inside every item of a list of objects', () => {
		const data = {
			faq: [
				{ _key: 'a', question: 'Opening hours?' },
				{ _key: 'b', question: 'Parking?' },
				{ _key: 'c' }
			]
		};
		expect(buildSearchText(['faq.question'], data)).toBe('Opening hours? Parking?');
	});

	it('flattens nested lists', () => {
		expect(
			buildSearchText(['groups.tags'], { groups: [{ tags: ['a', 'b'] }, { tags: [['c']] }] })
		).toBe('a b c');
	});

	it('adds nothing for objects, missing paths or empty text', () => {
		const data = { image: { asset: { _ref: 'x' } }, items: [{ a: 1 }], blank: '   ' };
		expect(buildSearchText(['image', 'items', 'missing.path', 'blank'], data)).toBe('');
		expect(buildSearchText(['title'], null)).toBe('');
	});
});
