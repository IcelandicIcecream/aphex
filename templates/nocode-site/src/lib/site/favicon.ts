// The browser tab icon a site gets until its owner uploads one: its initial on
// its accent colour. Served at /favicon.svg (routes/site/favicon.svg) as well as
// drawn inline in preview, because search engines show a site's icon in results
// only from an address they can fetch, never from a data: URL in the page.

/** The site's initial, as one safe character for the SVG. */
export function initialOf(name: string | null | undefined): string {
	return (
		(name ?? '?')
			.trim()
			.charAt(0)
			.toUpperCase()
			.replace(/[<>&'"]/g, '') || '?'
	);
}

const COLOUR = /^#[0-9a-f]{3,8}$/i;

export function letterIcon(
	name: string | null | undefined,
	colours: { accent: string; onAccent: string }
): string {
	const fill = COLOUR.test(colours.accent) ? colours.accent : '#16140f';
	const ink = COLOUR.test(colours.onAccent) ? colours.onAccent : '#ffffff';
	return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='16' fill='${fill}'/><text x='32' y='44' font-size='34' font-family='system-ui' font-weight='500' text-anchor='middle' fill='${ink}'>${initialOf(name)}</text></svg>`;
}
