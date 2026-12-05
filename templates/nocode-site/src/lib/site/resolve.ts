import { DEFAULT_BLOG_SLUG, pagePath } from '$lib/schemaTypes/fields/page-slug';

/**
 * What the renderer adds to stored content before a theme draws it, kept free of
 * server imports: the page load runs it, and so does draft preview in the browser
 * when the editor sends an unsaved document.
 *
 * - Every link (an object with `linkType`) gets `_href`, or none when its target
 *   is missing or unsafe, and `_label` falling back to the linked page's or post's
 *   title (the blog's own name for a link to the blog).
 * - Keys starting with `_` that a load derived (`_form`) survive a live update
 *   from the editor, which can't know them (`mergeLive`).
 */

export interface PageSummary {
	id: string;
	slug: string;
	title: string;
	/** Where it's served, when that isn't `pagePath(slug)`: a post's `/blog/<slug>`, the blog's `/blog`. */
	path?: string;
}

/**
 * What links can point at, by document id: the site's pages and posts, and the
 * blog itself under {@link BLOG_KEY}.
 */
export type PageIndex = Record<string, PageSummary>;

/** The blog's entry in a {@link PageIndex}: not a document id, so it can't clash with one. */
export const BLOG_KEY = '$blog';

/**
 * Where the blog is served: `/blog`, or the address the owner picked (Site
 * settings → Blog), which the page index carries.
 */
export function blogPath(pages?: PageIndex): string {
	return pages?.[BLOG_KEY]?.path ?? `/${DEFAULT_BLOG_SLUG}`;
}

/** Where a post is served, under the blog's address (`blogPath`). */
export function postPath(slug: string, blog = `/${DEFAULT_BLOG_SLUG}`): string {
	return `${blog}/${slug}`;
}

/** Schemes and shapes a link may have. Everything else (javascript:, data:) is dropped. */
export function safeHref(url: unknown): string | undefined {
	if (typeof url !== 'string') return undefined;
	const value = url.trim();
	if (value === '') return undefined;
	if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
	if (value.startsWith('/') && !value.startsWith('//')) return value;
	if (value.startsWith('#')) return value;
	return undefined;
}

function referenceId(value: unknown): string | undefined {
	if (
		value &&
		typeof value === 'object' &&
		typeof (value as { _ref?: unknown })._ref === 'string'
	) {
		return (value as { _ref: string })._ref;
	}
	return undefined;
}

function resolveLink(link: Record<string, unknown>, pages: PageIndex) {
	const label = typeof link.label === 'string' && link.label.trim() !== '' ? link.label : undefined;
	if (link.linkType === 'page' || link.linkType === 'post') {
		const id = referenceId(link.linkType === 'page' ? link.page : link.post);
		const target = id ? pages[id] : undefined;
		link._href = target ? (target.path ?? pagePath(target.slug)) : undefined;
		link._label = label ?? target?.title;
	} else if (link.linkType === 'blog') {
		link._href = blogPath(pages);
		link._label = label ?? pages[BLOG_KEY]?.title;
	} else {
		// `href`: a link in a post's text, which named it that before it could link to a page.
		link._href = safeHref(link.url ?? link.href);
		link._label = label;
	}
}

/** Adds `_href`/`_label` to every link inside `value`, in place. Returns `value`. */
export function resolveLinks<T>(value: T, pages: PageIndex): T {
	walk(value, (node) => {
		if (typeof node.linkType === 'string') resolveLink(node, pages);
	});
	return value;
}

/** Calls `visit` on every plain object inside `value`, depth first. */
export function walk(value: unknown, visit: (node: Record<string, unknown>) => void): void {
	if (Array.isArray(value)) {
		for (const item of value) walk(item, visit);
		return;
	}
	if (!value || typeof value !== 'object') return;
	const node = value as Record<string, unknown>;
	visit(node);
	for (const key in node) {
		if (key === 'asset') continue; // injected asset data: nothing to resolve in it
		walk(node[key], visit);
	}
}

const DERIVED = (key: string) => key.startsWith('_') && key !== '_type' && key !== '_key';

/**
 * The editor's unsaved document, keeping what the server load derived. Array items
 * are matched by `_key`, so a reordered block keeps its own form. Authored fields
 * always come from the editor: clearing one clears it.
 */
export function mergeLive(server: unknown, live: unknown): unknown {
	if (Array.isArray(live)) {
		const previous = Array.isArray(server) ? server : [];
		const byKey = new Map<string, unknown>();
		for (const item of previous) {
			const key = item && typeof item === 'object' ? (item as { _key?: unknown })._key : undefined;
			if (typeof key === 'string') byKey.set(key, item);
		}
		return live.map((item, index) => {
			const key = item && typeof item === 'object' ? (item as { _key?: unknown })._key : undefined;
			return mergeLive(typeof key === 'string' ? byKey.get(key) : previous[index], item);
		});
	}
	if (!live || typeof live !== 'object') return live;
	const out: Record<string, unknown> = {};
	const previous = server && typeof server === 'object' ? (server as Record<string, unknown>) : {};
	for (const key in previous) if (DERIVED(key)) out[key] = previous[key];
	for (const [key, value] of Object.entries(live as Record<string, unknown>)) {
		out[key] = mergeLive(previous[key], value);
	}
	return out;
}
