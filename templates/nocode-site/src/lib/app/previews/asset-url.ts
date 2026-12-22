/**
 * A photo's address in the admin, from its asset id (`image.asset._ref`), read
 * once from core's asset API and remembered for the session: a post's previews
 * redraw on every keystroke, and each would otherwise fetch its photos again.
 */
const known = new Map<string, Promise<string | undefined>>();

export function assetUrl(image: unknown): Promise<string | undefined> {
	const ref = (image as { asset?: { _ref?: unknown } } | null | undefined)?.asset?._ref;
	if (typeof ref !== 'string' || !ref) return Promise.resolve(undefined);
	let found = known.get(ref);
	if (!found) {
		found = fetch(`/api/assets/${encodeURIComponent(ref)}`)
			.then((res) => (res.ok ? res.json() : null))
			.then((body: { data?: { url?: string } } | null) => body?.data?.url)
			.catch(() => undefined);
		known.set(ref, found);
	}
	return found;
}
