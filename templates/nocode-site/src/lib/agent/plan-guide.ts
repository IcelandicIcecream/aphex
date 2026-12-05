import type { McpInstructionsContext } from '@aphexcms/cms-core/server';

/**
 * The "plan" guide: what the agent decides before it writes a block. The shapes are
 * dealt per site, so two sites in one trade don't start from the same page: the order
 * depends on the organization, and stays the same for it.
 */

export interface PageShape {
	id: string;
	/** Who it fits, by what the business is. */
	fits: string;
	/** What the page is built round. */
	idea: string;
	/** What carries it, in order, in blocks the "pages" guide describes. */
	order: string;
}

export const PAGE_SHAPES: PageShape[] = [
	{
		id: 'room',
		fits: 'a place people visit, with strong photos of it',
		idea: 'You are already inside. The place itself carries the page, large.',
		order:
			'hero fullBleed, or split with hang; one mediaText bleed telling one true story; what they offer (priceList, features); a gallery in frames (collage, rows) of details, not the room again; contact.'
	},
	{
		id: 'list',
		fits: 'a price list or a range is why people come',
		idea: 'The list is the page. It comes second, set large, and everything else is a margin note to it.',
		order:
			'a short hero (poster, columns, or stream with cards); the list itself (priceList split, table or centred); one photo band (mediaText bleed or cta split); locations or contact.'
	},
	{
		id: 'proof-first',
		fits: 'trades and services people are nervous about hiring, with real results to show',
		idea: 'The result before the claim: what the job looked like after, then who did it.',
		order:
			'hero split with the owner or the work, its first button a phone call; gallery beforeAfter, or stats panel with true figures; features reveal widen, reveal or alternating for the services; steps for how a job goes; faq twoColumns; contact with a form.'
	},
	{
		id: 'people',
		fits: 'people choose who they see: salons, clinics, studios, advisers',
		idea: 'Faces, names and what each is for. The business is its people.',
		order:
			'hero split or overlay with the team at work; team list with bios; priceList with durations; a testimonials spotlight, if they have one real quote; faq below; contact.'
	},
	{
		id: 'work',
		fits: 'the work sells itself: studios, photographers, makers, builders, designers',
		idea: 'Almost no words before the work.',
		order:
			'hero columns or wordmark; or a gallery slideshow straight after a centered hero with no photo; one paragraph on how they work (mediaText or richText narrow); priceList centred or steps for how to start; cta.'
	},
	{
		id: 'one-question',
		fits: 'a business with one thing customers must understand: software, a new service, a specialist',
		idea: 'One question in the customer’s words, answered by showing the thing.',
		order:
			'hero centered with the product hanging into the next section (hang l); features alternating, or a custom section, showing it being used; what people do today beside what this does (a custom section with compTable); pricing; faq beside; cta banner.'
	},
	{
		id: 'letter',
		fits: 'a founder, a family business or a small maker with a real story',
		idea: 'A letter from the owner. Their voice carries it and the photos illustrate it.',
		order:
			'hero centered with no photo, or poster, with one true line; mediaText column then bleed, each one moment of the story; what they make (features tiles or strip, gallery); a testimonials spotlight or nothing; contact.'
	},
	{
		id: 'day',
		fits: 'something happens in an order: a class timetable, a day at the place, a tasting, a job, an event',
		idea: 'The page follows time, first thing to last.',
		order:
			'hero overlay with a time or a date in it; steps timeline, or a custom section with three times set huge; a different photo for each part (mediaText, gallery rows); prices; a form.'
	}
];

/** Steady per site, so reading the guide twice gives one answer. */
export function dealShapes(siteId: string): PageShape[] {
	const rank = (text: string) => {
		let hash = 2166136261;
		for (const char of text) hash = Math.imul(hash ^ (char.codePointAt(0) ?? 0), 16777619);
		hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
		return (hash ^ (hash >>> 13)) >>> 0;
	};
	return [...PAGE_SHAPES].sort((a, b) => rank(`${siteId}:${a.id}`) - rank(`${siteId}:${b.id}`));
}

export function planGuide({ organization }: Pick<McpInstructionsContext, 'organization'>): string {
	return `Decide the page before you write a block. Pages built a section at a time come out as the same template every time. Do these five steps in order, in your own notes, before the first create or update.

## 1. Facts

List what the owner, their website and their photos really give you, word for word where you can:
- what it is, in one plain sentence with no adjective
- who it's for, and who it isn't
- what those people do today instead
- the one thing true here and not at the competitor down the road, and what proves it
- customers' own words (reviews, messages)
- numbers, each with where it came from
- people, by name
- odd true details: a ritual, an object, a house word, how it started
- a limit: what they don't do, when they're closed
- the one action a visitor should take

An empty line stays empty. It means a smaller section, or no section, never an invention. If the first five are nearly empty, ask the owner before building: what made your last customer choose you, what do people ask most, and what is something odd and true about how you work? A page can only be as particular as this list.

## 2. One idea

Write one sentence a competitor couldn't use. Everything on the page serves it. "A bakery that sells one loaf a day until it's gone" is an idea. "Quality baking with passion" isn't.

## 3. A shape

Choose the first shape below that fits the facts and the photos; pass over those that don't. Use only the blocks and features this site has. Change it for this business: a shape is where you start, and the owner's material decides.

${dealShapes(organization.id)
	.map((shape) => `- ${shape.id} (fits ${shape.fits}): ${shape.idea}\n  ${shape.order}`)
	.join('\n')}

## 4. A direction for the look

In three lines, from their logo, photos and place: the mood (three plain words that wouldn't fit a competitor), the type (what on their sign, menu or packaging it should feel like) and the colour (which one leads, and where it's used big once). When the owner asked for their site to be made or redone, set siteSettings' look to match (get_schema shows its fields). Otherwise leave the site-wide look alone and let the direction guide your choices of layout, tone and photo.

Give each photo one place before you build: the strongest in the hero, the second in the signature moment. Fewer good photos mean fewer sections.

## 5. The plan, one line a section

For each section: its one idea | block and layout | what is seen (which photo, product screen, figure) | how it differs from the one above. Mark one line SIGNATURE: the section people remember, usually a photo used big, huge type, a hang, or a custom section.

Read it back and change it until:
- the headings alone, read down, tell this business's story
- no line could move to a competitor's page unchanged
- no two neighbours share a block, alignment and density, and at most two sections are heading-over-grid
- every section has true material, and five full sections beat eight thin ones
- the order is not simply hero, features, testimonials, faq, cta
- proof comes by the third section, and the main action is the same words in hero and close

Write the words next ("copywriting"), then build. When the owner asked for a whole site, tell them the idea and the direction in two sentences and carry on; don't wait unless they ask you to.`;
}
