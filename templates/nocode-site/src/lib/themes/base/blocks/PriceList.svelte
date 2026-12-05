<script lang="ts">
	import { ONE_COLUMN } from '$lib/site/head';
	import { useEdit } from '$lib/site/edit';
	import { useSite } from '$lib/site/context';
	import type { PriceListBlock } from '$lib/site/types';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import Art from '../parts/Art.svelte';

	/**
	 * Prices typed into the page, in sections. The layouts differ in markup, not
	 * just spacing, so two salons on the same style needn't read alike (owners
	 * found the price lists too samey across themes):
	 * - columns / list: name, dotted leader, price.
	 * - table: name, time and price in their own columns, ruled (a spa or clinic menu).
	 * - split: each section's name set large at the side, its services beside it.
	 * - centred: one service at a time down the middle, the time and price under it.
	 * - cards: a photograph per item.
	 */
	let { block, index }: { block: PriceListBlock; index: number } = $props();
	const edit = useEdit();
	const site = useSite();
	const variant = $derived(block.variant ?? 'columns');
	const categories = $derived(block.categories ?? []);
	const narrow = $derived(variant === 'list' || variant === 'centred');
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class={narrow ? 's-narrow' : 's-container'}>
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
			fallback={variant === 'centred' ? 'center' : undefined}
			allow={narrow ? ONE_COLUMN : undefined}
		/>

		<div class="cats cats--{variant}">
			{#each categories as category, c (category._key ?? c)}
				<section class="cat" {...edit.block(`[${index}].categories[${c}]`)}>
					<header class="cat-head">
						<h3 class="cat-name">{category.name}</h3>
						{#if category.intro}<p class="s-muted s-small">{category.intro}</p>{/if}
					</header>
					<ul class={variant === 'cards' ? 's-grid' : 'items'} style:--cols="3">
						{#each category.items ?? [] as item, i (item._key ?? i)}
							<li
								class="item"
								class:s-card={variant === 'cards'}
								{...edit.block(`[${index}].categories[${c}].items[${i}]`)}
							>
								{#if variant === 'cards'}<Art
										image={item.image}
										ratio="4 / 3"
										sizes="(max-width: 768px) 100vw, 24rem"
										framing={item.framing}
									/>{/if}
								{#if variant === 'table'}
									<p class="name">{item.name}</p>
									{#if item.duration}<p class="time">{item.duration}</p>{/if}
									{#if item.price}<p class="price">{item.price}</p>{/if}
								{:else if variant === 'centred'}
									<p class="name">{item.name}</p>
									{#if item.duration || item.price}
										<p class="facts">
											{#if item.duration}<span class="time">{item.duration}</span>{/if}
											{#if item.price}<span class="price">{item.price}</span>{/if}
										</p>
									{/if}
								{:else}
									<div class="line">
										<span class="name"
											>{item.name}{#if item.duration}<span class="time">{item.duration}</span
												>{/if}</span
										>
										<span class="dots" aria-hidden="true"></span>
										{#if item.price}<span class="price">{item.price}</span>{/if}
									</div>
								{/if}
								{#if item.description}<p class="about s-muted s-small">{item.description}</p>{/if}
								{#if item.tags?.length}
									<p class="tags">
										{#each item.tags as tag, t (t)}<span class="s-tag">{tag}</span>{/each}
									</p>
								{/if}
							</li>
						{/each}
					</ul>
				</section>
			{/each}
		</div>

		{#if block.footnote}<p class="s-muted s-small foot">{block.footnote}</p>{/if}
		{#if block.links?.length}<Links
				links={block.links}
				class="s-after"
				edit={(l) => edit.block(`[${index}].links[${l}]`)}
			/>{/if}
	</div>
</section>

<style>
	.book {
		justify-self: start;
		margin-top: 0.35rem;
		font-size: var(--step--1);
	}
	.cats {
		display: grid;
		gap: calc(3rem * var(--space));
	}
	.cats--columns {
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
		gap: calc(3rem * var(--space)) calc(4rem * var(--space));
	}
	.cat {
		display: grid;
		gap: 1rem;
		align-content: start;
	}
	.cat-head {
		display: grid;
		gap: 0.4rem;
	}
	.cat-name {
		font-size: var(--step-2);
		padding-bottom: 0.6rem;
		border-bottom: 2px solid var(--ink);
	}
	.items {
		display: grid;
		gap: 1.1rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.item {
		display: grid;
		gap: 0.3rem;
	}
	.line {
		display: flex;
		align-items: baseline;
		gap: 0.5rem;
	}
	.name {
		font-weight: 650;
	}
	.time {
		color: var(--muted);
		font-weight: 400;
		font-size: 0.85em;
		white-space: nowrap;
	}
	.line .time {
		margin-inline-start: 0.6rem;
	}
	.dots {
		flex: 1;
		border-bottom: 2px dotted var(--line);
		transform: translateY(-0.3rem);
		min-width: 1rem;
	}
	.price {
		font-weight: 700;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}
	.foot {
		text-align: center;
		margin-top: 2.5rem;
	}

	/* Table: name, time and price each in a column, a hairline under every row. */
	.cats--table {
		gap: calc(3.5rem * var(--space));
	}
	.cats--table .cat-name {
		font-family: var(--font-body);
		font-size: var(--step--2);
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent-text, var(--accent));
		border-bottom-width: var(--border-width, 1px);
	}
	.cats--table .cat {
		gap: 0;
	}
	.cats--table .cat-head {
		margin-bottom: 0;
	}
	.cats--table .cat-head p {
		padding-top: 0.75rem;
	}
	.cats--table .items {
		gap: 0;
	}
	.cats--table .item {
		grid-template-columns: minmax(0, 1fr) 8rem 8rem;
		column-gap: 1.5rem;
		align-items: baseline;
		padding-block: calc(1.1rem * var(--space));
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.cats--table .name {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		text-transform: var(--heading-transform, none);
		letter-spacing: var(--heading-tracking, 0);
		font-size: var(--step-1);
		line-height: 1.15;
		grid-column: 1;
	}
	.cats--table .time {
		grid-column: 2;
		font-size: var(--step--1);
	}
	.cats--table .price {
		grid-column: 3;
		text-align: end;
	}
	.cats--table .about,
	.cats--table .tags,
	.cats--table .book {
		grid-column: 1;
	}
	@media (max-width: 640px) {
		.cats--table .item {
			grid-template-columns: minmax(0, 1fr) auto;
		}
		.cats--table .time,
		.cats--table .about,
		.cats--table .tags,
		.cats--table .book {
			grid-column: 1;
		}
		.cats--table .price {
			grid-column: 2;
			grid-row: 1;
		}
	}

	/* Split: the section's name large at the side, staying in view while its services pass. */
	.cats--split {
		gap: 0;
	}
	.cats--split .cat {
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 1.5rem calc(4rem * var(--space));
		padding-block: calc(2.5rem * var(--space));
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.cats--split .cat:last-child {
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.cats--split .cat-head {
		align-self: start;
		position: sticky;
		top: 6rem;
	}
	.cats--split .cat-name {
		font-size: var(--step-5);
		line-height: 1;
		padding: 0;
		border: 0;
	}
	.cats--split .items {
		gap: 1.4rem;
	}
	.cats--split .name {
		font-size: var(--step-1);
	}
	@media (max-width: 760px) {
		.cats--split .cat {
			grid-template-columns: minmax(0, 1fr);
		}
		.cats--split .cat-head {
			position: static;
		}
	}

	/* Centred: one service at a time down the middle, its time and price beneath. */
	.cats--centred {
		gap: calc(3.5rem * var(--space));
		text-align: center;
	}
	.cats--centred .cat {
		gap: 1.75rem;
	}
	.cats--centred .cat-head {
		justify-items: center;
	}
	.cats--centred .cat-name {
		display: flex;
		align-items: center;
		gap: 1rem;
		width: 100%;
		padding: 0;
		border: 0;
		font-family: var(--font-body);
		font-size: var(--step--2);
		font-weight: 600;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--accent-text, var(--accent));
	}
	.cats--centred .cat-name::before,
	.cats--centred .cat-name::after {
		content: '';
		flex: 1;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.cats--centred .items {
		gap: 1.75rem;
	}
	.cats--centred .item {
		justify-items: center;
		gap: 0.25rem;
	}
	.cats--centred .name {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		text-transform: var(--heading-transform, none);
		letter-spacing: var(--heading-tracking, 0);
		font-size: var(--step-2);
		line-height: 1.15;
	}
	.cats--centred .facts {
		display: flex;
		gap: 0.6rem;
		align-items: baseline;
	}
	.cats--centred .facts .time + .price::before {
		content: '·';
		margin-inline-end: 0.6rem;
		color: var(--muted);
		font-weight: 400;
	}
	.cats--centred .about {
		max-width: 32rem;
	}
	.cats--centred .tags {
		justify-content: center;
	}
</style>
