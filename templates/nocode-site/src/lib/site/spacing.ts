import { GUTTER, SPACE, WIDTH } from '$lib/themes/look';

/**
 * Width and spacing, set at three levels, each overriding the one above:
 * the brand (Site style: Page width, Spacing), a page (its Width and spacing),
 * and a section (its Space above, Space below, Width). Automatic at any level
 * keeps what's above it.
 *
 * Each section's wrapper (Blocks.svelte) carries the result as CSS custom
 * properties: `--container` and `--gutter` for the width every `.s-container`
 * takes, `--space` with `--section-y` and `--gap` redeclared from it (they're
 * computed where they're declared, so a page's Spacing has to restate them),
 * and `--space-top` / `--space-bottom`, which site.css turns into each
 * section's padding.
 */
export type PageLayout = { width?: string | null; spacing?: string | null } | null | undefined;
export type SectionSpacing =
	| { top?: string | null; bottom?: string | null; width?: string | null }
	| null
	| undefined;

/** How much of the page's section space a section takes above or below it. */
export const SIDE: Record<string, string> = { none: '0', small: '0.5', large: '1.6' };

const has = <T extends Record<string, string>>(
	table: T,
	key: string | null | undefined
): key is keyof T & string => typeof key === 'string' && key in table;

export function spacingVars(page: PageLayout, section: SectionSpacing): string {
	const vars: string[] = [];
	if (has(SPACE, page?.spacing)) {
		const space = SPACE[page.spacing];
		vars.push(
			`--space: ${space}`,
			`--section-y: calc(clamp(3.5rem, 8vw, 6.5rem) * ${space})`,
			`--gap: calc(1.5rem * ${space})`
		);
	}
	const width = has(WIDTH, section?.width)
		? section.width
		: has(WIDTH, page?.width)
			? page.width
			: undefined;
	if (width) vars.push(`--container: ${WIDTH[width]}`, `--gutter: ${GUTTER[width]}`);
	if (has(SIDE, section?.top)) vars.push(`--space-top: ${SIDE[section.top]}`);
	if (has(SIDE, section?.bottom)) vars.push(`--space-bottom: ${SIDE[section.bottom]}`);
	return vars.join('; ');
}
