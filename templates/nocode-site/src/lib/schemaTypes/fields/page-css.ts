import type { Field } from '@aphexcms/cms-core';

/**
 * CSS for one page, post or project, on top of the site's own (Site settings →
 * Layouts → Custom CSS). Drawn on that page alone (site/PageCss.svelte), so a
 * rule needs no selector of its own to stay there.
 */
export function pageCssField(group: string, what: string): Field {
	return {
		name: 'css',
		type: 'text',
		stega: false,
		title: 'Custom CSS',
		rows: 6,
		input: 'site-css',
		group,
		description: `Applies to this ${what} only, on top of the site’s own. Open “Selectors you can use” for the names to aim at.`,
		validation: (Rule) =>
			Rule.custom((value) => {
				if (typeof value !== 'string' || value === '') return true;
				if (value.length > 20000) return 'Keep custom CSS under 20,000 characters.';
				// Written into a <style> element: `<` is the only way out of one.
				if (value.includes('<')) return 'Custom CSS can’t contain “<”.';
				return true;
			})
	} as Field;
}
