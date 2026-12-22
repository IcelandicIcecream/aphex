import { describe, expect, it } from 'vitest';
import { chapters, projectLayout } from './chapters';

const h2 = (text: string) => ({ _type: 'block', style: 'h2', children: [{ text }] });
const p = (text: string) => ({ _type: 'block', style: 'normal', children: [{ text }] });

describe('chapters', () => {
	it('cuts the case study before each heading', () => {
		const parts = chapters([
			p('Intro'),
			h2('Living room'),
			p('Sofa'),
			h2('Kitchen'),
			p('Cabinets')
		]);
		expect(parts.map((part) => [part.id, part.heading, part.blocks.length])).toEqual([
			['part-1', '', 1],
			['living-room', 'Living room', 2],
			['kitchen', 'Kitchen', 2]
		]);
	});

	it('gives repeated headings their own ids', () => {
		expect(chapters([h2('Wall'), p('a'), h2('Wall'), p('b')]).map((part) => part.id)).toEqual([
			'wall',
			'wall-2'
		]);
	});

	it('is empty for no body', () => {
		expect(chapters(undefined)).toEqual([]);
	});

	it('reads an unknown layout as classic', () => {
		expect(projectLayout('chapters')).toBe('chapters');
		expect(projectLayout('nope')).toBe('classic');
		expect(projectLayout(undefined)).toBe('classic');
	});
});
