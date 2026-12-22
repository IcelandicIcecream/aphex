import { describe, expect, it } from 'vitest';
import { GRAIN_DEFAULT, grainLayer, ground } from './ground';

const opacity = (layer: string) => Number(/0%200%20(0\.\d+)%200%200%200%20-/.exec(layer)?.[1]);

describe('grain', () => {
	it('draws nothing without grain on', () => {
		expect(ground({}).vars).not.toContain('--grain-layer');
		expect(ground({ grainStrength: 80 }).vars).not.toContain('--grain-layer');
	});

	it('is subtle by default, so sections saved before the slider stay quiet', () => {
		const { attrs, vars } = ground({ grain: true });
		expect(attrs['data-grain']).toBe('');
		expect(vars).toContain(`--grain-layer: ${grainLayer(GRAIN_DEFAULT)}`);
		expect(opacity(grainLayer(GRAIN_DEFAULT))).toBeLessThan(0.2);
	});

	it('gets stronger with the slider, kept between 5 and 100', () => {
		expect(opacity(grainLayer(100))).toBeGreaterThan(opacity(grainLayer(30)));
		expect(ground({ grain: true, grainStrength: 500 }).vars).toContain(grainLayer(100));
		expect(ground({ grain: true, grainStrength: -3 }).vars).toContain(grainLayer(5));
	});

	it('keeps the layer safe inside a style attribute', () => {
		expect(grainLayer(30)).not.toMatch(/['<>]/);
	});
});
