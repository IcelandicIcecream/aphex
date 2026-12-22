<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import { useSite } from '$lib/site/context';
	import type { DividerBlock } from '$lib/site/types';

	/**
	 * A strip in the seam between two sections (it takes the tone above it,
	 * src/lib/site/tones.ts). A ribbon is a band of words in the chosen colour,
	 * set in the heading face, the words parted by a star; the ticker moves it
	 * sideways, still under reduced motion or a still look. The ornament and the
	 * patterns are drawn in CSS, so they follow the brand's colours on any tone.
	 */
	let { block, index }: { block: DividerBlock; index: number } = $props();
	const edit = useEdit();
	const site = useSite();
	const variant = $derived(block.variant ?? 'ribbon');
	const words = $derived((block.words ?? []).filter((word) => word?.trim()));
	const colour = $derived(block.colour ?? 'accent');
	const ribbon = $derived(variant === 'ribbon' || variant === 'ticker');
	const GLYPHS: Record<string, string> = { star: '✦', diamond: '◆', leaf: '❦', rule: '' };
	const glyph = $derived(GLYPHS[block.ornament ?? 'star'] ?? '✦');
	// Enough copies to fill a wide screen at any word count, then the loop's twin.
	const moving = $derived(variant === 'ticker');
	const repeat = $derived(moving ? Math.max(2, Math.ceil(8 / Math.max(1, words.length))) : 1);
	const seconds = $derived(Math.max(18, words.length * repeat * 3));
</script>

{#snippet run(hidden: boolean)}
	<ul class="run" aria-hidden={hidden || undefined} inert={hidden || undefined}>
		{#each Array(repeat) as _, r (r)}
			{#each words as word, w (`${r}-${w}`)}
				<li>{word}</li>
			{/each}
		{/each}
	</ul>
{/snippet}

<div
	id={block.anchor || undefined}
	class="divider divider--{variant} on-{colour}"
	data-block={index}
	role={ribbon && words.length ? undefined : 'presentation'}
	{...edit.block(`[${index}]`)}
>
	{#if ribbon && words.length}
		<div class="band" class:moving style:--seconds="{seconds}s">
			<div class="track">
				{@render run(false)}
				{#if moving}{@render run(true)}{/if}
			</div>
		</div>
	{:else if variant === 'ornament'}
		<div class="s-container ornament" aria-hidden="true">
			<span class="rule"></span>
			{#if glyph}<span class="glyph">{glyph}</span>{/if}
			<span class="rule"></span>
		</div>
	{:else if !ribbon}
		<div class="pattern" aria-hidden="true"></div>
	{:else if site.preview}
		<p class="s-container s-muted empty">Add a few words for the ribbon.</p>
	{/if}
</div>

<style>
	.divider {
		--strip: var(--accent);
		--strip-ink: var(--on-accent);
		overflow: hidden;
	}
	.on-accent2 {
		--strip: var(--accent2, var(--accent));
		--strip-ink: var(--on-accent2, var(--on-accent));
	}
	.on-ink {
		--strip: var(--ink);
		--strip-ink: var(--bg);
	}

	/* The ribbon: one line of words in the heading face, parted by a star. */
	.band {
		background: var(--strip);
		color: var(--strip-ink);
		padding-block: clamp(0.7rem, 1.6vw, 1.1rem);
	}
	.track {
		display: flex;
		width: max-content;
	}
	/* Still: the words once, centred, wrapping onto a second line on a phone. */
	.band:not(.moving) .track {
		width: auto;
		justify-content: center;
		padding-inline: var(--gutter, 1rem);
	}
	.band:not(.moving) .run {
		flex-shrink: 1;
		min-width: 0;
		flex-wrap: wrap;
		justify-content: center;
		row-gap: 0.35rem;
	}
	.band:not(.moving) .run li:last-child::after {
		content: none;
	}
	.run {
		display: flex;
		flex-shrink: 0;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.run li {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		text-transform: var(--heading-transform, none);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		font-size: var(--step-2);
		line-height: 1.1;
		white-space: nowrap;
		display: flex;
		align-items: center;
	}
	.run li::after {
		content: '✦';
		font-size: 0.6em;
		margin-inline: clamp(0.9rem, 2vw, 1.6rem);
	}
	@media (prefers-reduced-motion: no-preference) {
		.moving .track {
			animation: divider-slide var(--seconds, 30s) linear infinite;
		}
		.moving:hover .track {
			animation-play-state: paused;
		}
	}
	@keyframes divider-slide {
		to {
			translate: -50% 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.moving .run[aria-hidden] {
			display: none;
		}
	}
	:global(.aphex-site[data-motion='none']) .moving .track {
		animation: none;
	}
	:global(.aphex-site[data-motion='none']) .moving .run[aria-hidden] {
		display: none;
	}

	/* The ornament: a hairline either side of one glyph. */
	.ornament {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		padding-block: calc(1.5rem * var(--space));
		color: var(--strip);
	}
	.on-accent .ornament {
		color: var(--accent-text, var(--accent));
	}
	.rule {
		flex: 1;
		height: 1px;
		background: currentColor;
		opacity: 0.6;
	}
	.glyph {
		font-size: var(--step-1);
		line-height: 1;
	}

	/* Patterns: printed strips, drawn with gradients in the strip colour. */
	.pattern {
		height: clamp(1.5rem, 3vw, 2.25rem);
	}
	.divider--checks .pattern {
		--cell: clamp(0.75rem, 1.5vw, 1.125rem);
		height: calc(var(--cell) * 2);
		background: conic-gradient(
				var(--strip) 25%,
				transparent 0 50%,
				var(--strip) 0 75%,
				transparent 0
			)
			0 0 / calc(var(--cell) * 2) calc(var(--cell) * 2);
	}
	.divider--scallop .pattern {
		--r: clamp(0.9rem, 1.8vw, 1.4rem);
		height: var(--r);
		background: radial-gradient(
				circle at 50% 0,
				var(--strip) calc(var(--r) - 0.5px),
				transparent var(--r)
			)
			0 0 / calc(var(--r) * 2) var(--r) repeat-x;
	}
	.divider--stripes .pattern {
		background: repeating-linear-gradient(-45deg, var(--strip) 0 0.6rem, transparent 0.6rem 1.2rem);
	}
	.empty {
		padding-block: 1rem;
		text-align: center;
	}
</style>
