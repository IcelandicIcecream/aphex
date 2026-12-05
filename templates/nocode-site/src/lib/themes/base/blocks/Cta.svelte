<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { CtaBlock } from '$lib/site/types';
	import { formFor } from '$lib/site/forms';
	import { hasImage } from '$lib/site/images';
	import Links from '../parts/Links.svelte';
	import Art from '../parts/Art.svelte';
	import SiteForm from '../parts/SiteForm.svelte';
	import Marked from '../parts/Marked.svelte';
	import { headClass, resolveHead, ONE_COLUMN } from '$lib/site/head';
	import { useSite } from '$lib/site/context';

	/**
	 * The ask: a flat band in the accent, a card, text beside a photograph (a card
	 * without one), or a poster: one line as big as the page allows, centred, on
	 * whatever ground the section has. One button style inverted on the band,
	 * never a gradient.
	 */
	let { block, index }: { block: CtaBlock; index: number } = $props();
	// `body` is the old name, still on pages made before every section said `intro` (scripts/tidy-sections.mjs).
	const intro = $derived(block.intro || block.body);
	const edit = useEdit();
	const site = useSite();
	const variant = $derived.by(() => {
		const chosen = block.variant ?? 'banner';
		// In preview an empty split keeps its "Add a photo here" slot (parts/Art.svelte).
		return chosen === 'split' && !hasImage(block.image) && !site.preview ? 'card' : chosen;
	});
	const form = $derived(formFor(block));
	/** A poster is centred unless the owner says Left; the others sit left unless they say Centred. */
	const head = $derived(
		resolveHead(block.head, site.look.heads, {
			fallback: variant === 'poster' ? 'center' : 'left',
			allow: ONE_COLUMN
		})
	);
</script>

<section id={block.anchor || undefined} class="s-section cta cta--{variant}" data-block={index}>
	<div class="s-container">
		<div class="box">
			<div class="copy {headClass(head)}">
				{#if block.eyebrow}<p class="s-eyebrow">{block.eyebrow}</p>{/if}
				<h2 class="s-h2">
					{#if variant === 'poster'}<Marked text={block.heading} />{:else}{block.heading}{/if}
				</h2>
				{#if intro}<p class="lede">{intro}</p>{/if}
				{#if form}<div class="form"><SiteForm {form} compact /></div>{/if}
				<Links links={block.links} edit={(l) => edit.block(`[${index}].links[${l}]`)} />
				{#if block.points?.length}
					<ul class="s-chips">
						{#each block.points as point, i (i)}<li>{point}</li>{/each}
					</ul>
				{/if}
			</div>
			{#if variant === 'split'}<Art
					image={block.image}
					ratio="4 / 3"
					edit={edit.block(`[${index}].image`)}
					framing={block.framing}
				/>{/if}
		</div>
	</div>
</section>

<style>
	.box {
		display: grid;
		gap: calc(3rem * var(--space));
		padding: calc(clamp(2.5rem, 6vw, 4.5rem) * var(--space));
		border-radius: var(--radius);
	}
	.copy {
		display: grid;
		gap: 1.25rem;
		justify-items: start;
		max-width: 44rem;
	}
	.lede {
		font-size: var(--step-1);
		opacity: 0.9;
	}
	.form {
		width: min(100%, 30rem);
	}
	.cta--banner .box {
		background: var(--accent);
		color: var(--on-accent);
	}
	.cta--banner .s-eyebrow,
	.cta--banner :global(.s-chips),
	.cta--banner :global(.s-chips li::before) {
		color: inherit;
	}
	.cta--banner :global(.s-btn.s-primary) {
		--btn-bg: var(--on-accent);
		--btn-ink: var(--accent);
		--btn-border: var(--on-accent);
	}
	.cta--banner :global(.s-btn.s-secondary) {
		--btn-ink: var(--on-accent);
		--btn-border: color-mix(in srgb, var(--on-accent) 45%, transparent);
	}
	/* On a section background of its own, the section is the band: no second one inside it. */
	:global(.s-tone:not([data-tone='canvas'])) .cta--banner .box {
		background: none;
		color: inherit;
		padding-inline: 0;
	}
	:global(.s-tone:not([data-tone='canvas'])) .cta--banner :global(.s-btn.s-primary) {
		--btn-bg: var(--accent);
		--btn-ink: var(--on-accent);
		--btn-border: var(--accent);
	}
	:global(.s-tone:not([data-tone='canvas'])) .cta--banner :global(.s-btn.s-secondary) {
		--btn-ink: var(--ink);
		--btn-border: color-mix(in srgb, var(--ink) 30%, transparent);
	}
	.cta--card .box {
		background: var(--surface);
	}
	/* Poster: no box, the heading as big as the page allows, everything centred. */
	.cta--poster .box {
		padding: calc(clamp(1rem, 4vw, 3rem) * var(--space)) 0;
		min-height: min(70vh, 44rem);
		align-content: center;
	}
	/* Centred or left by the heading's choice (lib/site/head.ts, site.css .s-headed). */
	.cta--poster .copy {
		max-width: none;
		gap: 1.75rem;
	}
	.cta--poster .s-h2 {
		font-size: var(--step-8);
		line-height: 0.92;
		letter-spacing: calc(var(--heading-tracking, 0em) - 0.02em);
		text-wrap: balance;
		max-width: 16ch;
	}
	.cta--poster .lede {
		max-width: 36rem;
		color: var(--muted);
		opacity: 1;
	}
	/* A poster is the top step already: Large and Display leave it be. */
	.cta--poster .copy:global(:is(.s-large, .s-display)) .s-h2 {
		font-size: var(--step-8);
	}
	@media (max-width: 640px) {
		.cta--poster .box {
			min-height: 0;
		}
		.cta--poster .s-h2 {
			hyphens: auto;
			overflow-wrap: break-word;
		}
	}
	.cta--split .box {
		background: var(--surface);
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
	}
	@media (max-width: 800px) {
		.cta--split .box {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
