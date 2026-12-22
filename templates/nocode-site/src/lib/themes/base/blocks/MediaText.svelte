<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { MediaTextBlock } from '$lib/site/types';
	import Art from '../parts/Art.svelte';
	import { hasImage } from '$lib/site/images';
	import Links from '../parts/Links.svelte';
	import RichText from '../parts/RichText.svelte';
	import { hangOf } from '$lib/site/hang';
	import { headClass, resolveHead, ONE_COLUMN } from '$lib/site/head';
	import { useSite } from '$lib/site/context';
	import SectionHead from '../parts/SectionHead.svelte';

	let { block, index }: { block: MediaTextBlock; index: number } = $props();
	const edit = useEdit();
	const site = useSite();
	/** The heading's choice, which the whole column follows: centred text centres its buttons too. */
	const head = $derived(
		resolveHead(block.head, site.look.heads, { fallback: 'left', allow: ONE_COLUMN })
	);
	const right = $derived(block.side === 'right');
	/**
	 * Full width: the section's two halves edge to edge, the photograph filling
	 * its half to the screen's edge and the section's full height, the words on
	 * the page's own edge in the other half under an eyebrow ruled off.
	 */
	const bleed = $derived(block.variant === 'bleed' && (hasImage(block.image) || site.preview));
	/** The photograph can reach into the next section (site.css, [data-hang]). */
	const hang = $derived(hasImage(block.image) ? hangOf(block.hang) : undefined);
</script>

{#if bleed}
	<section id={block.anchor || undefined} class="s-section bleed" class:right data-block={index}>
		<div class="bleed-art">
			<Art
				image={block.image}
				ratio="auto"
				sizes="(max-width: 860px) 100vw, 50vw"
				edit={edit.block(`[${index}].image`)}
				framing={block.framing}
			/>
		</div>
		<div class="bleed-copy {headClass(head)}">
			{#if block.eyebrow}<p class="s-eyebrow ruled">{block.eyebrow}</p>{/if}
			<SectionHead
				heading={block.heading}
				head={block.head}
				fallback="left"
				allow={ONE_COLUMN}
				inline
			/>
			<RichText value={block.body} class="bleed-body" />
			<Links links={block.links} edit={(l) => edit.block(`[${index}].links[${l}]`)} />
		</div>
	</section>
{:else}
	<section id={block.anchor || undefined} class="s-section" data-block={index} data-hang={hang}>
		<div class="s-container row" class:right class:solo={!hasImage(block.image)}>
			<Art
				image={block.image}
				ratio="4 / 3"
				class={hang ? 's-hang' : undefined}
				edit={edit.block(`[${index}].image`)}
				framing={block.framing}
			/>
			<div class="copy {headClass(head)}">
				<SectionHead
					eyebrow={block.eyebrow}
					heading={block.heading}
					head={block.head}
					fallback="left"
					allow={ONE_COLUMN}
					inline
				/>
				<RichText value={block.body} class="s-muted" />
				<Links links={block.links} edit={(l) => edit.block(`[${index}].links[${l}]`)} />
			</div>
		</div>
	</section>
{/if}

<style>
	/* Full width */
	.bleed {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding-block: 0;
		min-height: min(56rem, 92svh);
	}
	.bleed-art {
		position: relative;
		min-height: 24rem;
	}
	.bleed-art :global(.s-media) {
		position: absolute;
		inset: 0;
		height: 100%;
		border-radius: 0;
	}
	.bleed-art :global(img) {
		height: 100%;
		object-fit: cover;
	}
	.bleed-copy {
		display: grid;
		align-content: space-between;
		gap: calc(2.5rem * var(--space));
		padding-block: var(--section-top, var(--section-y)) var(--section-bottom, var(--section-y));
		/* The words keep to the page's own edge: half the space beside a full-width container. */
		padding-inline: max(
				var(--gutter-x, 1.25rem),
				calc((100vw - min(var(--container, 74rem), 100vw - var(--gutter, 2.5rem))) / 2)
			)
			calc(3rem * var(--space));
	}
	.bleed:not(.right) .bleed-copy {
		padding-inline: calc(3rem * var(--space))
			max(
				var(--gutter-x, 1.25rem),
				calc((100vw - min(var(--container, 74rem), 100vw - var(--gutter, 2.5rem))) / 2)
			);
	}
	.bleed.right .bleed-art {
		order: 2;
	}
	.ruled {
		padding-bottom: 1rem;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) currentColor;
	}
	.bleed-copy :global(.s-h2) {
		margin: 0;
		font-size: var(--step-6);
		line-height: 1.02;
		color: var(--accent-large, var(--ink));
	}
	/* Full width is already large: Display goes bigger still, Large leaves it. */
	.bleed .bleed-copy:global(.s-large) :global(.s-h2) {
		font-size: var(--step-6);
	}
	.bleed .bleed-copy:global(.s-display) :global(.s-h2) {
		font-size: var(--step-7);
		line-height: 0.98;
	}
	.bleed-copy :global(.bleed-body) {
		align-self: end;
		font-size: var(--step-1);
		max-width: 36rem;
	}
	.bleed-copy > :global(*:not(.ruled, .s-head)) {
		max-width: 36rem;
	}
	@media (max-width: 860px) {
		.bleed {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}
		.bleed.right .bleed-art {
			order: 0;
		}
		.bleed-art {
			aspect-ratio: 4 / 3;
			min-height: 0;
		}
		.bleed-copy,
		.bleed:not(.right) .bleed-copy {
			padding-inline: var(--gutter-x, 1.25rem);
			padding-block: calc(var(--section-top, var(--section-y)) * 0.7)
				calc(var(--section-bottom, var(--section-y)) * 0.7);
		}
	}

	.row {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: calc(3.5rem * var(--space));
		align-items: center;
	}
	.right > :global(:first-child) {
		order: 2;
	}
	.solo {
		grid-template-columns: minmax(0, 44rem);
	}
	.copy {
		display: grid;
		gap: 1.1rem;
	}
	@media (max-width: 800px) {
		.row {
			grid-template-columns: minmax(0, 1fr);
		}
		.right > :global(:first-child) {
			order: 0;
		}
	}
</style>
