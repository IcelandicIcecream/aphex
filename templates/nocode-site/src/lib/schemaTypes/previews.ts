/**
 * Wireframe thumbnails for the "add" dialogs (core's `options.insertMenu`), so a
 * block or part is picked by what it looks like rather than by its name. Each is
 * a 160×100 SVG drawn in one grey at several opacities, which reads on the
 * admin's light and dark backgrounds alike, and is inlined as a data URI: no
 * files to serve, and nothing to load when the dialog opens.
 */

import { pen } from './pictures/draw';

const INK = '#8b93a1';
const { rect, frame, dot, lines, heading, button, photo, star, cols, colW } = pen(INK);

const svg = (body: string) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100">${body}</svg>`)}`;

const BLOCKS: Record<string, string> = {
	hero: svg(
		rect(52, 14, 56, 4, 0.4, 2) +
			heading(28, 26, 104, 8) +
			heading(44, 38, 72, 8) +
			lines(40, 54, 80, 2, 5) +
			button(52, 70, 26) +
			button(82, 70, 26, false)
	),
	features: svg(
		heading(48, 12, 64, 5) +
			cols(
				3,
				14,
				132,
				10,
				(x) =>
					rect(x, 28, 18, 18, 0.45, 5) +
					rect(x, 52, 30, 4, 0.75, 1) +
					lines(x, 60, colW(3, 132, 10), 3)
			)
	),
	mediaText: svg(
		photo(12, 14, 66, 72) +
			heading(88, 28, 56, 6) +
			heading(88, 38, 40, 6) +
			lines(88, 52, 60, 3) +
			button(88, 72)
	),
	stats: svg(
		heading(48, 16, 64, 5) +
			cols(
				4,
				12,
				136,
				8,
				(x) => rect(x, 38, 26, 12, 0.85, 2) + lines(x, 58, colW(4, 136, 8) - 4, 2)
			)
	),
	logos: svg(
		lines(56, 26, 48, 1) +
			cols(5, 14, 132, 8, (x) => rect(x, 44, colW(5, 132, 8), 12, 0.5, 3)) +
			cols(4, 30, 100, 8, (x) => rect(x, 64, colW(4, 100, 8), 10, 0.3, 3))
	),
	testimonials: svg(
		cols(3, 10, 140, 8, (x) => {
			const w = colW(3, 140, 8);
			return (
				frame(x, 14, w, 72, 4, 0.5) +
				`<text x="${x + 6}" y="32" font-size="18" font-family="Georgia,serif" fill="${INK}" fill-opacity="0.8">“</text>` +
				lines(x + 6, 38, w - 12, 4) +
				dot(x + 10, 74, 4, 0.5) +
				rect(x + 17, 72, w - 26, 3, 0.6, 1)
			);
		})
	),
	pricing: svg(
		cols(3, 12, 136, 8, (x, i) => {
			const w = colW(3, 136, 8);
			return (
				(i === 1
					? rect(x, 8, w, 84, 0.15, 4) + frame(x, 8, w, 84, 4, 0.95)
					: frame(x, 14, w, 72, 4, 0.5)) +
				rect(x + 6, i === 1 ? 16 : 22, w * 0.45, 3, 0.6, 1) +
				heading(x + 6, i === 1 ? 24 : 30, w * 0.55, 8) +
				lines(x + 6, i === 1 ? 40 : 46, w - 12, 3) +
				button(x + 6, i === 1 ? 74 : 70, w - 12, i === 1)
			);
		})
	),
	priceList: svg(
		heading(14, 12, 50, 6) +
			cols(2, 14, 132, 14, (x) =>
				Array.from({ length: 4 }, (_, i) => {
					const y = 30 + i * 15;
					const w = colW(2, 132, 14);
					return (
						rect(x, y, w * 0.45, 3.5, 0.75, 1) +
						`<line x1="${x + w * 0.5}" y1="${y + 3}" x2="${x + w - 14}" y2="${y + 3}" stroke="${INK}" stroke-opacity="0.45" stroke-dasharray="1.5 2"/>` +
						rect(x + w - 11, y, 11, 3.5, 0.85, 1) +
						rect(x, y + 6, w * 0.6, 2.5, 0.3, 1)
					);
				}).join('')
			)
	),
	// A menu: a centred title, then sections of dishes with a mark and a price.
	menuBlock: svg(
		heading(55, 10, 50, 6) +
			rect(62, 20, 36, 2.5, 0.35, 1) +
			cols(2, 14, 132, 14, (x) => {
				const w = colW(2, 132, 14);
				return (
					rect(x, 32, w * 0.4, 4, 0.8, 1) +
					`<line x1="${x}" y1="40" x2="${x + w}" y2="40" stroke="${INK}" stroke-opacity="0.6"/>` +
					Array.from({ length: 3 }, (_, i) => {
						const y = 47 + i * 15;
						return (
							rect(x, y, w * 0.42, 3.5, 0.75, 1) +
							dot(x + w * 0.42 + 5, y + 1.75, 2, 0.6) +
							rect(x + w - 10, y, 10, 3.5, 0.85, 1) +
							rect(x, y + 6, w * 0.7, 2.5, 0.3, 1)
						);
					}).join('')
				);
			})
	),
	steps: svg(
		heading(48, 14, 64, 5) +
			`<line x1="30" y1="44" x2="130" y2="44" stroke="${INK}" stroke-opacity="0.4" stroke-dasharray="3 3"/>` +
			cols(3, 14, 132, 10, (x) => {
				const w = colW(3, 132, 10);
				return (
					dot(x + w / 2, 44, 8, 0.85) +
					rect(x + w / 2 - 14, 60, 28, 4, 0.7, 1) +
					lines(x + 4, 68, w - 8, 2)
				);
			})
	),
	team: svg(
		heading(48, 12, 64, 5) +
			cols(4, 14, 132, 10, (x) => {
				const w = colW(4, 132, 10);
				return (
					dot(x + w / 2, 42, 12, 0.4) +
					rect(x + 2, 60, w - 4, 3.5, 0.75, 1) +
					rect(x + 5, 67, w - 10, 2.5, 0.35, 1)
				);
			})
	),
	gallery: svg(
		photo(10, 10, 66, 80) + photo(82, 10, 32, 38) + photo(118, 10, 32, 38) + photo(82, 52, 68, 38)
	),
	embed: svg(
		rect(18, 10, 124, 80, 0.3, 4) +
			dot(80, 50, 13, 0.8) +
			`<path d="M76 43.5v13l11-6.5z" fill="#fff" fill-opacity="0.9"/>`
	),
	faq: svg(
		heading(14, 12, 60, 6) +
			Array.from({ length: 4 }, (_, i) => {
				const y = 28 + i * 16;
				return (
					`<line x1="14" y1="${y + 13}" x2="146" y2="${y + 13}" stroke="${INK}" stroke-opacity="0.35"/>` +
					rect(14, y + 3, 80 - i * 8, 3.5, 0.7, 1) +
					`<path d="M140 ${y + 4.5}h6M143 ${y + 1.5}v6" stroke="${INK}" stroke-opacity="0.85" stroke-width="1.4"/>`
				);
			}).join('')
	),
	contact: svg(
		rect(84, 10, 66, 80, 0.25, 4) +
			`<path d="M84 40l30 14 36-20M110 10l-6 80" stroke="${INK}" stroke-opacity="0.35" fill="none"/>` +
			`<path d="M117 34a7 7 0 0 1 14 0c0 6-7 12-7 12s-7-6-7-12z" fill="${INK}" fill-opacity="0.9"/>` +
			heading(10, 14, 54, 6) +
			lines(10, 28, 60, 2) +
			Array.from(
				{ length: 3 },
				(_, i) => rect(10, 48 + i * 8, 28, 3, 0.5, 1) + rect(52, 48 + i * 8, 20, 3, 0.7, 1)
			).join('')
	),
	cta: svg(
		rect(10, 18, 140, 64, 0.75, 6) +
			`<rect x="34" y="34" width="92" height="7" rx="1.5" fill="#fff" fill-opacity="0.9"/><rect x="48" y="47" width="64" height="3" rx="1" fill="#fff" fill-opacity="0.6"/><rect x="62" y="58" width="36" height="10" rx="5" fill="#fff" fill-opacity="0.95"/>`
	),
	formBlock: svg(
		heading(30, 10, 60, 6) +
			lines(30, 20, 80, 1) +
			cols(
				2,
				30,
				100,
				6,
				(x) => rect(x, 30, colW(2, 100, 6), 2.5, 0.5, 1) + frame(x, 35, colW(2, 100, 6), 11, 2, 0.6)
			) +
			rect(30, 52, 22, 2.5, 0.5, 1) +
			frame(30, 57, 100, 18, 2, 0.6) +
			button(30, 81, 30)
	),
	postsBlock: svg(
		heading(12, 10, 50, 6) +
			rect(122, 11, 26, 4, 0.5, 2) +
			cols(3, 12, 136, 8, (x) => {
				const w = colW(3, 136, 8);
				return (
					photo(x, 24, w, 30) +
					rect(x, 60, w * 0.4, 2.5, 0.5, 1) +
					rect(x, 66, w * 0.9, 4, 0.8, 1) +
					rect(x, 73, w * 0.7, 4, 0.8, 1) +
					lines(x, 82, w, 2, 5)
				);
			})
	),
	// Projects: big covers, each with a client line and a title under it.
	projectsBlock: svg(
		heading(12, 10, 50, 6) +
			cols(2, 12, 136, 10, (x) => {
				const w = colW(2, 136, 10);
				return (
					photo(x, 22, w, 44) +
					rect(x, 72, w * 0.35, 2.5, 0.5, 1) +
					rect(x, 78, w * 0.8, 4.5, 0.85, 1)
				);
			})
	),
	richText: svg(heading(24, 14, 80, 7) + lines(24, 30, 112, 4) + lines(24, 58, 112, 4)),
	composition: svg(
		`<rect x="8.5" y="8.5" width="143" height="83" rx="5" fill="none" stroke="${INK}" stroke-opacity="0.7" stroke-dasharray="4 3"/>` +
			frame(16, 16, 62, 68, 3, 0.5) +
			heading(22, 24, 44, 5) +
			lines(22, 36, 48, 3) +
			photo(84, 16, 60, 40) +
			frame(84, 62, 28, 22, 3, 0.5) +
			`<rect x="116" y="62" width="28" height="22" rx="3" fill="none" stroke="${INK}" stroke-opacity="0.6" stroke-dasharray="2 2"/><path d="M130 69v8M126 73h8" stroke="${INK}" stroke-opacity="0.9" stroke-width="1.4"/>`
	)
};

const NODES: Record<string, string> = {
	compStack: svg(
		Array.from(
			{ length: 3 },
			(_, i) => frame(40, 12 + i * 26, 80, 22, 3, 0.6) + lines(46, 20 + i * 26, 50, 1, 0, 0.5)
		).join('')
	),
	compGrid: svg(
		cols(
			3,
			14,
			132,
			8,
			(x) => frame(x, 12, colW(3, 132, 8), 36, 3, 0.6) + frame(x, 54, colW(3, 132, 8), 36, 3, 0.6)
		)
	),
	compBox: svg(
		rect(26, 14, 108, 72, 0.15, 6) +
			frame(26, 14, 108, 72, 6, 0.7) +
			heading(38, 28, 50, 6) +
			lines(38, 42, 80, 3) +
			button(38, 66)
	),
	compTabs: svg(
		rect(14, 14, 36, 10, 0.75, 3) +
			rect(54, 16, 28, 6, 0.35, 2) +
			rect(86, 16, 28, 6, 0.35, 2) +
			`<line x1="14" y1="28" x2="146" y2="28" stroke="${INK}" stroke-opacity="0.4"/>` +
			photo(14, 36, 58, 50) +
			heading(80, 40, 52, 6) +
			lines(80, 54, 64, 4)
	),
	compAccordion: svg(
		frame(20, 12, 120, 44, 3, 0.7) +
			rect(28, 20, 60, 4, 0.8, 1) +
			`<path d="M126 24l4-4 4 4" stroke="${INK}" stroke-opacity="0.9" fill="none" stroke-width="1.4"/>` +
			lines(28, 32, 96, 3) +
			[62, 78]
				.map(
					(y) =>
						frame(20, y, 120, 12, 3, 0.5) +
						rect(28, y + 4.5, 50, 3, 0.6, 1) +
						`<path d="M126 ${y + 4.5}l4 4 4-4" stroke="${INK}" stroke-opacity="0.8" fill="none" stroke-width="1.4"/>`
				)
				.join('')
	),
	compMarquee: svg(
		`<path d="M20 50h120M128 44l8 6-8 6" stroke="${INK}" stroke-opacity="0.35" fill="none" stroke-width="1.2"/>` +
			rect(-6, 34, 36, 32, 0.55, 4) +
			rect(36, 34, 36, 32, 0.75, 4) +
			rect(78, 34, 36, 32, 0.55, 4) +
			rect(120, 34, 36, 32, 0.75, 4)
	),
	compCarousel: svg(
		photo(-20, 16, 48, 60) +
			photo(34, 16, 48, 60) +
			photo(88, 16, 48, 60) +
			photo(142, 16, 48, 60) +
			dot(66, 88, 2.5, 0.85) +
			dot(76, 88, 2.5, 0.35) +
			dot(86, 88, 2.5, 0.35) +
			dot(96, 88, 2.5, 0.35)
	),
	compLabel: svg(
		rect(44, 40, 72, 14, 0.18, 7) + rect(54, 45, 52, 4, 0.8, 1.5) + heading(30, 64, 100, 6)
	),
	compHeading: svg(heading(18, 32, 124, 14) + heading(18, 52, 84, 14)),
	compText: svg(lines(20, 28, 120, 6, 7)),
	compImage: svg(photo(24, 12, 112, 76)),
	compPosts: svg(
		cols(
			3,
			14,
			132,
			8,
			(x) =>
				photo(x, 18, colW(3, 132, 8), 34) +
				rect(x, 58, colW(3, 132, 8) - 6, 4, 0.8, 1) +
				rect(x, 66, colW(3, 132, 8) - 14, 3, 0.35, 1)
		)
	),
	compIcon: svg(
		rect(60, 30, 40, 40, 0.18, 10) +
			`<path d="M80 38l3.5 8.5 9 .7-6.9 5.9 2.1 8.9L80 57.3l-7.7 4.7 2.1-8.9-6.9-5.9 9-.7z" fill="${INK}" fill-opacity="0.8"/>`
	),
	compDivider: svg(
		lines(20, 34, 120, 2, 6, 0.3) + rect(20, 49, 120, 2, 0.8, 1) + lines(20, 60, 120, 2, 6, 0.3)
	),
	compTable: svg(
		rect(20, 20, 120, 12, 0.7, 2) +
			[0, 1, 2, 3].map((i) => rect(20, 36 + i * 12, 120, 9, i % 2 ? 0.12 : 0.28, 1)).join('')
	),
	compForm: svg(
		rect(30, 20, 100, 12, 0.25, 3) +
			rect(30, 38, 100, 12, 0.25, 3) +
			rect(30, 56, 100, 18, 0.25, 3) +
			button(30, 80, 36)
	),
	compMap: svg(
		rect(18, 14, 124, 72, 0.18, 4) +
			`<path d="M18 60l40-18 30 22 54-28" stroke="${INK}" stroke-opacity="0.35" fill="none" stroke-width="3"/><path d="M80 30a10 10 0 0 1 10 10c0 8-10 18-10 18s-10-10-10-18a10 10 0 0 1 10-10z" fill="${INK}" fill-opacity="0.8"/>`
	),
	compVideo: svg(
		rect(24, 12, 112, 76, 0.7, 4) + `<path d="M72 36v28l24-14z" fill="#fff" fill-opacity="0.9"/>`
	),
	compEmbed: svg(
		frame(24, 12, 112, 76) +
			rect(24, 12, 112, 10, 0.25, 3) +
			`<path d="M74 42v20l17-10z" fill="${INK}" fill-opacity="0.7"/>`
	),
	compButtons: svg(button(36, 46, 42) + button(84, 46, 40, false)),
	compList: svg(
		Array.from(
			{ length: 4 },
			(_, i) =>
				dot(32, 26 + i * 15, 3, 0.85) + rect(42, 24.5 + i * 15, 80 - (i % 2) * 22, 3.5, 0.5, 1)
		).join('')
	),
	compStat: svg(heading(46, 28, 68, 22) + lines(46, 60, 68, 2)),
	compQuote: svg(
		`<text x="22" y="50" font-size="48" font-family="Georgia,serif" fill="${INK}" fill-opacity="0.75">“</text>` +
			lines(46, 30, 92, 3, 8, 0.6) +
			dot(52, 70, 5, 0.5) +
			rect(61, 68, 40, 3.5, 0.7, 1)
	),
	compRating: svg(
		[0, 1, 2, 3, 4].map((i) => star(48 + i * 16, 42, 7)).join('') + rect(48, 60, 64, 3.5, 0.5, 1)
	),
	compShape: svg(
		`<circle cx="62" cy="54" r="28" fill="${INK}" fill-opacity="0.55"/><rect x="78" y="22" width="48" height="48" rx="6" fill="${INK}" fill-opacity="0.8" transform="rotate(12 102 46)"/>`
	),
	compLogos: svg(cols(4, 14, 132, 10, (x) => rect(x, 44, colW(4, 132, 10), 12, 0.55, 3))),
	compCode: svg(
		rect(18, 16, 124, 68, 0.75, 5) +
			[0, 1, 2, 3]
				.map(
					(i) =>
						`<rect x="${28 + (i % 2) * 8}" y="${28 + i * 12}" width="${70 - i * 9}" height="3.5" rx="1" fill="#fff" fill-opacity="${0.5 + (i % 2) * 0.3}"/>`
				)
				.join('')
	),
	compSpace: svg(
		`<path d="M80 22v56M74 28l6-6 6 6M74 72l6 6 6-6" stroke="${INK}" stroke-opacity="0.85" fill="none" stroke-width="1.4"/>` +
			`<line x1="24" y1="16" x2="136" y2="16" stroke="${INK}" stroke-opacity="0.45" stroke-dasharray="3 3"/><line x1="24" y1="84" x2="136" y2="84" stroke="${INK}" stroke-opacity="0.45" stroke-dasharray="3 3"/>`
	)
};

/** For an `insertMenu` grid view: a block's thumbnail, by type name. */
// Our own plans are a Pricing block.
export const blockPreview = (typeName: string): string | undefined =>
	BLOCKS[typeName === 'aphexPlans' ? 'pricing' : typeName];
/** For an `insertMenu` grid view: a layout part's thumbnail, by type name. */
export const nodePreview = (typeName: string): string | undefined => NODES[typeName];
