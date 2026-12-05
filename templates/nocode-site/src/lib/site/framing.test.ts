import { describe, expect, it } from 'vitest';
import { changedOptions, frame, styleOf } from './framing';

describe('photo options', () => {
	it('change nothing when unset, so older photos look as they did', () => {
		expect(frame(undefined, { ratio: '4 / 3' })).toEqual({
			ratio: '4 / 3',
			shape: undefined,
			fit: undefined,
			backing: undefined,
			tone: undefined,
			vars: {}
		});
		expect(
			frame({ fit: 'fill', focus: 'center', zoom: 100 }, { ratio: '4 / 3', shape: 'square' }).vars
		).toEqual({});
	});

	it('show the whole photo, and keep the chosen part in view', () => {
		const framed = frame({ fit: 'whole', focus: 'top left' }, { ratio: '4 / 3' });
		expect(framed.fit).toBe('whole');
		expect(styleOf(framed.vars)).toBe('--focus: 0% 0%');
	});

	it('take the frame’s colour from behind a whole photo, and only a whole one', () => {
		expect(frame({ fit: 'whole' }, { ratio: '4 / 3' }).backing).toBeUndefined();
		expect(frame({ fit: 'whole', backing: 'none' }, { ratio: '4 / 3' }).backing).toBe('none');
		expect(frame({ fit: 'fill', backing: 'none' }, { ratio: '4 / 3' }).backing).toBeUndefined();
	});

	it('zoom in from the focus, kept between 100 and 250 percent', () => {
		expect(frame({ zoom: 140, focus: 'bottom' }, { ratio: '1 / 1' }).vars).toEqual({
			'--focus': '50% 100%',
			'--zoom': '1.4'
		});
		expect(frame({ zoom: 900 }, { ratio: '1 / 1' }).vars['--zoom']).toBe('2.5');
		expect(frame({ zoom: 20 }, { ratio: '1 / 1' }).vars['--zoom']).toBeUndefined();
	});

	it('reshape a frame the block sets, but never one it sizes itself', () => {
		expect(frame({ ratio: '16 / 9' }, { ratio: '4 / 3' }).ratio).toBe('16 / 9');
		expect(frame({ ratio: '16 / 9' }, { ratio: 'auto' }).ratio).toBe('auto');
		expect(frame({ ratio: 'auto' }, { ratio: '4 / 3' }).ratio).toBe('4 / 3');
	});

	it('take corners and tone over the block and brand, ignoring unknown values', () => {
		const framed = frame({ corners: 'circle', tone: 'mono' }, { ratio: '1 / 1', shape: 'square' });
		expect(framed.shape).toBe('circle');
		expect(framed.tone).toBe('mono');
		const ignored = frame(
			{ corners: 'brand', tone: 'brand', focus: 'middle', fit: 'stretch' },
			{ ratio: '1 / 1', shape: 'square' }
		);
		expect(ignored).toMatchObject({ shape: 'square', tone: undefined, fit: undefined, vars: {} });
	});
});

describe('changedOptions', () => {
	const fields = [
		{ name: 'fit', initialValue: 'fill' },
		{ name: 'zoom', initialValue: 100 },
		{ name: 'tone', initialValue: 'brand' }
	];
	it('names only what differs from the design', () => {
		expect(changedOptions(fields, undefined)).toEqual([]);
		expect(changedOptions(fields, { fit: 'fill', zoom: 100 })).toEqual([]);
		expect(
			changedOptions(fields, { fit: 'whole', zoom: 140, tone: 'brand' }).map((f) => f.name)
		).toEqual(['fit', 'zoom']);
	});
});
