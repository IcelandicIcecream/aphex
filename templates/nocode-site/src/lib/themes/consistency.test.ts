import { describe, expect, it } from 'vitest';
import { schemaTypes } from '$lib/schemaTypes';
import { blocks } from '$lib/schemaTypes/blocks';
import siteCss from './site.css?raw';

/**
 * The block system's promises, checked on every block, so a new block or a
 * quick fix can't quietly drift from them. Each exception says why it is one.
 *
 * 1. Every section has the shared section settings: Tone, Space and width, Anchor, Hide on phones.
 * 2. A section with a heading has the heading layout and size (`head`), and draws
 *    its heading through SectionHead (or `headClass`), so the owner's choice is kept.
 * 3. Type comes from the scale in site.css (`--step-*`), never a size of its own.
 * 4. A block that draws a picture makes it clickable in the preview.
 * 5. A block offers a few different ideas, not many near-twins: a layout drawn two
 *    ways is one layout with an option (site/legacy-layouts.ts), and each is shown as a
 *    picture (schemaTypes/pictures/layouts.ts).
 */

type Field = { name: string; list?: unknown[]; options?: { layout?: string } };
type Section = { name: string; fields: Field[] };
type Declared = { name?: string; type?: string; fields?: Field[] };

const FEATURE_SECTIONS = ['menuBlock', 'projectsBlock', 'bookingBlock', 'aphexPlans'];
// The page's own blocks name themselves by `type`; the registered ones by `name`.
const sections: Section[] = [
	...(blocks as Declared[]),
	...(schemaTypes as Declared[]).filter((type) => FEATURE_SECTIONS.includes(type.name ?? ''))
]
	.filter((type) => Array.isArray(type.fields))
	.map((type) => ({ name: (type.name ?? type.type)!, fields: type.fields! }));
const has = (section: Section, name: string) => section.fields.some((field) => field.name === name);

const sources = import.meta.glob('./base/**/*.svelte', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;
const blockSource = (file: string) => sources[`./base/blocks/${file}.svelte`];

/** Block type → its base component file. */
const COMPONENT: Record<string, string> = {
	hero: 'Hero',
	features: 'Features',
	mediaText: 'MediaText',
	stats: 'Stats',
	logos: 'Logos',
	testimonials: 'Testimonials',
	pricing: 'Pricing',
	priceList: 'PriceList',
	menuBlock: 'MenuBlock',
	aphexPlans: 'AphexPlans',
	steps: 'Steps',
	team: 'Team',
	gallery: 'Gallery',
	embed: 'Embed',
	faq: 'Faq',
	contact: 'Contact',
	cta: 'Cta',
	formBlock: 'FormSection',
	postsBlock: 'Posts',
	projectsBlock: 'Projects',
	richText: 'RichTextBlock',
	composition: 'Composition',
	divider: 'Divider',
	locations: 'Locations',
	bookingBlock: 'Booking'
};

/** Sections without a tone, and why. */
const NO_TONE: Record<string, string> = {
	divider: 'it sits between two sections and takes the ground of the one above'
};

/** Sections with a heading but their own heading system, and why. */
const OWN_HEADING: Record<string, string> = {
	hero: 'the page title: each hero layout places and sizes it, from the same scale',
	aphexPlans: 'drawn by the Pricing block, which uses SectionHead'
};

describe('every section', () => {
	it('is drawn by a base component', () => {
		const missing = sections
			.filter((section) => !blockSource(COMPONENT[section.name] ?? ''))
			.map((section) => section.name);
		expect(missing).toEqual([]);
	});

	it('has Tone, Space and width, Anchor, and Hide on phones', () => {
		const missing = sections.flatMap((section) =>
			['tone', 'spacing', 'anchor', 'hideOnPhones']
				.filter((name) => !has(section, name) && !(name === 'tone' && NO_TONE[section.name]))
				.map((name) => `${section.name}.${name}`)
		);
		expect(missing).toEqual([]);
	});

	it('with a heading, lets the owner choose its layout and size', () => {
		const missing = sections.filter(
			(section) => has(section, 'heading') && !has(section, 'head') && !OWN_HEADING[section.name]
		);
		expect(missing.map((section) => section.name)).toEqual([]);
	});

	it('with a heading, draws it through SectionHead', () => {
		const own = sections.filter((section) => {
			if (!has(section, 'heading') || OWN_HEADING[section.name]) return false;
			const source = blockSource(COMPONENT[section.name]);
			return !/<SectionHead\b|headClass\(/.test(source);
		});
		expect(own.map((section) => section.name)).toEqual([]);
	});

	it('offers at most nine layouts', () => {
		const MOST = 9;
		const many = sections
			.map((section) => ({
				name: section.name,
				layouts: section.fields.find((field) => field.name === 'variant')?.list?.length ?? 0
			}))
			.filter((section) => section.layouts > MOST);
		expect(many).toEqual([]);
	});

	it('shows each layout as a picture to pick from', () => {
		const unpictured = sections.flatMap((section) => {
			const field = section.fields.find((each) => each.name === 'variant');
			if (!field) return [];
			if (field.options?.layout !== 'cards') return [section.name];
			return (field.list as { value: string; icon?: unknown }[])
				.filter((option) => !option.icon)
				.map((option) => `${section.name}.${option.value}`);
		});
		expect(unpictured).toEqual([]);
	});

	it('that draws a picture makes it clickable in the preview', () => {
		// Projects and Posts draw other documents' pictures: those open their own document.
		const linked = ['Projects', 'Posts'];
		const unclickable = Object.values(COMPONENT).filter((file) => {
			const source = blockSource(file);
			return (
				!linked.includes(file) &&
				/<(Art|img|video)\b/.test(source) &&
				!/edit\.block\(|ve\.edit\(/.test(source)
			);
		});
		expect(unclickable).toEqual([]);
	});
});

describe('type', () => {
	/**
	 * Allowed: a step of the scale (also inside min(), to fit a container), sizes
	 * relative to the parent (em, %, inherit), text fitted to its box (--fit), or
	 * a line marked `off-scale:` with its reason just above.
	 */
	const onScale = (value: string) =>
		/var\(--step-/.test(value) ||
		/^(inherit|[\d.]+(em|%))$/.test(value) ||
		/var\(--fit\)/.test(value) ||
		value === 'var(--text-size, 1.0625rem)';

	const offScale = (file: string, css: string) => {
		const found: string[] = [];
		const rule = /(?<![\w:-])font-size:\s*([^;{}]+);/g;
		for (const match of css.matchAll(rule)) {
			const value = match[1].replace(/\s+/g, ' ').trim();
			if (onScale(value)) continue;
			const before = css.slice(Math.max(0, match.index - 200), match.index);
			if (/off-scale:[^\n]*\n\s*$/.test(before)) continue;
			found.push(`${file}: ${value}`);
		}
		return found;
	};

	it('comes from the scale in every theme component', () => {
		const found = Object.entries(sources).flatMap(([file, source]) => offScale(file, source));
		expect(found).toEqual([]);
	});

	it('comes from the scale in site.css', () => {
		expect(offScale('site.css', siteCss)).toEqual([]);
	});
});
