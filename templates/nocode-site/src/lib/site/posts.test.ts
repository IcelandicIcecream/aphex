import { describe, expect, it } from 'vitest';
import { updatedDate } from './posts';

describe('updatedDate', () => {
	it('is the day of a republish after the written date', () => {
		expect(updatedDate('2026-11-18', '2026-11-25T10:00:00.000Z')).toBe('2026-11-25');
	});
	it('is nothing for a same-day fix, an earlier publish, or no dates', () => {
		expect(updatedDate('2026-11-18', '2026-11-18T22:00:00.000Z')).toBeUndefined();
		expect(updatedDate('2026-11-18', '2026-11-10T09:00:00.000Z')).toBeUndefined();
		expect(updatedDate(undefined, '2026-11-25T10:00:00.000Z')).toBeUndefined();
		expect(updatedDate('2026-11-18', null)).toBeUndefined();
	});
});
