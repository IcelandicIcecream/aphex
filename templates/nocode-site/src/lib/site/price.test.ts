import { describe, expect, it } from 'vitest';
import { splitPrice } from './price';

describe('splitPrice', () => {
	it('splits a plain amount into currency, whole and cents', () => {
		expect(splitPrice('RM 32.90')).toEqual({ before: 'RM', whole: '32', cents: '.90', after: '' });
		expect(splitPrice('$14')).toEqual({ before: '$', whole: '14', cents: '', after: '' });
		expect(splitPrice('12,50 €')).toEqual({ before: '', whole: '12', cents: ',50', after: '€' });
	});
	it('leaves anything else as typed', () => {
		for (const price of ['From $70', '$9 / $14', 'Market price', '', null, undefined])
			expect(splitPrice(price)).toBeNull();
	});
});
