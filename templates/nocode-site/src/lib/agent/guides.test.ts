import { describe, expect, it } from 'vitest';
import { blocks } from '../schemaTypes/blocks';
import { siteGuides } from './guides';
import { PAGE_SHAPES, dealShapes, planGuide } from './plan-guide';
import { siteInstructions } from './instructions';

const blockNames = blocks.map((block) => ('name' in block && block.name ? block.name : block.type));
const pagesGuide = siteGuides.find((guide) => guide.name === 'pages')?.content;
const pages = typeof pagesGuide === 'string' ? pagesGuide : '';

describe("the agent's guide matches the blocks", () => {
	it('describes every block in the pages guide', () => {
		const described = [...pages.matchAll(/^- (\w+):/gm)].map((m) => m[1]);
		expect(described.sort()).toEqual([...blockNames].sort());
	});

	it('lists every block in the instructions', () => {
		const text = siteInstructions({ capabilities: new Set<string>() } as never);
		const listed = /^- The blocks: (.*)\.$/m.exec(text)?.[1].split(', ') ?? [];
		expect(listed.sort()).toEqual(blockNames.filter((name) => name !== 'composition').sort());
	});
});

describe('page shapes', () => {
	it('deals every shape, in an order of its own for each site', () => {
		const order = (id: string) => dealShapes(id).map((shape) => shape.id);
		expect(order('site-a')).toEqual(order('site-a'));
		expect([...order('site-a')].sort()).toEqual(PAGE_SHAPES.map((shape) => shape.id).sort());
	});

	it('names only blocks and layouts the pages guide describes', () => {
		const lines = new Map([...pages.matchAll(/^- (\w+): (.*)$/gm)].map((m) => [m[1], m[2]]));
		for (const shape of PAGE_SHAPES) {
			for (const [, block, layout] of shape.order.matchAll(
				/\b(hero|mediaText|features|gallery|stats|team|testimonials|steps|faq|pricing|priceList|cta) ([a-z]+[A-Z]?\w*)/g
			)) {
				if (['at', 'for', 'with', 'telling', 'or', 'straight', 'in'].includes(layout)) continue;
				expect(lines.get(block), `${shape.id}: ${block} ${layout}`).toMatch(
					new RegExp(`\\b${layout}\\b`)
				);
			}
		}
	});

	it('stays short enough to read in full', () => {
		expect(planGuide({ organization: { id: 'x', name: 'X' } } as never).length).toBeLessThanOrEqual(
			8_000
		);
	});
});

/**
 * Guides are read whole whenever the agent opens one, so their length is paid for
 * in every conversation that needs them: the pages guide (every block and its
 * layouts) stays under ~4,000 tokens, the rest under ~1,500.
 */
describe('guide sizes', () => {
	const LIMITS: Record<string, number> = { pages: 16_000 };
	for (const guide of siteGuides) {
		if (typeof guide.content !== 'string') continue;
		const limit = LIMITS[guide.name] ?? 6_000;
		it(`keeps ${guide.name} under ${limit} characters`, () => {
			expect((guide.content as string).length).toBeLessThanOrEqual(limit);
		});
	}
});
