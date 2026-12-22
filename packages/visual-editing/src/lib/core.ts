import { stegaDecode } from './stega.js';

export interface AphexPreviewOptions {
	/**
	 * Whether to scan DOM text nodes for stega markers and auto-stamp data-aphex-field.
	 * Set to false if you add data-aphex-field attributes manually. Default: true.
	 */
	stega?: boolean;
	/** Called whenever the CMS pushes a new document snapshot via postMessage. */
	onData?: (
		doc: Record<string, unknown>,
		meta?: { documentType?: string; documentId?: string }
	) => void;
	/**
	 * Called when the CMS asks the preview to re-fetch (`aphex:refresh`) — e.g. after a
	 * *different* document was edited, whose data this page loaded server-side and can't
	 * receive via `onData`. Wire it to SvelteKit's `invalidateAll()` for a smooth reload;
	 * if omitted, the overlay falls back to a full `location.reload()`.
	 */
	onRefresh?: () => void;
	/**
	 * Called with a live snapshot of a *different* document the page shows, such as a
	 * form a page's block renders, while that document is open in a stacked editor.
	 * It arrives as it is typed, before that document saves.
	 */
	onRelatedData?: (
		doc: Record<string, unknown>,
		meta: { documentType: string; documentId: string }
	) => void;
}

/**
 * Vanilla JS entry point for Aphex live preview.
 * Call this once in your frontend (framework-agnostic).
 * Returns a cleanup function — call it on unmount.
 *
 * @example
 * // SvelteKit
 * $effect(() => enableAphexPreview({ onData: (doc) => { preview.current = doc; } }));
 *
 * // Vanilla / React useEffect
 * const cleanup = enableAphexPreview({ onData: setPost });
 * return cleanup;
 */
/**
 * Read the admin theme's `--primary` (shadcn token) from the parent frame. The preview
 * iframe is the same-origin app, so this reflects the current admin theme + light/dark.
 * Returns null if the parent is cross-origin (a separate public-site URL) or unset.
 */
function readParentPrimary(): string | null {
	try {
		const doc = window.parent?.document;
		if (!doc) return null;
		const v = getComputedStyle(doc.documentElement).getPropertyValue('--primary').trim();
		return v || null;
	} catch {
		return null;
	}
}

/**
 * Would this element's default click action leave or reload the preview?
 *
 * Used to keep the preview iframe put without cancelling every default: only
 * navigation and form submission are suppressed, so in-page defaults the author
 * relies on (opening a <details> toggle, ticking a checkbox) still happen.
 *
 * `button.type` is checked as a property rather than an attribute selector
 * because a bare <button> has no type attribute but still defaults to "submit".
 */
function navigatesAway(target: Element): boolean {
	if (target.closest('a[href]')) return true;

	const button = target.closest('button');
	if (button && button.type !== 'button') return true;

	const input = target.closest('input');
	if (input && (input.type === 'submit' || input.type === 'reset' || input.type === 'image')) {
		return true;
	}

	return false;
}

/**
 * What the hover label calls an element. Inside an item, the field the path ends
 * on (`heading`, `image`), or the item it ends on (`columns[0]`): naming the
 * top-level field would label every part of a page builder `blocks`. Otherwise
 * the field, with the row number for a list entry — several rows of one list
 * would all hover as the same bare name, with nothing to say which is which.
 */
function labelFor(d: DOMStringMap): string {
	const path = d.aphexObjectPath;
	if (path) {
		const last = path.match(/(?:^|\.)([^.]+)$/)?.[1];
		if (last && !last.startsWith('[')) return last;
	}
	const idx = d.aphexArrayIndex;
	return (d.aphexField ?? '') + (idx != null ? `[${idx}]` : '');
}

export function enableAphexPreview(options: AphexPreviewOptions = {}): () => void {
	const { stega = true, onData, onRefresh, onRelatedData } = options;

	if (typeof window === 'undefined' || window.parent === window) return () => {};

	// Accent matches the studio's theme. The preview iframe is the same-origin app, so
	// read the admin's `--primary` (shadcn token, light/dark-aware) straight from the
	// parent frame — the overlay then tracks the theme instead of a hardcoded hue. Falls
	// back to a default if the parent is cross-origin (a separate public-site URL) or the
	// token is missing.
	const ACCENT = readParentPrimary() ?? 'oklch(0.62 0.14 39.04)';
	const ACCENT_FADE = `color-mix(in oklab, ${ACCENT} 10%, transparent)`;

	// Cursor style for all field elements
	const style = document.createElement('style');
	style.textContent = '[data-aphex-field] { cursor: pointer !important; }';
	document.head.appendChild(style);

	// Floating overlay
	const overlay = document.createElement('div');
	const label = document.createElement('span');

	overlay.style.cssText = [
		'position:fixed',
		'pointer-events:none',
		`border:2px solid ${ACCENT}`,
		'border-radius:4px',
		'z-index:2147483647',
		'display:none',
		'box-sizing:border-box',
		'transition:top 60ms,left 60ms,width 60ms,height 60ms'
	].join(';');

	label.style.cssText = [
		'position:absolute',
		'top:0',
		'left:0',
		'transform:translateY(-100%)',
		`background:${ACCENT}`,
		'color:#fff',
		'font-size:10px',
		'font-weight:600',
		'line-height:1',
		'padding:3px 7px',
		'border-radius:3px 3px 0 0',
		'white-space:nowrap',
		'font-family:ui-monospace,monospace',
		'text-transform:uppercase',
		'letter-spacing:0.05em'
	].join(';');

	overlay.appendChild(label);
	document.body.appendChild(overlay);

	// What each scan wrote, so the next one starts clean. The page keeps its elements
	// when the document changes (a keyed list reuses a block's DOM when a block is
	// inserted above it), so a stamp left in place would keep the old position and
	// open the wrong row. Only these are cleared: an element's own edit attributes,
	// set by the page, are never touched.
	const stamped = new Map<HTMLElement, string[]>();

	function clearStamps() {
		for (const [el, keys] of stamped) for (const key of keys) delete el.dataset[key];
		stamped.clear();
	}

	// Stamp decoded navigation data onto an element (only if not already set, so the
	// page's own attributes and the first/outermost source in a scan win).
	function stamp(el: HTMLElement, decoded: NonNullable<ReturnType<typeof stegaDecode>>) {
		const set = (key: string, value: string | number | null | undefined) => {
			if (value == null || value === '' || el.dataset[key]) return;
			el.dataset[key] = String(value);
			const keys = stamped.get(el);
			if (keys) keys.push(key);
			else stamped.set(el, [key]);
		};
		set('aphexField', decoded.field);
		set('aphexBlockIndex', decoded.blockIndex);
		set('aphexBlockKey', decoded.blockKey);
		set('aphexArrayIndex', decoded.arrayIndex);
		set('aphexObjectPath', decoded.objectPath);
		set('aphexDocumentId', decoded.documentId);
		set('aphexDocumentType', decoded.documentType);
	}

	// Stega rides in two places: text node content, and a few attributes carrying human
	// text. Images have no text node, so they become click-to-edit via their `alt`; dates
	// via `datetime`; otherwise-textless elements via `aria-label`.
	const ATTR_TARGETS: ReadonlyArray<readonly [string, string]> = [
		['img[alt]', 'alt'],
		['time[datetime]', 'datetime'],
		['[aria-label]', 'aria-label']
	];

	// Walk text nodes + scan attributes for stega markers and stamp navigation data.
	function scanStega() {
		if (!stega) return;
		clearStamps();
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		let node: Node | null;
		while ((node = walker.nextNode())) {
			const decoded = stegaDecode(node.textContent ?? '');
			if (decoded?.field && node.parentElement) stamp(node.parentElement, decoded);
		}

		for (const [selector, attr] of ATTR_TARGETS) {
			document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
				const decoded = stegaDecode(el.getAttribute(attr) ?? '');
				if (decoded?.field) stamp(el, decoded);
			});
		}
	}

	scanStega();

	let editMode = true;
	let activeEl: HTMLElement | null = null;

	function positionOn(el: HTMLElement) {
		const r = el.getBoundingClientRect();
		overlay.style.left = `${r.left - 2}px`;
		overlay.style.top = `${r.top - 2}px`;
		overlay.style.width = `${r.width + 4}px`;
		overlay.style.height = `${r.height + 4}px`;
	}

	function showOn(el: HTMLElement) {
		activeEl = el;
		label.textContent = labelFor(el.dataset);
		positionOn(el);
		overlay.style.display = 'block';
	}

	function hide() {
		activeEl = null;
		overlay.style.display = 'none';
	}

	/** Outline `el` and flash it, for what the editor just went to. */
	function point(el: HTMLElement) {
		showOn(el);
		el.animate(
			[
				{ outline: `3px solid ${ACCENT}`, outlineOffset: '4px' },
				{ outline: `3px solid ${ACCENT_FADE}`, outlineOffset: '8px' }
			],
			{ duration: 1200, easing: 'ease-out', fill: 'none' }
		);
		setTimeout(hide, 1200);
	}

	const onMouseOver = (e: MouseEvent) => {
		if (!editMode) return;
		const el = (e.target as Element).closest<HTMLElement>('[data-aphex-field]');
		if (el) showOn(el);
		else hide();
	};

	const onClick = (e: MouseEvent) => {
		// Only cancel defaults that would take the preview somewhere else. A blanket
		// preventDefault() here also cancels benign in-page defaults — <details>/<summary>
		// toggling, checkboxes, radios — which authors expect to work while previewing
		// (a collapsed toggle can't be read if it can never open).
		const target = e.target as Element;
		if (navigatesAway(target)) e.preventDefault();

		if (!editMode) return;
		const el = target.closest<HTMLElement>('[data-aphex-field]');
		if (el?.dataset.aphexField) {
			e.stopPropagation();
			const d = el.dataset;
			// If the click landed on (or inside) a link, pass its href so the editor
			// can drop the cursor inside that link and open the link editor instead
			// of just focusing the block.
			const anchor = (e.target as Element).closest('a');
			const linkHref = anchor?.getAttribute('href') ?? undefined;
			window.parent.postMessage(
				{
					type: 'aphex:field-click',
					fieldPath: d.aphexField,
					blockIndex: d.aphexBlockIndex != null ? parseInt(d.aphexBlockIndex, 10) : undefined,
					blockKey: d.aphexBlockKey ?? undefined,
					arrayIndex: d.aphexArrayIndex != null ? parseInt(d.aphexArrayIndex, 10) : undefined,
					objectPath: d.aphexObjectPath ?? undefined,
					linkHref,
					documentId: d.aphexDocumentId ?? undefined,
					documentType: d.aphexDocumentType ?? undefined
				},
				'*'
			);
		}
	};

	const onScroll = () => {
		if (activeEl) positionOn(activeEl);
	};

	const onMessage = (e: MessageEvent) => {
		if (!e.data || typeof e.data !== 'object') return;
		const {
			type,
			fieldPath,
			document: doc,
			documentType,
			documentId
		} = e.data as {
			type: string;
			fieldPath?: string;
			document?: Record<string, unknown>;
			documentType?: string;
			documentId?: string;
		};

		if (type === 'aphex:edit-mode') {
			editMode = (e.data as { enabled: boolean }).enabled;
			if (!editMode) {
				hide();
				style.textContent = '';
			} else {
				style.textContent = '[data-aphex-field] { cursor: pointer !important; }';
			}
		} else if (type === 'aphex:data' && doc) {
			onData?.(doc, { documentType, documentId });
			// Re-scan after the framework re-renders with the new stega-encoded values
			requestAnimationFrame(scanStega);
		} else if (type === 'aphex:related-data' && doc && documentType && documentId) {
			onRelatedData?.(doc, { documentType, documentId });
			requestAnimationFrame(scanStega);
		} else if (type === 'aphex:refresh') {
			// Re-fetch server-loaded data (a different document changed). Prefer the
			// app's invalidate hook; otherwise hard-reload the preview.
			if (onRefresh) onRefresh();
			else location.reload();
		} else if (type === 'aphex:field-focus' && fieldPath) {
			const el = document.querySelector<HTMLElement>(
				`[data-aphex-field="${CSS.escape(fieldPath)}"]`
			);
			if (!el) return;
			el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
			point(el);
		} else if (type === 'aphex:item-focus' && fieldPath) {
			const { arrayIndex } = e.data as { arrayIndex?: number };
			if (typeof arrayIndex !== 'number') return;
			// The item arrives with the data just before this message, so it may not be
			// drawn yet: look again on the next frames, for up to about a second.
			const field = `[data-aphex-field="${CSS.escape(fieldPath)}"]`;
			const find = () =>
				document.querySelector<HTMLElement>(`${field}[data-aphex-array-index="${arrayIndex}"]`) ??
				document.querySelector<HTMLElement>(`${field}[data-aphex-block-index="${arrayIndex}"]`);
			let tries = 0;
			const look = () => {
				const el = find();
				if (!el) {
					if (++tries < 60) requestAnimationFrame(look);
					return;
				}
				// A section taller than the window shows from its top; a shorter one, centred.
				const tall = el.getBoundingClientRect().height > window.innerHeight * 0.8;
				el.scrollIntoView({ behavior: 'smooth', block: tall ? 'start' : 'center' });
				point(el);
			};
			requestAnimationFrame(look);
		}
	};

	document.addEventListener('mouseover', onMouseOver);
	document.addEventListener('click', onClick, true);
	window.addEventListener('scroll', onScroll, true);
	window.addEventListener('message', onMessage);
	window.parent.postMessage({ type: 'aphex:ready', stega }, '*');

	return () => {
		document.removeEventListener('mouseover', onMouseOver);
		document.removeEventListener('click', onClick, true);
		window.removeEventListener('scroll', onScroll, true);
		window.removeEventListener('message', onMessage);
		overlay.remove();
		style.remove();
	};
}
