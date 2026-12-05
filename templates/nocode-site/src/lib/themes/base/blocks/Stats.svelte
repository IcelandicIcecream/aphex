<script lang="ts">
	import { ONE_COLUMN } from '$lib/site/head';
	import Icon from '../parts/Icon.svelte';
	import { useEdit } from '$lib/site/edit';
	import type { StatsBlock } from '$lib/site/types';
	import SectionHead from '../parts/SectionHead.svelte';
	import { useSite } from '$lib/site/context';
	import Art from '../parts/Art.svelte';
	import { hasImage } from '$lib/site/images';

	let { block, index }: { block: StatsBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const cards = $derived(block.variant === 'cards');
	// Giant numbers: each figure as big as a hero line, three across at most, ruled above.
	const giant = $derived(block.variant === 'giant');
	// On a photo: a panel over a photograph, the heading on one side and the figures as glassy rows on the other.
	const site = useSite();
	const panel = $derived(block.variant === 'panel' && (hasImage(block.image) || site.preview));
</script>

{#if panel}
	<section id={block.anchor || undefined} class="s-section" data-block={index}>
		<div class="s-container">
			<div class="panel">
				<Art
					image={block.image}
					ratio="auto"
					class="panel-art"
					sizes="(max-width: 860px) 100vw, 80rem"
					edit={edit.block(`[${index}].image`)}
					framing={block.framing}
				/>
				<div class="panel-head">
					<SectionHead
						eyebrow={block.eyebrow}
						heading={block.heading}
						intro={block.intro}
						head={block.head}
						fallback="left"
						allow={ONE_COLUMN}
						inline
					/>
				</div>
				<dl class="panel-rows">
					{#each items as item, i (item._key ?? i)}
						<div class="panel-row" {...edit.block(`[${index}].items[${i}]`)}>
							<span class="panel-icon"
								><Icon
									symbol={item.symbol}
									emoji={item.icon}
									image={item.iconImage}
									plain
									size="1.15rem"
								/></span
							>
							<dt>{item.value}</dt>
							{#if item.label}<dd>{item.label}</dd>{/if}
						</div>
					{/each}
				</dl>
			</div>
		</div>
	</section>
{:else}
	<section
		id={block.anchor || undefined}
		class="s-section stats"
		class:giant
		class:s-band={!cards && !giant}
		data-block={index}
	>
		<div class="s-container">
			<SectionHead
				eyebrow={block.eyebrow}
				heading={block.heading}
				intro={block.intro}
				head={block.head}
			/>
			<dl class="s-grid" style:--cols={Math.min(giant ? 3 : 4, Math.max(2, items.length))}>
				{#each items as item, i (item._key ?? i)}
					<div class="stat" class:s-card={cards} {...edit.block(`[${index}].items[${i}]`)}>
						<dt class="value">
							<Icon
								symbol={item.symbol}
								emoji={item.icon}
								image={item.iconImage}
								size="0.9em"
								class="icon"
							/>{item.value}
						</dt>
						{#if item.label}<dd class="s-muted">{item.label}</dd>{/if}
					</div>
				{/each}
			</dl>
		</div>
	</section>
{/if}

<style>
	.panel {
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: calc(3rem * var(--space));
		align-items: center;
		padding: clamp(2rem, 5vw, 4rem) clamp(1.5rem, 4vw, 3.5rem);
		border-radius: var(--radius);
		overflow: hidden;
		color: #fff;
		--ink: #fff;
		--muted: rgb(255 255 255 / 0.85);
	}
	.panel :global(.panel-art) {
		position: absolute;
		inset: 0;
		z-index: -2;
		height: 100%;
		border-radius: 0;
	}
	.panel :global(.panel-art img) {
		height: 100%;
		object-fit: cover;
	}
	.panel::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: linear-gradient(100deg, rgb(0 0 0 / 0.62), rgb(0 0 0 / 0.28));
	}
	.panel :global(.s-eyebrow) {
		color: rgb(255 255 255 / 0.85);
	}
	.panel-icon :global(*) {
		color: #fff;
	}
	.panel-head :global(.s-head) {
		margin-bottom: 0;
	}
	.panel-rows {
		display: grid;
		gap: 0.6rem;
		margin: 0;
	}
	.panel-row {
		display: flex;
		align-items: center;
		gap: 0.6rem 1rem;
		flex-wrap: wrap;
		padding: 0.85rem 1.1rem 0.85rem 0.85rem;
		border-radius: min(var(--radius, 0.75rem), 0.9rem);
		background: rgb(255 255 255 / 0.12);
		border: 1px solid rgb(255 255 255 / 0.16);
		backdrop-filter: blur(10px) saturate(1.2);
	}
	.panel-icon {
		display: grid;
		place-items: center;
		width: 2.6rem;
		height: 2.6rem;
		flex: none;
		border-radius: 0.6rem;
		border: 1px solid rgb(255 255 255 / 0.28);
	}
	.panel-row dt,
	.panel-row dd {
		margin: 0;
		font-size: var(--step-1);
	}
	.panel-row dt {
		font-weight: 650;
	}
	@media (max-width: 860px) {
		.panel {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.stats:not(.s-band) {
		padding-block: calc(var(--section-top, var(--section-y)) * 0.6)
			calc(var(--section-bottom, var(--section-y)) * 0.6);
	}
	.stat {
		display: flex;
		flex-direction: column-reverse;
		gap: 0.25rem;
		text-align: center;
	}
	.value {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		font-size: var(--step-4);
		line-height: 1.05;
		color: var(--accent-ink);
	}
	/* An emoji reads as a character beside the number, not a tile. */
	.value :global(.icon) {
		display: inline-grid;
		vertical-align: -0.08em;
		margin-inline-end: 0.3rem;
		background: none;
		font-size: 0.8em;
	}
	dd {
		font-weight: 550;
	}
	.giant .stat {
		flex-direction: column;
		text-align: start;
		gap: 0.75rem;
		padding-top: 1.25rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.giant .value {
		font-size: var(--step-8);
		line-height: 0.9;
		letter-spacing: calc(var(--heading-tracking, 0em) - 0.03em);
		font-variant-numeric: tabular-nums;
	}
	.giant dd {
		max-width: 22rem;
		font-size: var(--step-0);
	}
	@media (max-width: 640px) {
		.giant .value {
			font-size: var(--step-8);
		}
	}
</style>
