<script lang="ts">
	import { Image, type ImageValue } from '@aphexcms/cms-core/image';
	import PhosphorIcon from '@aphexcms/plugin-phosphor-icons/icon';
	import { isDrawableIcon } from '@aphexcms/plugin-phosphor-icons/value';
	import { hasImage } from '$lib/site/images';

	/**
	 * An item's icon: the owner's own icon image when there is one, else its
	 * Phosphor icon, else its emoji, else nothing. An uploaded icon is drawn as it
	 * is, with no tile behind it (it brings its own colours); an icon or an emoji
	 * sits on the accent tile, an icon drawn in the accent. `plain` drops the
	 * tile: the icon alone, larger, in the accent.
	 */
	let {
		symbol,
		emoji,
		image,
		size = '3rem',
		plain = true,
		class: className = ''
	}: {
		symbol?: unknown;
		emoji?: string | null;
		image?: ImageValue | null;
		/** The icon's box; an uploaded icon fits inside it. */
		size?: string;
		/** No tile behind an icon or emoji. */
		plain?: boolean;
		class?: string;
	} = $props();
</script>

{#if image && hasImage(image)}
	<span class="s-icon own {className}" style:--icon-size={size} aria-hidden="true">
		<Image value={image} alt="" sizes={`calc(${size} * 2)`} />
	</span>
{:else if isDrawableIcon(symbol)}
	<span class="s-icon symbol {className}" class:plain style:--icon-size={size} aria-hidden="true">
		<PhosphorIcon value={symbol} />
	</span>
{:else if emoji}
	<span class="s-icon {className}" class:plain style:--icon-size={size} aria-hidden="true"
		>{emoji}</span
	>
{/if}

<style>
	.s-icon {
		width: var(--icon-size);
		height: var(--icon-size);
		flex: none;
	}
	.symbol {
		color: var(--accent-ink);
	}
	/* Scales with the tile, like an emoji with its font size would not. */
	.symbol :global(svg) {
		width: 55%;
		height: 55%;
	}
	/* No tile: the drawing fills the tile's box, on the text's left edge. */
	.plain {
		place-items: center start;
		background: none;
		border-radius: 0;
	}
	.symbol.plain :global(svg) {
		width: 80%;
		height: 80%;
	}
	.own {
		background: none;
		border-radius: 0;
	}
	.own :global(img) {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
</style>
