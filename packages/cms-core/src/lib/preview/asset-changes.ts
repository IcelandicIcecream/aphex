import type { FocalPoint } from '../image/types';

/**
 * An image's own details changed while a document using it is open: its default
 * alt text or its focal point. They're stored on the image, not in the document,
 * so the live preview wouldn't see them until a reload. The field that made the
 * change announces it, and the editor updates the preview.
 */
export interface AssetChange {
	id: string;
	alt?: string | null;
	focalPoint?: FocalPoint | null;
}

const EVENT = 'aphex:asset-changed';

export function announceAssetChange(change: AssetChange): void {
	if (typeof window === 'undefined') return;
	// Copied to plain values: a point straight from a component's state is a proxy,
	// and the preview receives it by postMessage, which can't copy a proxy.
	const detail: AssetChange = { id: change.id };
	if (change.alt !== undefined) detail.alt = change.alt;
	if (change.focalPoint !== undefined) {
		detail.focalPoint = change.focalPoint
			? { x: change.focalPoint.x, y: change.focalPoint.y }
			: null;
	}
	window.dispatchEvent(new CustomEvent<AssetChange>(EVENT, { detail }));
}

/** Calls `listener` on every change. Returns the function that stops listening. */
export function onAssetChange(listener: (change: AssetChange) => void): () => void {
	const handler = (event: Event) => {
		if (event instanceof CustomEvent) listener(event.detail);
	};
	window.addEventListener(EVENT, handler);
	return () => window.removeEventListener(EVENT, handler);
}
