/**
 * The wireframe vocabulary every picture in the admin is drawn with: the insert
 * menu's block thumbnails (../previews.ts) and the layout cards (./layouts.ts).
 * One ink at several strengths: headings and buttons strong, text faint,
 * photographs between, so a drawing reads as a page at a glance.
 *
 * `ink` is a colour: a fixed grey for an image, or `currentColor` for an inline
 * drawing that follows the admin's theme and its selection.
 */
export function pen(ink: string) {
	const rect = (x: number, y: number, w: number, h: number, o = 0.5, rx = 2) =>
		`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${ink}" fill-opacity="${o}"/>`;
	const frame = (x: number, y: number, w: number, h: number, rx = 3, o = 0.6) =>
		`<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${rx}" fill="none" stroke="${ink}" stroke-opacity="${o}"/>`;
	const dot = (cx: number, cy: number, r: number, o = 0.5) =>
		`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${ink}" fill-opacity="${o}"/>`;
	/** Lines of body text: `n` bars, the last one shorter. */
	const lines = (x: number, y: number, w: number, n: number, gap = 6, o = 0.35) =>
		Array.from({ length: n }, (_, i) =>
			rect(x, y + i * gap, i === n - 1 && n > 1 ? w * 0.6 : w, 2.5, o, 1)
		).join('');
	const heading = (x: number, y: number, w: number, h = 6, o = 0.85) => rect(x, y, w, h, o, 1.5);
	const button = (x: number, y: number, w = 24, solid = true) =>
		solid ? rect(x, y, w, 8, 0.85, 4) : frame(x, y, w, 8, 4, 0.8);
	/** A photograph: a soft box with a hill and a sun. `rx` 0 for one that runs to the edge. */
	const photo = (x: number, y: number, w: number, h: number, rx = 3, o = 0.28) =>
		rect(x, y, w, h, o, rx) +
		`<path d="M${x + w * 0.18} ${y + h * 0.78}l${w * 0.22} -${h * 0.3} ${w * 0.16} ${h * 0.18} ${w * 0.14} -${h * 0.12} ${w * 0.18} ${h * 0.24}z" fill="${ink}" fill-opacity="${o + 0.17}"/>` +
		dot(x + w * 0.72, y + h * 0.3, Math.min(w, h) * 0.08, o + 0.22);
	const star = (cx: number, cy: number, r: number) => {
		const pts = Array.from({ length: 10 }, (_, i) => {
			const a = (Math.PI / 5) * i - Math.PI / 2;
			const rr = i % 2 ? r * 0.45 : r;
			return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
		});
		return `<polygon points="${pts.join(' ')}" fill="${ink}" fill-opacity="0.85"/>`;
	};
	const cols = (
		n: number,
		x: number,
		w: number,
		gap: number,
		f: (x: number, i: number) => string
	) => Array.from({ length: n }, (_, i) => f(x + i * ((w - gap * (n - 1)) / n + gap), i)).join('');
	const colW = (n: number, w: number, gap: number) => (w - gap * (n - 1)) / n;
	/** Any other shape, as an SVG path. */
	const path = (d: string, o = 0.5) => `<path d="${d}" fill="${ink}" fill-opacity="${o}"/>`;
	/** A ring: a circle drawn as an outline. */
	const ring = (cx: number, cy: number, r: number, o = 0.6) =>
		`<circle cx="${cx}" cy="${cy}" r="${r - 0.5}" fill="none" stroke="${ink}" stroke-opacity="${o}"/>`;
	return { rect, frame, dot, lines, heading, button, photo, star, cols, colW, path, ring };
}
