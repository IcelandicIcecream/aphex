import { stegaClean } from '@aphexcms/cms-core';

/**
 * Layouts that became another layout with an option, so a block offers a few
 * different ideas rather than many near-twins (docs/BLOCKS.md). Old layout ⇒ what
 * it is now. Pages saved before still draw: Blocks.svelte brings each block up to
 * date before its theme sees it. scripts/tidy-sections.mjs moves stored pages, from
 * a copy of this table (legacy-layouts.test.ts keeps the two the same).
 */
export const RENAMED_LAYOUTS: Record<string, Record<string, Record<string, string>>> = {
	hero: {
		parade: { variant: 'stream', movingStyle: 'cards' },
		scatter: { variant: 'overlay', wordStyle: 'big' },
		minimal: { variant: 'centered' }
	},
	faq: {
		accordion: { variant: 'beside', answers: 'open' },
		open: { variant: 'beside', answers: 'shown' },
		stacked: { variant: 'below', answers: 'open' },
		pairs: { variant: 'twoColumns', answers: 'open' },
		columns: { variant: 'twoColumns', answers: 'shown' }
	},
	features: {
		cards: { variant: 'grid', itemStyle: 'cards' },
		overlayTop: { variant: 'overlay', wordsAt: 'top' },
		panels: { variant: 'reveal', hoverStyle: 'widen' },
		index: { variant: 'list', listStyle: 'big' }
	},
	logos: {
		ticker: { variant: 'moving', rowCount: 'one' },
		rows: { variant: 'moving', rowCount: 'two' }
	},
	mediaText: {
		imageLeft: { variant: 'column', side: 'left' },
		imageRight: { variant: 'column', side: 'right' },
		bleedLeft: { variant: 'bleed', side: 'left' },
		bleedRight: { variant: 'bleed', side: 'right' }
	}
};

/** The block as it would be saved today. The same block when it's up to date. */
export function upToDate<T extends { _type?: string }>(block: T): T {
	const variant =
		'variant' in block ? stegaClean((block as { variant?: unknown }).variant) : undefined;
	const now =
		typeof variant === 'string' ? RENAMED_LAYOUTS[block._type ?? '']?.[variant] : undefined;
	return now ? { ...block, ...now } : block;
}
