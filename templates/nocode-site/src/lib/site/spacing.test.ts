import { describe, expect, it } from 'vitest';
import { spacingVars } from './spacing';

describe('spacingVars', () => {
	it('says nothing when everything is Automatic', () => {
		expect(spacingVars(null, null)).toBe('');
		expect(
			spacingVars(
				{ width: 'auto', spacing: 'auto' },
				{ top: 'auto', bottom: 'auto', width: 'auto' }
			)
		).toBe('');
	});
	it("restates the section space from a page's spacing", () => {
		const vars = spacingVars({ spacing: 'airy' }, null);
		expect(vars).toContain('--space: 1.3');
		expect(vars).toContain('--section-y: calc(clamp(3.5rem, 8vw, 6.5rem) * 1.3)');
	});
	it("puts a section's width over the page's", () => {
		expect(spacingVars({ width: 'narrow' }, null)).toContain('--container: 64rem');
		expect(spacingVars({ width: 'narrow' }, { width: 'wide' })).toContain('--container: 86rem');
	});
	it('scales the space above and below on their own', () => {
		expect(spacingVars(null, { top: 'none', bottom: 'large' })).toBe(
			'--space-top: 0; --space-bottom: 1.6'
		);
	});
});
