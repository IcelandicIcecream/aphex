import { pen } from './draw';

/**
 * A picture of each block layout, for the Layout field's cards (core's
 * `options.layout: 'cards'`), so an owner picks a layout by how it looks.
 * Each is the SVG body of a 160×120 drawing (the card's 4:3) in `currentColor`,
 * showing what sets the layout apart from its siblings: where the words sit,
 * where the photograph goes, what moves.
 */
export const W = 160;
export const H = 120;

const { rect, frame, dot, lines, heading, button, photo, star, cols, colW, path, ring } =
	pen('currentColor');

/** The eyebrow: a short faint bar above a heading. */
const eyebrow = (x: number, y: number, w = 24) => rect(x, y, w, 3, 0.45, 1.5);
/** Two buttons side by side, the first solid. */
const buttons = (x: number, y: number, w = 24) => button(x, y, w) + button(x + w + 4, y, w, false);
/** Display type: a line of big words with gaps between, so it reads as words, not a box. */
const bigWords = (x: number, y: number, widths: number[], h: number, gap = 5) => {
	let at = x;
	return widths.map((w) => ((at += w + gap), heading(at - w - gap, y, w, h, 0.9))).join('');
};

/** The section's heading, top left. */
const title = (x = 14, y = 12, w = 58) => heading(x, y, w, 6);
/** A hairline rule. */
const rule = (x: number, y: number, w: number, o = 0.35) => rect(x, y, w, 0.75, o, 0);
/** A short name: a list item's, a person's. */
const label = (x: number, y: number, w: number, o = 0.8) => rect(x, y, w, 3, o, 1);
/** Small faint words: a date, a role, a duration. */
const meta = (x: number, y: number, w: number) => rect(x, y, w, 2, 0.35, 1);
/** `n` columns × `rows` rows of cells, each `h` high, drawn by `f`. */
const grid = (
	n: number,
	rows: number,
	x: number,
	y: number,
	w: number,
	h: number,
	gap: number,
	f: (x: number, y: number, w: number, i: number) => string
) => {
	const cw = colW(n, w, gap);
	return Array.from({ length: n * rows }, (_, i) =>
		f(x + (i % n) * (cw + gap), y + Math.floor(i / n) * (h + gap), cw, i)
	).join('');
};
const plus = (cx: number, cy: number) =>
	rect(cx - 2, cy - 0.5, 4, 1, 0.7, 0) + rect(cx - 0.5, cy - 2, 1, 4, 0.7, 0);
const stars = (x: number, y: number) =>
	Array.from({ length: 5 }, (_, i) => star(x + 1.6 + i * 4, y + 1.6, 1.7)).join('');
/** A logo: a mark and a name. */
const logo = (x: number, y: number, w: number, size = 1) =>
	dot(x + 2.5 * size, y + 2.5 * size, 2.5 * size, 0.55) +
	rect(x + 7 * size, y + size, w - 7 * size, 3 * size, 0.55, size);
/** A priced line: the name, a leader, the price at the end. */
const priced = (x: number, y: number, w: number) =>
	label(x, y, w * 0.3) + rule(x + w * 0.3 + 3, y + 1.5, w * 0.7 - 15, 0.3) + label(x + w - 9, y, 9);
/** A question that opens: the words, a plus, a rule under. */
const question = (x: number, y: number, w: number) =>
	rect(x, y, w * 0.6, 2.5, 0.7, 1) + plus(x + w - 3, y + 1.25) + rule(x, y + 8, w);
/** "Still have questions?": a soft box with a button. */
const askBox = (x: number, y: number, w: number) =>
	rect(x, y, w, 16, 0.12, 2) +
	label(x + 6, y + 6.5, w * 0.3, 0.6) +
	button(x + w - 24, y + 4, 18, false);
/** A quote in a card: stars, the words, who said it. */
const quote = (x: number, y: number, w: number, h: number, solid = false) =>
	(solid ? rect(x, y, w, h, 0.85, 3) : frame(x, y, w, h, 3, 0.35)) +
	(solid
		? ''
		: stars(x + 5, y + 5) +
			lines(x + 5, y + 12, w - 10, Math.max(1, Math.floor((h - 22) / 5)), 5) +
			label(x + 5, y + h - 8, 12, 0.7));
/** A dish: its name and price, what's in it under. */
const dish = (x: number, y: number, w: number) =>
	label(x, y, w * 0.45) + label(x + w - 8, y, 8) + meta(x, y + 5, w * 0.7);
/** Words centred at `cx`. */
const centred = (cx: number, y: number, w: number, h = 6) => heading(cx - w / 2, y, w, h);
/** Faint body text, for what sits above and below a divider. */
const page = (y: number) => lines(14, y, 100, 3, 6, 0.18);

export const HERO_LAYOUTS: Record<string, string> = {
	// Words centred, a wide photograph under them (without one, the words alone, larger).
	centered:
		eyebrow(68, 12) +
		heading(34, 19, 92, 7) +
		heading(50, 29, 60, 7) +
		lines(46, 42, 68, 2, 5) +
		buttons(54, 54) +
		photo(20, 70, 120, 42),
	// Words on the left, a tall photograph on the right.
	split:
		eyebrow(14, 30) +
		heading(14, 37, 62, 7) +
		heading(14, 47, 44, 7) +
		lines(14, 61, 58, 3, 5) +
		buttons(14, 80, 22) +
		photo(88, 14, 58, 92),
	// A photograph edge to edge, the words under it.
	fullBleed:
		photo(0, 0, 160, 62, 0) +
		heading(14, 74, 84, 7) +
		heading(14, 84, 56, 7) +
		lines(14, 96, 72, 2, 5) +
		buttons(110, 76, 18),
	// The photograph is the hero; the words sit on it, low on the left.
	overlay:
		photo(0, 0, 160, 120, 0, 0.4) +
		eyebrow(14, 62, 22) +
		heading(14, 69, 92, 8, 1) +
		heading(14, 80, 62, 8, 1) +
		lines(14, 94, 70, 1, 5, 0.6) +
		buttons(14, 102, 22),
	// One line of type as wide as the page; the rest in a row under it.
	poster:
		eyebrow(12, 30) +
		bigWords(12, 38, [44, 30, 52], 28) +
		lines(12, 78, 62, 3, 5) +
		buttons(96, 78, 24),
	// The name set as wide as the page, a wide photograph under it.
	wordmark:
		heading(12, 14, 136, 24) +
		lines(12, 46, 70, 2, 5) +
		button(124, 44, 24) +
		photo(12, 62, 136, 46),
	// The heading on the left; the words and buttons beside it.
	columns:
		eyebrow(12, 34) +
		heading(12, 42, 60, 8) +
		heading(12, 53, 54, 8) +
		heading(12, 64, 34, 8) +
		lines(86, 44, 62, 4, 6) +
		buttons(86, 72, 22),
	// Moving photos: words on the left, three columns of photographs drifting by turns.
	stream:
		heading(12, 44, 56, 7) +
		heading(12, 54, 40, 7) +
		lines(12, 67, 52, 2, 5) +
		button(12, 80) +
		cols(3, 78, 72, 4, (x, i) => {
			const w = colW(3, 72, 4);
			const top = i % 2 ? -18 : -4;
			return (
				photo(x, top, w, 34) +
				photo(x, top + 38, w, 34) +
				photo(x, top + 76, w, 34) +
				photo(x, top + 114, w, 34)
			);
		})
};

export const FEATURES_LAYOUTS: Record<string, string> = {
	// Small marks, each with a name and a line or two, three across.
	grid:
		title() +
		grid(
			3,
			2,
			14,
			30,
			132,
			40,
			8,
			(x, y, w) =>
				dot(x + 4, y + 4, 4, 0.45) + label(x, y + 13, w * 0.7) + lines(x, y + 20, w, 2, 5)
		),
	// Tall photographs, the words under each.
	tiles:
		title() +
		cols(
			3,
			14,
			132,
			6,
			(x) =>
				photo(x, 26, colW(3, 132, 6), 52) +
				label(x, 82, 24) +
				lines(x, 89, colW(3, 132, 6), 2, 5) +
				photo(x, 106, colW(3, 132, 6), 30)
		),
	// Photographs, the words on them.
	overlay:
		title() +
		grid(
			3,
			2,
			14,
			26,
			132,
			44,
			4,
			(x, y, w) =>
				photo(x, y, w, 44, 3, 0.4) +
				label(x + 4, y + 33, w * 0.55, 1) +
				rect(x + 4, y + 38, w * 0.75, 2, 0.6, 1)
		),
	// Tall photographs, a band of words at the foot of each that opens on hover.
	reveal:
		title() +
		cols(
			3,
			14,
			132,
			4,
			(x) =>
				photo(x, 26, colW(3, 132, 4), 66) +
				rect(x, 82, colW(3, 132, 4), 12, 0.85, 2) +
				photo(x, 98, colW(3, 132, 4), 30)
		),
	// A row of photographs moving past, off both edges.
	strip:
		title() +
		Array.from(
			{ length: 6 },
			(_, i) => photo(-12 + i * 36, 30, 32, 62) + label(-9 + i * 36, 34, 16, 1)
		).join(''),
	// A photograph and its words, the sides swapping each row.
	alternating:
		title() +
		photo(14, 26, 62, 40) +
		heading(86, 34, 46, 5) +
		lines(86, 44, 58, 2, 5) +
		heading(14, 82, 46, 5) +
		lines(14, 92, 58, 2, 5) +
		photo(84, 74, 62, 40),
	// One big photograph and smaller ones around it.
	bento:
		title() +
		photo(14, 26, 84, 54) +
		label(18, 72, 30, 1) +
		photo(102, 26, 44, 25) +
		photo(102, 55, 44, 25) +
		photo(14, 84, 64, 34) +
		photo(82, 84, 64, 34),
	// A row of tabs; the chosen one's words and photograph under them.
	tabs:
		title() +
		button(14, 26, 22) +
		button(40, 26, 22, false) +
		button(66, 26, 22, false) +
		button(92, 26, 22, false) +
		heading(14, 46, 52, 6) +
		lines(14, 58, 56, 3, 5) +
		photo(80, 44, 66, 56),
	// Names and a line each, between rules, in two columns.
	list:
		title() +
		[14, 82]
			.map((x) =>
				[30, 50, 70, 90]
					.map((y) => rule(x, y, 64) + label(x, y + 5, 26) + lines(x, y + 11, 58, 1))
					.join('')
			)
			.join('')
};

const number = (x: number, y: number, w: number, h = 10, o = 0.85) => heading(x, y, w, h, o);
export const STATS_LAYOUTS: Record<string, string> = {
	// Numbers in a row, what each counts above it.
	row: title() + cols(3, 14, 132, 8, (x) => meta(x + 6, 44, 26) + number(x + 6, 52, 26, 16)),
	// Each number in a card.
	cards:
		title() +
		cols(
			3,
			14,
			132,
			6,
			(x) => frame(x, 36, colW(3, 132, 6), 46) + meta(x + 7, 46, 26) + number(x + 7, 54, 24, 16)
		),
	// Numbers as big as the page allows.
	giant:
		title() +
		cols(
			3,
			14,
			132,
			8,
			(x) => rule(x, 38, colW(3, 132, 8)) + number(x, 46, 36, 30, 0.9) + meta(x, 82, 26)
		),
	// A photograph in a rounded panel: the heading on the left, the figures as glassy rows on the right.
	panel:
		rect(10, 14, 140, 92, 0.4, 4) +
		path('M10 106V88l26-20 20 13 22-16 30 22 42-18v37z', 0.18) +
		dot(64, 30, 5, 0.25) +
		eyebrow(20, 44, 20) +
		heading(20, 51, 50, 6, 1) +
		heading(20, 60, 34, 6, 1) +
		[26, 50, 74]
			.map(
				(y) =>
					rect(88, y, 54, 20, 0.12, 3) +
					frame(88, y, 54, 20, 3, 0.7) +
					rect(92, y + 4, 12, 12, 0.85, 2.5) +
					number(108, y + 5, 16, 6, 1) +
					meta(108, y + 13, 26)
			)
			.join('')
};

export const LOGOS_LAYOUTS: Record<string, string> = {
	// The logos in one row.
	strip: meta(14, 46, 34) + cols(3, 14, 132, 10, (x) => logo(x, 56, colW(3, 132, 10), 1.6)),
	// The logos in a grid of cells.
	grid:
		meta(14, 26, 34) +
		grid(
			3,
			2,
			14,
			36,
			132,
			26,
			4,
			(x, y, w) => frame(x, y, w, 26, 2, 0.3) + logo(x + w / 2 - 15, y + 9, 30, 1.6)
		),
	// The logos running past, off both edges.
	moving:
		meta(14, 42, 34) + Array.from({ length: 4 }, (_, i) => logo(-20 + i * 52, 54, 42, 2.2)).join('')
};

export const STEPS_LAYOUTS: Record<string, string> = {
	// Numbered steps side by side.
	columns:
		title() +
		cols(
			3,
			14,
			132,
			8,
			(x) =>
				ring(x + 6, 40, 6) +
				rect(x + 5, 37.5, 2, 5, 0.85, 0.5) +
				heading(x, 54, 26, 5) +
				lines(x, 64, colW(3, 132, 8), 3, 5)
		),
	// Steps down a line, a dot for each.
	timeline:
		title() +
		rect(21.6, 30, 0.75, 86, 0.35, 0) +
		[30, 60, 90]
			.map((y) => dot(22, y + 2.5, 3, 0.85) + heading(32, y, 50, 5) + lines(32, y + 9, 100, 2, 5))
			.join('')
};

export const CTA_LAYOUTS: Record<string, string> = {
	// A band of colour across the page.
	banner:
		rect(0, 24, 160, 72, 0.14, 0) +
		heading(14, 42, 96, 8) +
		lines(14, 56, 70, 2, 5) +
		button(14, 72, 28),
	// A card of colour inside the page.
	card:
		rect(14, 24, 132, 72, 0.14, 6) +
		heading(26, 38, 90, 8) +
		lines(26, 52, 66, 2, 5) +
		button(26, 70, 28),
	// The words in a card, a photograph beside them.
	split:
		rect(14, 24, 132, 72, 0.14, 6) +
		heading(24, 36, 54, 7) +
		heading(24, 46, 38, 7) +
		lines(24, 60, 52, 2, 5) +
		button(24, 76, 26) +
		photo(86, 30, 54, 60),
	// Big words, centred, the button under.
	poster:
		bigWords(13.5, 26, [60, 68], 22) +
		bigWords(23.5, 52, [50, 58], 22) +
		lines(56, 84, 48, 1) +
		button(66, 92, 28)
};

export const RICH_TEXT_LAYOUTS: Record<string, string> = {
	// A narrow column, for reading.
	narrow:
		heading(45, 16, 56, 7) +
		lines(45, 32, 70, 5, 6) +
		heading(45, 66, 40, 5) +
		lines(45, 76, 70, 5, 6),
	// A wide column.
	wide:
		heading(14, 16, 70, 7) +
		lines(14, 32, 132, 5, 6) +
		heading(14, 66, 48, 5) +
		lines(14, 76, 132, 5, 6)
};

const mediaWords =
	eyebrow(14, 30) +
	heading(14, 38, 58, 7) +
	heading(14, 48, 44, 7) +
	lines(14, 62, 60, 3, 5) +
	button(14, 82, 26, false);
export const MEDIA_TEXT_LAYOUTS: Record<string, string> = {
	// The photograph in a column beside the words.
	column: mediaWords + photo(84, 24, 62, 72),
	// The photograph running to the page's edge.
	bleed: mediaWords + photo(84, 0, 76, 120, 0)
};

const galleryTitle = centred(80, 10, 58);
export const GALLERY_LAYOUTS: Record<string, string> = {
	// Photographs all the same size.
	grid: galleryTitle + grid(4, 3, 14, 24, 132, 30, 4, (x, y, w) => photo(x, y, w, 30)),
	// Columns of photographs at their own heights.
	masonry:
		galleryTitle +
		[
			[26, 30, 34],
			[38, 46, 30],
			[50, 30, 40]
		]
			.map((heights, c) => {
				const x = 14 + c * 45;
				let y = 24;
				return heights.map((h) => ((y += h + 4), photo(x, y - h - 4, 42, h))).join('');
			})
			.join(''),
	// One big photograph, smaller ones beside it, a wide one under.
	mosaic:
		galleryTitle +
		photo(14, 24, 64, 52) +
		grid(2, 2, 82, 24, 64, 24, 4, (x, y, w) => photo(x, y, w, 24)) +
		photo(14, 80, 132, 34),
	// Two wide photographs a row.
	rows: galleryTitle + grid(2, 2, 14, 24, 132, 42, 4, (x, y, w) => photo(x, y, w, 42)),
	// One photograph at a time, arrows either side, dots under.
	slideshow:
		galleryTitle +
		photo(26, 22, 108, 74) +
		ring(15, 59, 5) +
		ring(145, 59, 5) +
		[0, 1, 2, 3, 4].map((i) => dot(72 + i * 4, 104, 1.4, i === 0 ? 0.85 : 0.3)).join(''),
	// Photographs laid over each other, at angles.
	collage:
		galleryTitle +
		[
			[18, 26, 54, 36, -4],
			[98, 28, 48, 34, 3],
			[42, 58, 50, 34, 2],
			[96, 66, 48, 32, -3],
			[26, 90, 44, 28, -2]
		]
			.map(
				([x, y, w, h, a]) =>
					`<g transform="rotate(${a} ${x + w / 2} ${y + h / 2})">${photo(x, y, w, h, 1, 0.32)}${frame(x, y, w, h, 1, 0.7)}</g>`
			)
			.join(''),
	// One photograph, before on one side of a handle and after on the other.
	beforeAfter:
		galleryTitle +
		photo(14, 24, 132, 84) +
		rect(14, 24, 66, 84, 0.2, 0) +
		rect(79.5, 24, 1, 84, 0.85, 0) +
		dot(80, 66, 6, 0.85) +
		rect(18, 28, 18, 5, 0.6, 2) +
		rect(124, 28, 18, 5, 0.6, 2)
};

export const FAQ_LAYOUTS: Record<string, string> = {
	// The heading on the left, the questions beside it.
	beside:
		title(14, 16, 44) +
		[16, 30, 44, 58].map((y) => question(74, y, 72)).join('') +
		askBox(74, 78, 72),
	// The heading, the questions under it.
	below:
		centred(80, 12, 56) +
		[28, 42, 56, 70].map((y) => question(34, y, 92)).join('') +
		askBox(34, 88, 92),
	// The questions in two columns.
	twoColumns:
		title() +
		[14, 84].map((x) => [28, 42, 56].map((y) => question(x, y, 62)).join('')).join('') +
		askBox(14, 80, 132)
};

export const TESTIMONIALS_LAYOUTS: Record<string, string> = {
	// Quotes in cards, three across.
	cards: title() + grid(3, 2, 14, 26, 132, 40, 5, (x, y, w) => quote(x, y, w, 40)),
	// One quote, big.
	spotlight:
		title() +
		stars(14, 34) +
		heading(14, 44, 124, 6) +
		heading(14, 54, 100, 6) +
		heading(14, 64, 60, 6) +
		label(14, 80, 18) +
		meta(14, 86, 24),
	// Quotes at their own lengths in columns, the first one standing out.
	wall:
		title() +
		quote(14, 26, 40, 46, true) +
		quote(14, 76, 40, 40) +
		quote(60, 26, 40, 40) +
		quote(60, 71, 40, 46) +
		quote(106, 26, 40, 34) +
		quote(106, 65, 40, 44),
	// Two rows of quotes moving past, off both edges.
	rows:
		title() +
		[0, 1, 2, 3, 4]
			.map((i) => quote(-10 + i * 44, 26, 40, 38) + quote(-32 + i * 44, 70, 40, 38))
			.join('')
};

export const TEAM_LAYOUTS: Record<string, string> = {
	// Portraits with a name and role under each.
	grid:
		title() +
		cols(
			4,
			14,
			132,
			6,
			(x) =>
				photo(x, 26, colW(4, 132, 6), 40) +
				label(x, 70, 20) +
				meta(x, 76, 14) +
				photo(x, 88, colW(4, 132, 6), 40)
		),
	// No portraits: each person under a rule, name, role and a few lines, three to a row.
	list:
		title() +
		grid(3, 2, 14, 30, 132, 34, 8, (x, y, w, i) =>
			i > 3
				? ''
				: rule(x, y, w, 0.5) +
					label(x, y + 6, w * 0.55) +
					meta(x, y + 12, w * 0.35) +
					lines(x, y + 19, w, 2, 5)
		)
};

const planCard = (x: number, w: number, chosen: boolean) =>
	(chosen ? rect(x, 26, w, 86, 0.12, 4) : '') +
	frame(x, 26, w, 86, 4, 0.4) +
	label(x + 6, 33, w * 0.4) +
	heading(x + 6, 42, w * 0.45, 8) +
	[58, 66, 74, 82]
		.map((y) => dot(x + 7.5, y + 1.25, 1.3, 0.7) + rect(x + 11, y, w - 18, 2.5, 0.35, 1))
		.join('') +
	button(x + 6, 98, w - 12, chosen);
export const PRICING_LAYOUTS: Record<string, string> = {
	// Plans side by side.
	cards: title() + cols(3, 14, 132, 6, (x, i) => planCard(x, colW(3, 132, 6), i === 1)),
	// One plan, the pitch beside it.
	single:
		heading(14, 24, 56, 7) +
		heading(14, 34, 40, 7) +
		lines(14, 48, 56, 3, 5) +
		heading(14, 68, 30, 9) +
		button(14, 84, 30) +
		rect(80, 18, 66, 86, 0.16, 4) +
		label(88, 26, 36) +
		[38, 48, 58, 68, 78]
			.map(
				(y) =>
					rect(88, y, 40, 2.5, 0.6, 1) + dot(139, y + 1.25, 1.3, 0.8) + rule(88, y + 6, 52, 0.25)
			)
			.join('') +
		button(88, 90, 26, false)
};

const category = (x: number, y: number, w: number) =>
	heading(x, y, w * 0.45, 4.5) + rule(x, y + 7, w, 0.6);
export const PRICE_LIST_LAYOUTS: Record<string, string> = {
	// Groups side by side, a priced line for each item.
	columns:
		title() +
		[14, 84]
			.map(
				(x) =>
					category(x, 26, 62) +
					[40, 54, 68, 82].map((y) => priced(x, y, 62) + meta(x, y + 5, 10)).join('')
			)
			.join(''),
	// One narrow list.
	list:
		title(34) +
		category(34, 26, 92) +
		[40, 54, 68, 82, 96].map((y) => priced(34, y, 92) + meta(34, y + 5, 10)).join(''),
	// A table: name, duration and price in their own columns.
	table:
		title() +
		rect(14, 26, 22, 2, 0.6, 1) +
		[32, 48, 64, 80]
			.map(
				(y) =>
					rule(14, y, 132, 0.5) +
					label(14, y + 6, 34) +
					meta(96, y + 6.5, 12) +
					label(134, y + 6, 12)
			)
			.join('') +
		rule(14, 96, 132, 0.5),
	// The group's name big on the left, the list on the right.
	split:
		title() +
		rule(14, 26, 132) +
		heading(14, 36, 50, 10) +
		heading(14, 50, 36, 10) +
		[38, 54, 70].map((y) => priced(80, y, 66) + meta(80, y + 5, 10)).join('') +
		rule(14, 96, 132),
	// Each item centred, its price under.
	centred:
		centred(80, 12, 58) +
		rule(30, 30, 100) +
		rect(70, 29, 20, 2, 0.6, 1) +
		[40, 62, 84].map((y) => centred(80, y, 46, 5) + meta(66, y + 8, 28)).join(''),
	// Each item in a card.
	cards:
		title() +
		category(14, 26, 132) +
		cols(
			3,
			14,
			132,
			6,
			(x) =>
				frame(x, 42, colW(3, 132, 6), 26) +
				priced(x + 5, 50, colW(3, 132, 6) - 10) +
				meta(x + 5, 57, 10)
		)
};

export const DIVIDER_LAYOUTS: Record<string, string> = {
	// A band of words, still: a few big words centred, a star between each, ground at both ends.
	ribbon:
		page(14) +
		rect(0, 48, 160, 24, 0.18, 0) +
		label(31, 58, 34, 0.85) +
		star(73, 59.5, 3.2) +
		label(81, 58, 46, 0.85) +
		page(88),
	// The same band moving: smaller words repeated, cut off at both edges.
	ticker:
		page(14) +
		rect(0, 52, 160, 16, 0.18, 0) +
		[0, 1, 2, 3, 4, 5, 6]
			.map((i) => label(-12 + i * 28, 58.5, 18, 0.85) + star(10 + i * 28, 60, 2))
			.join('') +
		page(88),
	// A rule with a mark at its middle.
	ornament: page(14) + rule(14, 60, 54, 0.5) + star(80, 60, 5) + rule(92, 60, 54, 0.5) + page(88),
	// A row of checks.
	checks:
		page(14) +
		Array.from({ length: 40 }, (_, i) =>
			rect(
				(i % 20) * 8,
				52 + Math.floor(i / 20) * 8,
				8,
				8,
				(i + Math.floor(i / 20)) % 2 ? 0.75 : 0.12,
				0
			)
		).join('') +
		page(88),
	// A scalloped edge.
	scallop:
		page(14) +
		rect(0, 50, 160, 10, 0.5, 0) +
		Array.from({ length: 21 }, (_, i) => path(`M${i * 8} 60a4 4 0 0 0 8 0z`)).join('') +
		page(88),
	// A band of diagonal stripes.
	stripes:
		page(14) +
		rect(0, 52, 160, 16, 0.12, 0) +
		Array.from({ length: 22 }, (_, i) => path(`M${i * 8 - 8} 68L${i * 8} 52h4l-8 16z`, 0.7)).join(
			''
		) +
		page(88)
};

export const LOCATIONS_LAYOUTS: Record<string, string> = {
	// A card for each place: a photograph, the address, the hours.
	cards:
		title() +
		cols(
			3,
			14,
			132,
			6,
			(x) =>
				photo(x, 26, colW(3, 132, 6), 30) +
				label(x, 60, 24) +
				lines(x, 67, colW(3, 132, 6), 2, 5) +
				meta(x, 82, 22) +
				label(x, 92, 20, 0.85)
		),
	// A row for each place.
	rows:
		title() +
		[28, 52, 76]
			.map(
				(y) =>
					rule(14, y, 132) +
					heading(14, y + 7, 40, 5) +
					lines(64, y + 7, 40, 2, 5) +
					lines(112, y + 7, 34, 2, 5)
			)
			.join('') +
		rule(14, 100, 132)
};

export const POSTS_LAYOUTS: Record<string, string> = {
	// Posts in cards, a photograph on each.
	cards:
		title() +
		cols(
			3,
			14,
			132,
			6,
			(x) =>
				photo(x, 26, colW(3, 132, 6), 30) +
				meta(x, 60, 16) +
				heading(x, 66, 34, 4) +
				heading(x, 72, 22, 4) +
				lines(x, 82, colW(3, 132, 6), 2, 5)
		),
	// The newest post big, the others beside it.
	featured:
		title() +
		photo(14, 26, 80, 52) +
		meta(14, 82, 16) +
		heading(14, 88, 70, 5) +
		lines(14, 98, 76, 2, 5) +
		[26, 62].map((y) => photo(102, y, 44, 24) + heading(102, y + 27, 40, 3.5)).join(''),
	// A narrow list: date and title.
	list:
		title(34) +
		[30, 48, 66, 84]
			.map((y) => meta(34, y, 16) + heading(34, y + 5, 64, 4) + rule(34, y + 13, 92))
			.join('')
};

/** The blog page (Site settings → Layouts → Blog). */
export const BLOG_LAYOUTS: Record<string, string> = {
	// The newest beside its summary, the rest three to a row.
	featured:
		title() +
		photo(14, 24, 80, 44) +
		meta(102, 34, 16) +
		heading(102, 40, 44, 5) +
		heading(102, 48, 30, 5) +
		lines(102, 58, 44, 2, 5) +
		cols(
			3,
			14,
			132,
			6,
			(x) => photo(x, 76, colW(3, 132, 6), 24) + heading(x, 104, 30, 3.5) + meta(x, 110, 20)
		),
	// The newest across the page, its words centred under it, then two to a row.
	spotlight:
		photo(14, 10, 132, 50) +
		meta(72, 65, 16) +
		centred(80, 71, 74, 6) +
		rect(46, 81, 68, 2.5, 0.35, 1) +
		cols(2, 14, 132, 6, (x) => photo(x, 90, colW(2, 132, 6), 26)),
	// The two newest side by side, the first twice as wide, then three to a row.
	pair:
		title() +
		photo(14, 24, 86, 46) +
		photo(104, 24, 42, 46) +
		heading(14, 74, 60, 4.5) +
		heading(104, 74, 34, 4.5) +
		lines(14, 82, 80, 1, 5) +
		lines(104, 82, 38, 1, 5) +
		cols(3, 14, 132, 6, (x) => photo(x, 92, colW(3, 132, 6), 24)),
	// The newest big, four small beside it in a square.
	magazine:
		title() +
		photo(14, 24, 64, 48) +
		heading(14, 76, 56, 5) +
		lines(14, 85, 60, 2, 5) +
		grid(
			2,
			2,
			84,
			24,
			62,
			34,
			8,
			(x, y, w) => photo(x, y, w, 22) + heading(x, y + 25, w * 0.8, 3.5)
		),
	// Two to a row, big covers.
	grid:
		title() +
		grid(
			2,
			2,
			14,
			24,
			132,
			42,
			6,
			(x, y, w) => photo(x, y, w, 30) + heading(x, y + 33, w * 0.7, 4) + meta(x, y + 39, 20)
		),
	// Each post in a bordered panel, its category and date across the top.
	panels:
		title() +
		cols(3, 14, 132, 6, (x) => {
			const w = colW(3, 132, 6);
			return (
				frame(x, 24, w, 82, 3, 0.35) +
				photo(x + 3, 27, w - 6, 24, 2) +
				meta(x + 4, 57, 10) +
				meta(x + w - 12, 57, 8) +
				heading(x + 4, 64, w - 10, 3.5) +
				heading(x + 4, 70, w - 18, 3.5) +
				lines(x + 4, 80, w - 8, 3, 5, 0.25)
			);
		}),
	// Cells divided by hairlines, each photo whole on the page.
	ruled:
		title() +
		rect(14, 24, 132, 0.75, 0.45, 0) +
		rect(14, 115, 132, 0.75, 0.45, 0) +
		rect(14, 69, 132, 0.75, 0.45, 0) +
		[14, 58, 102, 146].map((x) => rect(x, 24, 0.75, 91, 0.45, 0)).join('') +
		grid(
			3,
			2,
			14,
			24,
			132,
			45,
			0,
			(x, y, w) =>
				dot(x + w / 2, y + 16, 9, 0.3) +
				label(x + 6, y + 32, w * 0.5) +
				meta(x + 6, y + 38, w * 0.6)
		),
	// One a row: the cover beside the words.
	list:
		title() +
		[26, 58, 90]
			.map(
				(y) =>
					photo(14, y, 44, 26) +
					meta(66, y + 3, 16) +
					heading(66, y + 9, 60, 5) +
					lines(66, y + 18, 72, 1, 5) +
					(y < 90 ? rule(14, y + 29, 132) : '')
			)
			.join('')
};

/** A post's own page: where its cover goes. */
export const POST_LAYOUTS: Record<string, string> = {
	// The title first, the photo under it.
	title:
		meta(72, 12, 16) +
		centred(80, 18, 96, 7) +
		centred(80, 28, 60, 7) +
		rect(58, 40, 44, 2.5, 0.35, 1) +
		photo(22, 48, 116, 46) +
		lines(40, 100, 80, 3, 5),
	// The photo first, the title under it.
	cover:
		photo(22, 10, 116, 46) +
		meta(72, 62, 16) +
		centred(80, 68, 96, 7) +
		centred(80, 78, 60, 7) +
		rect(58, 90, 44, 2.5, 0.35, 1) +
		lines(40, 98, 80, 3, 5),
	// No photo: the title, then the words.
	none:
		meta(72, 22, 16) +
		centred(80, 28, 96, 7) +
		centred(80, 38, 60, 7) +
		rect(58, 50, 44, 2.5, 0.35, 1) +
		lines(40, 62, 80, 8, 6)
};

/** "Same as the site", for a page that can pick its own: the site's frame, nothing chosen. */
export const SAME_AS_SITE =
	frame(22, 14, 116, 92, 4, 0.3) +
	centred(80, 46, 56, 6) +
	rect(52, 58, 56, 2.5, 0.3, 1) +
	rect(60, 64, 40, 2.5, 0.3, 1);

/** A project's own page. */
export const PROJECT_PAGE_LAYOUTS: Record<string, string> = {
	// Title and facts, the cover wide, the case study, more pictures.
	classic:
		title(22, 12, 70) +
		meta(22, 22, 40) +
		photo(22, 30, 116, 44) +
		lines(40, 80, 80, 3, 5) +
		cols(2, 22, 116, 6, (x) => photo(x, 98, colW(2, 116, 6), 18)),
	// The cover across the screen, a short head, then every picture big.
	photos: photo(0, 0, 160, 52) + heading(14, 58, 60, 6) + meta(14, 68, 40) + photo(14, 76, 132, 40),
	// The case study with a picture after each part.
	story:
		title(30, 12, 80) +
		photo(30, 26, 100, 30) +
		lines(30, 62, 100, 2, 5) +
		photo(30, 76, 100, 22) +
		lines(30, 104, 100, 2, 5),
	// The title beside the cover, an index of the parts, then each part.
	chapters:
		heading(14, 16, 54, 6) +
		heading(14, 25, 40, 6) +
		meta(14, 36, 40) +
		photo(78, 12, 68, 52) +
		[72, 82, 92, 102]
			.map((y, i) => meta(14, y, 8) + label(26, y - 0.5, [50, 40, 56, 34][i]))
			.join(''),
	// Every picture as one wall of tiles.
	wall:
		title() +
		photo(14, 24, 64, 46) +
		photo(82, 24, 64, 22) +
		photo(82, 50, 30, 20) +
		photo(116, 50, 30, 20) +
		photo(14, 74, 40, 42) +
		photo(58, 74, 88, 42)
};

/** Every block's layout drawings, by block type: each block passes its own to variantField. */
export const LAYOUT_PICTURES: Record<string, Record<string, string>> = {
	hero: HERO_LAYOUTS,
	features: FEATURES_LAYOUTS,
	stats: STATS_LAYOUTS,
	logos: LOGOS_LAYOUTS,
	steps: STEPS_LAYOUTS,
	cta: CTA_LAYOUTS,
	richText: RICH_TEXT_LAYOUTS,
	mediaText: MEDIA_TEXT_LAYOUTS,
	gallery: GALLERY_LAYOUTS,
	faq: FAQ_LAYOUTS,
	testimonials: TESTIMONIALS_LAYOUTS,
	team: TEAM_LAYOUTS,
	pricing: PRICING_LAYOUTS,
	priceList: PRICE_LIST_LAYOUTS,
	divider: DIVIDER_LAYOUTS,
	locations: LOCATIONS_LAYOUTS,
	postsBlock: POSTS_LAYOUTS
};
