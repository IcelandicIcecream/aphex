<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import { Image } from '@aphexcms/cms-core/image';
	import type { LogosBlock } from '$lib/site/types';
	import { safeHref } from '$lib/site/resolve';
	import { hasImage } from '$lib/site/images';
	import SectionHead from '../parts/SectionHead.svelte';
	import Drift from '../parts/Drift.svelte';

	/**
	 * Customers, partners or press, as the owner gives them. Logos keep their own
	 * colours. A row, a grid, or a ticker: the list twice over, sliding one copy's
	 * width and starting again, paused on hover and still for anyone who asks for
	 * less motion (then it wraps like the row). A stored "marquee" reads as the row.
	 */
	let { block, index }: { block: LogosBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const kicker = $derived(Boolean(block.heading && !block.eyebrow && !block.intro));
	const ticker = $derived(
		block.variant === 'moving' && block.rowCount !== 'two' && items.length > 1
	);
	// Two moving rows: the logos split between two rows drifting opposite ways (one row under six).
	const rows = $derived(block.variant === 'moving' && block.rowCount === 'two' && items.length > 1);
	const indexed = $derived(items.map((item, i) => ({ item, i })));
	const rowA = $derived(items.length < 6 ? indexed : indexed.filter(({ i }) => i % 2 === 0));
	const rowB = $derived(items.length < 6 ? [] : indexed.filter(({ i }) => i % 2 === 1));
	// Slower with more logos, so each passes at the same speed.
	const seconds = $derived(Math.max(18, items.length * 4.5));
</script>

{#snippet logo(item: (typeof items)[number])}
	{@const href = safeHref(item.url)}
	<svelte:element this={href ? 'a' : 'span'} {href} class="logo">
		{#if hasImage(item.logo)}
			<Image value={item.logo} alt={item.name} sizes="10rem" />
		{:else}
			<span class="name">{item.name}</span>
		{/if}
	</svelte:element>
{/snippet}

<section id={block.anchor || undefined} class="s-section logos" data-block={index}>
	<div class="s-container">
		{#if kicker}
			<p class="kicker s-muted">{block.heading}</p>
		{:else}
			<SectionHead
				eyebrow={block.eyebrow}
				heading={block.heading}
				intro={block.intro}
				head={block.head}
			/>
		{/if}
		{#if rows}
			{#snippet driftLogo({ item, i }: { item: (typeof items)[number]; i: number })}
				<span class="drift-logo" {...edit.block(`[${index}].items[${i}]`)}
					>{@render logo(item)}</span
				>
			{/snippet}
			<div class="two-rows">
				<Drift items={rowA} item={driftLogo} seconds={4} gap="clamp(2.5rem, 5vw, 4.5rem)" />
				{#if rowB.length}<Drift
						items={rowB}
						item={driftLogo}
						seconds={4}
						gap="clamp(2.5rem, 5vw, 4.5rem)"
						reverse
					/>{/if}
			</div>
		{:else if !ticker}
			<ul class="row" class:grid={block.variant === 'grid'}>
				{#each items as item, i (item._key ?? i)}
					<li {...edit.block(`[${index}].items[${i}]`)}>{@render logo(item)}</li>
				{/each}
			</ul>
		{/if}
	</div>
	{#if ticker}
		<div class="ticker" style:--seconds="{seconds}s">
			<ul class="track">
				{#each items as item, i (item._key ?? i)}
					<li {...edit.block(`[${index}].items[${i}]`)}>{@render logo(item)}</li>
				{/each}
				<!-- The second copy, for the loop: hidden from screen readers and the tab order. -->
				{#each items as item, i (`copy-${item._key ?? i}`)}
					<li class="copy" aria-hidden="true" inert>{@render logo(item)}</li>
				{/each}
			</ul>
		</div>
	{/if}
</section>

<style>
	.two-rows {
		display: grid;
		gap: clamp(1.25rem, 2.5vw, 2rem);
		max-width: 64rem;
		margin-inline: auto;
	}
	.drift-logo {
		display: inline-flex;
		align-items: center;
		height: 3rem;
	}
	.drift-logo .name {
		font-size: var(--step-2);
	}
	.logos {
		padding-block: calc(var(--section-top, var(--section-y)) * 0.55)
			calc(var(--section-bottom, var(--section-y)) * 0.55);
	}
	.kicker {
		font-size: var(--step--1);
		margin-bottom: 1.5rem;
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1.25rem 3rem;
	}
	.row.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
	}
	.logo {
		display: inline-flex;
		align-items: center;
		text-decoration: none;
		color: var(--muted);
		transition: color 150ms var(--ease);
	}
	a.logo:hover {
		color: var(--ink);
	}
	.logo :global(img) {
		max-height: 2.5rem;
		width: auto;
	}
	/* The ticker runs the page's full width, faded at both edges. */
	.ticker {
		overflow: hidden;
		mask-image: linear-gradient(to right, transparent, #000 8%, #000 92%, transparent);
	}
	.track {
		display: flex;
		align-items: center;
		width: max-content;
		gap: 0;
	}
	.track li {
		padding-inline: clamp(1.5rem, 3vw, 2.75rem);
	}
	.ticker .name {
		font-size: var(--step-3);
	}
	.ticker .logo :global(img) {
		max-height: 3rem;
	}
	@media (prefers-reduced-motion: no-preference) {
		.track {
			animation: logos-slide var(--seconds, 30s) linear infinite;
		}
		.ticker:hover .track {
			animation-play-state: paused;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			flex-wrap: wrap;
			width: auto;
			justify-content: center;
		}
		.copy {
			display: none;
		}
	}
	:global(.aphex-site[data-motion='none']) .track {
		flex-wrap: wrap;
		width: auto;
		justify-content: center;
	}
	:global(.aphex-site[data-motion='none']) .copy {
		display: none;
	}
	@keyframes logos-slide {
		to {
			translate: -50% 0;
		}
	}
	.name {
		font-family: var(--font-heading);
		font-size: var(--step-1);
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		white-space: nowrap;
	}
</style>
