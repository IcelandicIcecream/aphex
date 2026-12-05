<script lang="ts">
	import type { ImageValue } from '@aphexcms/cms-core/image';
	import { useSite } from './context';
	import type { Block } from './types';
	import { usePreview } from '@aphexcms/visual-editing';
	import { placeTones } from './tones';
	import { useEdit } from './edit';
	import { scopedCss } from './scoped-css';
	import { blockCssName } from './css-reference';
	import { stegaClean } from '@aphexcms/cms-core';
	import { blockComponent, themeComponents } from '$lib/themes/registry';
	import { ground } from '$lib/themes/base/layout/ground';
	import { spacingVars, type PageLayout, type SectionSpacing } from './spacing';
	import { upToDate } from './legacy-layouts';
	import Art from '$lib/themes/base/parts/Art.svelte';

	/**
	 * A page's blocks, each drawn by the site's theme (or Studio's, where it draws
	 * none), each on its tone (./tones.ts): the wrapper carries it, site.css remaps
	 * the colours inside. The wrapper also draws the block's own Style: a gradient
	 * from its tone to a brand colour, grain, a pattern, a photo, and its scoped CSS
	 * (./scoped-css.ts). A block whose feature the site lacks isn't drawn: it stays
	 * saved, but nobody could edit it.
	 */
	let { blocks: saved, layout }: { blocks: Block[]; layout?: PageLayout } = $props();
	// A block saved in a layout that has since merged into another is drawn as it is now.
	const blocks = $derived(saved.map(upToDate));
	const site = useSite();
	const theme = $derived(themeComponents(site.themeId));
	const placed = $derived(placeTones(blocks, site.look.rhythm));

	type Styled = { style?: Record<string, unknown> & { css?: unknown; image?: ImageValue } };
	const styleOf = (block: Block) => (block as Styled).style;
	/** The page's width and spacing with this section's own on top (./spacing.ts). */
	const spacingOf = (block: Block) =>
		spacingVars(stegaClean(layout), stegaClean((block as { spacing?: SectionSpacing }).spacing));
	/** The block's layout, for `[data-variant]` (site/css-reference.ts). */
	const variantOf = (block: Block) => {
		const variant = 'variant' in block ? stegaClean(block.variant) : undefined;
		return typeof variant === 'string' && variant.length > 0 ? variant : undefined;
	};

	// In preview, a click on a block's own space reveals its row in the list, to
	// reorder or remove it; a click on its text or pictures opens it there.
	const ve = usePreview();
	const edit = useEdit();
	const row = (index: number) =>
		ve.documentType === 'page' ? ve.edit({ field: 'blocks', arrayIndex: index }) : {};
</script>

{#each blocks as block, index (block._key ?? index)}
	{@const Component = blockComponent(theme, block._type)}
	{#if Component}
		{@const style = styleOf(block)}
		{@const g = ground(style, { frame: false })}
		{@const css = scopedCss(block._key, style?.css)}
		{#if css}{@html `<style>${css}</style>`}{/if}
		<div
			class="s-tone"
			data-tone={placed[index].tone}
			data-edge={placed[index].edge}
			data-css={css ? block._key : undefined}
			data-block-type={blockCssName(block._type)}
			data-variant={variantOf(block)}
			data-hide-phones={stegaClean((block as { hideOnPhones?: boolean }).hideOnPhones)
				? ''
				: undefined}
			style={[g.vars, spacingOf(block)].filter(Boolean).join('; ') || undefined}
			{...g.attrs}
			{...row(index)}
		>
			{#if g.photo}
				<Art
					image={style?.image}
					video={g.video}
					ratio="auto"
					sizes="100vw"
					class="s-ground-photo"
					shape="square"
					edit={edit.block(`[${index}].style.image`)}
				/>
				<div class="s-ground-scrim" aria-hidden="true"></div>
			{/if}
			<Component {block} {index} />
		</div>
	{/if}
{/each}
