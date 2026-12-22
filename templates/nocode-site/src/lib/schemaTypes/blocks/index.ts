import type { TypeReference } from '@aphexcms/cms-core';
import { hero, features, stats, logos, steps, cta } from './marketing';
import { richText, mediaText, gallery, embed, faq } from './content';
import { testimonials, team, pricing, priceList, contact, formBlock } from './business';
import { composition } from './composition';
import { postsBlock } from './posts';
import { divider, locations } from './place';
import { blockPreview, withSectionFieldsets } from './shared';
import { STARTING_VALUES } from './starting-values';

/**
 * The block vocabulary: everything a page can be built from, in the order the
 * “add block” menu shows them. Checked against real sites (a SaaS homepage and
 * pricing page, a trades platform, café/salon/clinic patterns): see
 * docs/BLOCKS.md for the section-by-section mapping.
 */
export const blocks: TypeReference[] = (
	[
		hero,
		features,
		mediaText,
		stats,
		logos,
		testimonials,
		pricing,
		priceList,
		steps,
		team,
		gallery,
		embed,
		faq,
		contact,
		locations,
		cta,
		formBlock,
		postsBlock,
		richText,
		divider,
		composition
	] as TypeReference[]
).map((type) =>
	withSectionFieldsets(
		blockPreview(
			STARTING_VALUES[type.type] ? { ...type, initialValue: STARTING_VALUES[type.type] } : type
		)
	)
);
