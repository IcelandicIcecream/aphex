// `goto` for both SvelteKit 2 and 3, which spell its options differently.
//
// Kit 3 replaced `keepFocus` and `noScroll` with `reset: false`, `replaceState`
// with `replace` and `invalidateAll` with `refreshAll`. It throws on the first two
// in dev and ignores them in production, so a navigation that should keep the
// editor's scroll and focus would reset both. Kit 2 knows none of the new names.
// `VERSION` is the app's installed Kit, so each app gets the spelling it reads.

import { goto } from '$app/navigation';
import { VERSION } from '@sveltejs/kit';

export interface NavigateOptions {
	/** Replace the current history entry instead of adding one. */
	replace?: boolean;
	/** Keep the scroll position and the focused element (an in-place change of view). */
	keepPosition?: boolean;
	/** Rerun every `load` function on the page (after signing out, say). */
	refresh?: boolean;
}

/** The options either Kit reads; each ignores the other's names. */
interface GotoOptionsAnyKit {
	replaceState?: boolean;
	keepFocus?: boolean;
	noScroll?: boolean;
	invalidateAll?: boolean;
	replace?: boolean;
	reset?: boolean;
	refreshAll?: boolean;
}

const kit2 = VERSION.startsWith('2.');

export function gotoOptions({
	replace = false,
	keepPosition = false,
	refresh = false
}: NavigateOptions = {}): GotoOptionsAnyKit {
	if (kit2) {
		return {
			replaceState: replace,
			...(keepPosition && { keepFocus: true, noScroll: true }),
			...(refresh && { invalidateAll: true })
		};
	}
	return {
		replace,
		...(keepPosition && { reset: false }),
		...(refresh && { refreshAll: true })
	};
}

export function navigate(url: string | URL, options?: NavigateOptions): Promise<void> {
	return goto(url, gotoOptions(options));
}
