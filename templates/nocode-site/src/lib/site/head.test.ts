import { describe, expect, it } from 'vitest';
import { headClass, ONE_COLUMN, resolveHead } from './head';

describe('resolveHead', () => {
	it('follows the brand when the owner chose Automatic', () => {
		expect(resolveHead({ layout: 'auto' }, 'center')).toEqual({ layout: 'center', size: 'normal' });
		expect(resolveHead(null, 'split')).toEqual({ layout: 'split', size: 'normal' });
	});
	it('lets the layout say what Automatic means', () => {
		expect(resolveHead(null, 'split', { fallback: 'center' }).layout).toBe('center');
	});
	it("puts the owner's choice over the layout's", () => {
		expect(resolveHead({ layout: 'left' }, 'center', { fallback: 'center' }).layout).toBe('left');
		expect(
			resolveHead({ layout: 'center' }, 'left', { fallback: 'left', allow: ONE_COLUMN }).layout
		).toBe('center');
	});
	it('falls back when the layout has no room for the choice', () => {
		expect(resolveHead({ layout: 'side' }, 'left', { allow: ONE_COLUMN }).layout).toBe('left');
		expect(
			resolveHead({ layout: 'split' }, 'center', { fallback: 'center', allow: ONE_COLUMN }).layout
		).toBe('center');
		expect(resolveHead(null, 'split', { allow: ONE_COLUMN }).layout).toBe('left');
	});
	it('keeps the size whatever the layout', () => {
		expect(
			resolveHead({ layout: 'side', size: 'display' }, 'left', { allow: ONE_COLUMN }).size
		).toBe('display');
		expect(resolveHead({ size: 'huge' }, 'left').size).toBe('normal');
	});
});

describe('headClass', () => {
	it('names the alignment and a size other than normal', () => {
		expect(headClass({ layout: 'center', size: 'large' })).toBe('s-headed s-center s-large');
		expect(headClass({ layout: 'left', size: 'normal' })).toBe('s-headed s-left');
	});
});
