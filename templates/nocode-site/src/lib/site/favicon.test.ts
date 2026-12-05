import { describe, expect, it } from 'vitest';
import { initialOf, letterIcon } from './favicon';

describe('letterIcon', () => {
	it('draws the initial on the accent', () => {
		const svg = letterIcon('lily’s bakery', { accent: '#ff8a3d', onAccent: '#16140f' });
		expect(svg).toContain("fill='#ff8a3d'");
		expect(svg).toContain('>L</text>');
	});

	it('never lets a name or colour break out of the SVG', () => {
		expect(initialOf('<script>')).toBe('?');
		expect(letterIcon('A', { accent: "red'/><script>", onAccent: '#fff' })).not.toContain(
			'<script>'
		);
	});
});
