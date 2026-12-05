/**
 * How a section's heading sits and how big it is: one rule for every block.
 *
 * The owner's choice (the block's `head` group) wins whenever the block's layout
 * can draw it. A layout says which arrangements it has room for (`allow`) and
 * what Automatic means for it (`fallback`, else the brand's `heads` token). A
 * choice the layout can't draw (a column beside the heading, in a card) falls
 * back to Left, never to something the owner didn't pick.
 */
export type HeadLayout = 'left' | 'center' | 'split' | 'side';
export type HeadSize = 'normal' | 'large' | 'display';
export type HeadValue = { layout?: string | null; size?: string | null } | null | undefined;

export const ALL_LAYOUTS: HeadLayout[] = ['left', 'center', 'split', 'side'];
/** Where the words sit in one column of their own (a card, beside a photo, a band). */
export const ONE_COLUMN: HeadLayout[] = ['left', 'center'];

export interface HeadOptions {
	/** What Automatic means here. Else the brand's. */
	fallback?: HeadLayout;
	/** The arrangements this layout can draw. Else all of them. */
	allow?: HeadLayout[];
}

export function resolveHead(
	head: HeadValue,
	brand: string,
	{ fallback, allow = ALL_LAYOUTS }: HeadOptions = {}
): { layout: HeadLayout; size: HeadSize } {
	const own = head?.layout;
	const auto = (fallback ?? brand) as HeadLayout;
	let layout: HeadLayout = own && own !== 'auto' ? (own as HeadLayout) : auto;
	if (!allow.includes(layout)) layout = allow.includes(auto) ? auto : 'left';
	const size = head?.size === 'large' || head?.size === 'display' ? head.size : 'normal';
	return { layout, size };
}

/**
 * The classes for a column whose whole contents follow the heading (its intro,
 * text, buttons): `s-headed`, plus `s-center` and a size. site.css styles them
 * the same as SectionHead's own header.
 */
export function headClass({ layout, size }: { layout: HeadLayout; size: HeadSize }): string {
	return [
		's-headed',
		layout === 'center' ? 's-center' : 's-left',
		size !== 'normal' ? `s-${size}` : ''
	]
		.filter(Boolean)
		.join(' ');
}
