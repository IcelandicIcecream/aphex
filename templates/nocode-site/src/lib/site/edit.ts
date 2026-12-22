import { getContext, setContext } from 'svelte';
import { usePreview } from '@aphexcms/visual-editing';

/**
 * Click-to-edit in the admin's preview, for what can't carry its own target.
 *
 * Text needs nothing: the editor marks every string it sends with where it lives
 * (stega), so clicking a heading opens its block at the heading. An image, a
 * button labelled by its page's title, a star rating or a box's padding has no
 * string of its own to carry that, so its element names its place. Outside
 * preview every call returns `{}`.
 *
 * A page's places are paths into its `blocks`: `[2].image` is the third block's
 * image, `[2].columns[0].parts[1]` the second part of its first column. A path
 * that ends on an item opens that item; one that ends on a field opens the item
 * at the field. The header and footer belong to the site settings, which open in
 * their own editor when it's a page being edited.
 */
export type EditAttrs = Record<string, string>;

export interface Edit {
	/** A place in the page's blocks: `[2].image`. */
	block(path: string): EditAttrs;
	/** A field of the site settings, and a place inside it: `('navigation', '[1]')`. */
	settings(field: string, objectPath?: string): EditAttrs;
	/**
	 * An item of a document's rich-text field by its `_key` (a photo, a video, a
	 * button in a post's body), when that document is the one being edited. By
	 * key, not position: a project's case study is drawn in parts, so a part's
	 * own position isn't the item's place in the field.
	 */
	inBody(
		documentType: string,
		field: string,
		items: unknown
	): (key: string | undefined) => EditAttrs;
}

const SETTINGS_ID = Symbol('aphex-settings-id');

/** The site settings document's id, so the frame can open it from a page's preview. */
export function setSettingsId(id: () => string | undefined): void {
	setContext(SETTINGS_ID, id);
}

export function useEdit(): Edit {
	const ve = usePreview();
	const settingsId = getContext<(() => string | undefined) | undefined>(SETTINGS_ID);
	return {
		block(path) {
			// Blocks are the page's: previewing the settings, they aren't in the editor.
			if (ve.documentType !== 'page') return {};
			const row = /^\[(\d+)\]/.exec(path)?.[1];
			return ve.edit({
				field: 'blocks',
				objectPath: path,
				...(row ? { arrayIndex: Number(row) } : {})
			});
		},
		inBody(documentType, field, items) {
			if (ve.documentType !== documentType || !Array.isArray(items)) return () => ({});
			const list = items as { _key?: string }[];
			return (key) => {
				const at = key ? list.findIndex((item) => item?._key === key) : -1;
				return at < 0 ? {} : ve.edit({ field, objectPath: `[${at}]`, arrayIndex: at });
			};
		},
		settings(field, objectPath) {
			if (!ve.inPreview) return {};
			if (ve.documentType === 'siteSettings') return ve.edit({ field, objectPath });
			const id = settingsId?.();
			return id ? ve.edit({ id, type: 'siteSettings', field, objectPath }) : {};
		}
	};
}
