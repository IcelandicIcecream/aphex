import { describe, expect, it } from 'vitest';
import { menuPageLayout, projectPageLayout } from './page-layouts';

describe('page layouts', () => {
	it('gives a project the site’s layout unless it picked another', () => {
		expect(projectPageLayout(undefined, 'wall')).toBe('wall');
		expect(projectPageLayout('classic', 'wall')).toBe('wall');
		expect(projectPageLayout('story', 'wall')).toBe('story');
		expect(projectPageLayout(undefined, undefined)).toBe('classic');
		expect(projectPageLayout('nonsense', 'photos')).toBe('photos');
	});

	it('lays a menu page out the site’s way, two columns by default', () => {
		expect(menuPageLayout('site', 'board')).toBe('board');
		expect(menuPageLayout('columns', 'board')).toBe('columns');
		expect(menuPageLayout(undefined, 'board')).toBe('board');
		expect(menuPageLayout(undefined, undefined)).toBe('columns');
		expect(menuPageLayout('nonsense', 'nonsense')).toBe('columns');
	});
});
