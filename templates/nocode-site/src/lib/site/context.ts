import { getContext, setContext } from 'svelte';
import type { Look } from '$lib/themes/look';
import type { Language, Translate } from '$lib/themes/i18n';
import type { PageIndex } from './resolve';
import type { NavPost, SiteFrame } from './types';

/**
 * What every theme component can read without it being passed down: the site's
 * settings, look and language. Getters, so a live edit in preview reaches every
 * component that reads them.
 */
export interface SiteContext {
	readonly settings: SiteFrame;
	readonly look: Look;
	readonly themeId: string;
	readonly language: Language;
	readonly t: Translate;
	readonly pages: PageIndex;
	readonly preview: boolean;
	/** The site's own origin, for absolute links: share images, structured data. */
	readonly origin: string;
	/** The newest posts, for a dropdown set to show them beside its links. */
	readonly latestPosts?: readonly NavPost[];
}

const KEY = Symbol('aphex-site');

export function setSite(site: SiteContext): void {
	setContext(KEY, site);
}

export function useSite(): SiteContext {
	const site = getContext<SiteContext | undefined>(KEY);
	if (!site) throw new Error('useSite() outside a site layout');
	return site;
}
