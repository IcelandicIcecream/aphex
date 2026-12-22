// Plain Node too: the schemas import these lists, and type generation loads them
// outside Vite, so nothing here may pull in a Svelte file.
import { stegaClean } from '@aphexcms/cms-core';
import type { ProjectLayout } from './chapters';

/**
 * How a site's project and menu pages are laid out: the default in Site settings
 * (Look), so every project or menu page matches, and any one may pick its own
 * (schemaTypes/project.ts, schemaTypes/menu.ts).
 */
export const PROJECT_LAYOUT_OPTIONS: { title: string; value: ProjectLayout }[] = [
	{ title: 'Classic', value: 'classic' },
	{ title: 'Photos first', value: 'photos' },
	{ title: 'Case study', value: 'story' },
	{ title: 'Section by section', value: 'chapters' },
	{ title: 'Photo wall', value: 'wall' }
];

/** The blog page's layouts (routes/site/[...path=sitePath]/BlogView.svelte). */
export const BLOG_LAYOUT_OPTIONS = [
	{ title: 'Newest beside its summary', value: 'featured' },
	{ title: 'Newest across the page', value: 'spotlight' },
	{ title: 'Two newest side by side', value: 'pair' },
	{ title: 'Newest with four beside it', value: 'magazine' },
	{ title: 'Two to a row', value: 'grid' },
	{ title: 'Panels', value: 'panels' },
	{ title: 'Ruled grid', value: 'ruled' },
	{ title: 'A list', value: 'list' }
];

/** Where a post's cover goes on its own page (PostView.svelte). */
export const POST_LAYOUT_OPTIONS = [
	{ title: 'Title, then the photo', value: 'title' },
	{ title: 'Photo, then the title', value: 'cover' },
	{ title: 'No photo on the post', value: 'none' }
];

/** The Menu block's layouts, which a menu's own page can take too. */
export type MenuLayout = 'columns' | 'list' | 'tags' | 'board' | 'reveal' | 'courses';

export const MENU_LAYOUT_OPTIONS: { title: string; value: MenuLayout }[] = [
	{ title: 'Two columns', value: 'columns' },
	{ title: 'Single list', value: 'list' },
	{ title: 'Price tags', value: 'tags' },
	{ title: 'Board', value: 'board' },
	{ title: 'Big list', value: 'reveal' },
	{ title: 'Courses', value: 'courses' }
];

/**
 * A project page's layout: its own, else the site's. A project's "Classic" is read
 * as "Same as the site" (the admin calls it that): every project saved before the
 * site-wide setting stored "classic" without anyone choosing it.
 */
export function projectPageLayout(own: unknown, site: unknown): ProjectLayout {
	const mine = oneOf(PROJECT_LAYOUT_OPTIONS, own, 'classic');
	return mine === 'classic' ? oneOf(PROJECT_LAYOUT_OPTIONS, site, 'classic') : mine;
}

/** A menu page’s layout: its own, else the site’s; two columns until one is picked. */
export function menuPageLayout(own: unknown, site: unknown): MenuLayout {
	return oneOf(MENU_LAYOUT_OPTIONS, own, oneOf(MENU_LAYOUT_OPTIONS, site, 'columns'));
}

/** The option `value` names, or `fallback` for anything else (empty, retired, marked). */
function oneOf<T extends string>(options: readonly { value: T }[], value: unknown, fallback: T): T {
	const clean = typeof value === 'string' ? stegaClean(value) : '';
	return options.find((option) => option.value === clean)?.value ?? fallback;
}
