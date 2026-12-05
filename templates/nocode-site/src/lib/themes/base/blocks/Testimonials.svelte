<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import { Image } from '@aphexcms/cms-core/image';
	import type { TestimonialsBlock, Testimonial } from '$lib/site/types';
	import { hasImage } from '$lib/site/images';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import Rating from '../parts/Rating.svelte';
	import Stars from '../parts/Stars.svelte';
	import Drift from '../parts/Drift.svelte';

	/**
	 * What customers said, as the owner gives it: cards, one quote set large, or a
	 * wall of quotes in columns, the first set larger.
	 * Moving rows: the quotes in two rows across the page drifting opposite ways,
	 * stopping under the mouse, standing still for a visitor who turns motion off.
	 * Fewer than four quotes make one row. (A stored "carousel" or "scrolling
	 * wall" layout reads as cards.)
	 */
	let { block, index }: { block: TestimonialsBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const spotlight = $derived(block.variant === 'spotlight' ? items[0] : undefined);
	const rows = $derived(block.variant === 'rows' && items.length > 1);
	const indexed = $derived(items.map((item, i) => ({ item, i })));
	const rowA = $derived(items.length < 4 ? indexed : indexed.filter(({ i }) => i % 2 === 0));
	const rowB = $derived(items.length < 4 ? [] : indexed.filter(({ i }) => i % 2 === 1));
</script>

{#snippet person(item: Testimonial)}
	{#if item.name || item.detail}
		<div class="who">
			{#if hasImage(item.avatar)}
				<span class="avatar"><Image value={item.avatar} alt="" sizes="3rem" /></span>
			{/if}
			<span>
				{#if item.name}<strong>{item.name}</strong>{/if}
				{#if item.detail}<span class="s-muted detail">{item.detail}</span>{/if}
			</span>
		</div>
	{/if}
{/snippet}

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		{#if block.rating?.score}
			<div class="overall" {...edit.block(`[${index}].rating`)}>
				<Rating rating={block.rating} />
			</div>
		{/if}

		{#if spotlight}
			<figure class="spotlight">
				{#if spotlight.stars}<Stars score={spotlight.stars} />{/if}
				<blockquote class="big">“{spotlight.quote}”</blockquote>
				{@render person(spotlight)}
			</figure>
		{:else if rows}
			{#snippet card({ item, i }: { item: Testimonial; i: number })}
				<figure class="s-card quote-card drift-card" {...edit.block(`[${index}].items[${i}]`)}>
					{@render person(item)}
					{#if item.stars}<Stars score={item.stars} />{/if}
					{#if item.metric}<p class="metric">{item.metric}</p>{/if}
					<blockquote>“{item.quote}”</blockquote>
				</figure>
			{/snippet}
			<div class="bleed">
				<Drift items={rowA} item={card} seconds={9} gap="1rem" />
				{#if rowB.length}<Drift
						items={rowB}
						item={card}
						seconds={9}
						gap="1rem"
						reverse
						class="second"
					/>{/if}
			</div>
		{:else}
			<div
				class={block.variant === 'wall' ? 'wall' : 's-grid'}
				style:--cols={Math.min(3, Math.max(1, items.length))}
			>
				{#each items as item, i (item._key ?? i)}
					<figure class="s-card quote-card" {...edit.block(`[${index}].items[${i}]`)}>
						{#if item.stars}<Stars score={item.stars} />{/if}
						{#if item.metric}<p class="metric">{item.metric}</p>{/if}
						<blockquote>“{item.quote}”</blockquote>
						{@render person(item)}
					</figure>
				{/each}
			</div>
		{/if}

		{#if block.links?.length}<Links
				links={block.links}
				class="s-after"
				edit={(l) => edit.block(`[${index}].links[${l}]`)}
			/>{/if}
	</div>
</section>

<style>
	/* Moving rows: across the page's full width. */
	.bleed {
		display: grid;
		gap: 1rem;
		width: 100vw;
		margin-inline: calc(50% - 50vw);
	}
	.bleed :global(.second) {
		margin-inline-start: -8rem;
	}
	.drift-card {
		display: grid;
		align-content: start;
		gap: 1rem;
		width: clamp(18rem, 30vw, 28rem);
		height: 100%;
		min-height: 15rem;
		margin: 0;
	}
	.drift-card blockquote {
		font-size: var(--step-0);
		line-height: 1.5;
	}
	.overall {
		margin: -1.5rem 0 2.5rem;
	}
	.quote-card {
		display: grid;
		gap: 1rem;
		align-content: start;
		margin: 0;
	}
	blockquote {
		margin: 0;
		font-size: var(--step-0);
		line-height: 1.6;
	}
	.metric {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-size: var(--step-2);
		color: var(--accent-ink);
	}
	.who {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: auto;
		font-style: italic;
	}
	.who strong {
		font-style: normal;
		font-weight: 500;
	}
	.detail {
		display: block;
	}
	.avatar {
		flex: none;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 999px;
		overflow: hidden;
	}
	.avatar :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.spotlight {
		display: grid;
		gap: 1.75rem;
		max-width: 56rem;
		margin: 0;
	}
	.big {
		font-family: var(--font-heading);
		font-size: var(--step-3);
		line-height: 1.25;
		letter-spacing: var(--heading-tracking);
	}
	/* Wall: quotes of any length in columns, the first larger, so the eye has a start. */
	.wall {
		columns: 3 18rem;
		column-gap: var(--gap);
	}
	.wall .quote-card {
		break-inside: avoid;
		margin-bottom: var(--gap);
	}
	.wall .quote-card:first-child blockquote {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		font-size: var(--step-2);
		line-height: 1.25;
	}
	.wall .quote-card:first-child {
		background: var(--accent);
		border-color: transparent;
		color: var(--on-accent);
		--ink: var(--on-accent);
		--muted: color-mix(in srgb, var(--on-accent) 80%, transparent);
	}
</style>
