/**
 * "Edit this page →" on the site: which document the page in front of the owner
 * is, and the admin address that opens it. Shown to someone signed in (the site
 * and the admin share one address, so the session is right there).
 */
export type EditableType = 'page' | 'post';

export interface EditTarget {
	type: EditableType;
	id: string;
}

function idOf(value: unknown): string | null {
	return value && typeof value === 'object' && 'id' in value && typeof value.id === 'string'
		? value.id
		: null;
}

/** The document a site route's data shows, from its load (routes/(site)/…). */
export function editTarget(data: Record<string, unknown>): EditTarget | null {
	if (data.kind === 'page' || data.kind === 'post') {
		const id = idOf(data[data.kind]);
		return id ? { type: data.kind, id } : null;
	}
	return null;
}

/** The editor for that document; without one (the blog's list) the admin itself. */
export function editHref(target: EditTarget | null): string {
	if (!target) return '/admin';
	return `/admin?docType=${target.type}&docId=${encodeURIComponent(target.id)}`;
}
