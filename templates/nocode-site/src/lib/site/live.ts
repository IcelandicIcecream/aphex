import { getLivePreviewDocument } from '@aphexcms/visual-editing';

/**
 * The editor's unsaved document, when a site is open in the admin's preview pane.
 * The editor posts it on every keystroke, to the visual-editing overlay the site
 * layout mounts; the frame and the page draw from it instead of the last load.
 * Which one it is depends on what's open: the site settings, a page
 * or a post.
 */
export interface LiveDocs {
	readonly settings: Record<string, unknown> | null;
	readonly page: { id: string | undefined; doc: Record<string, unknown> } | null;
	readonly post: { id: string | undefined; doc: Record<string, unknown> } | null;
}

/** Call during component init, inside `<AphexVisualOverlay>`. */
export function useLive(): LiveDocs {
	const preview = getLivePreviewDocument();
	return {
		get settings() {
			return preview.currentType === 'siteSettings' ? preview.current : null;
		},
		get page() {
			return preview.currentType === 'page' && preview.current
				? { id: preview.currentId ?? undefined, doc: preview.current }
				: null;
		},
		get post() {
			return preview.currentType === 'post' && preview.current
				? { id: preview.currentId ?? undefined, doc: preview.current }
				: null;
		}
	};
}
