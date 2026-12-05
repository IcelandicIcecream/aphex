<script lang="ts">
	import { ONE_COLUMN } from '$lib/site/head';
	import { useEdit } from '$lib/site/edit';
	import type { FaqBlock } from '$lib/site/types';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';

	/**
	 * Questions people ask: beside the heading, below it, or in two columns
	 * (block.variant), each answer opening on a click or always shown
	 * (block.answers). Drawn as one of these:
	 * - `accordion`: beside the heading, each answer opens under its question;
	 * - `stacked`: under the heading, one card per question that opens;
	 * - `open`: beside the heading, every answer showing;
	 * - `list`: under the heading, every answer showing;
	 * - `columns`: two columns, every answer showing.
	 * - `pairs`: under the heading, the questions in two ruled columns, each
	 *   answer opening under its question; each column opens on its own, so
	 *   one long answer never pushes the other column down.
	 * The answers are in the page either way, so search engines and the FAQ's
	 * structured data read them all.
	 */
	let { block, index }: { block: FaqBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const opens = $derived(block.answers !== 'shown');
	const variant = $derived.by(() => {
		const arrangement = block.variant ?? 'beside';
		if (arrangement === 'below') return opens ? 'stacked' : 'list';
		if (arrangement === 'twoColumns') return opens ? 'pairs' : 'columns';
		return opens ? 'accordion' : 'open';
	});
	const numbered = $derived(items.map((item, i) => ({ item, i })));
	const half = $derived(Math.ceil(items.length / 2));
	const lists = $derived(
		variant === 'pairs' ? [numbered.slice(0, half), numbered.slice(half)] : [numbered]
	);
	const beside = $derived(variant === 'accordion' || variant === 'open');
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container" class:split={beside} class:stacked={variant === 'stacked'}>
		<!-- Beside the list, Automatic is Left whatever the brand's heading layout; there's no room for a split. -->
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
			fallback={beside ? 'left' : undefined}
			allow={beside ? ONE_COLUMN : undefined}
		/>
		<div class="body">
			{#if opens}
				<div class:pairs={variant === 'pairs'}>
					{#each lists as list, l (l)}
						<div class="faq" class:cards={variant === 'stacked'}>
							{#each list as { item, i } (item._key ?? i)}
								<details class="qa" {...edit.block(`[${index}].items[${i}]`)}>
									<summary>
										<span class="s-h3 q">{item.question}</span>
										<span class="plus" aria-hidden="true"></span>
									</summary>
									{#if item.answer}<div class="a s-muted">{item.answer}</div>{/if}
								</details>
							{/each}
						</div>
					{/each}
				</div>
			{:else}
				<dl
					class:s-grid={variant === 'columns'}
					class:list={variant !== 'columns'}
					style:--cols="2"
				>
					{#each items as item, i (item._key ?? i)}
						<div class="qa-open" {...edit.block(`[${index}].items[${i}]`)}>
							<dt class="s-h3">{item.question}</dt>
							{#if item.answer}<dd class="s-muted">{item.answer}</dd>{/if}
						</div>
					{/each}
				</dl>
			{/if}
			{#if block.moreLine}
				<div class="more">
					<p class="s-h3">{block.moreLine}</p>
					{#if block.links?.length}<Links
							links={block.links}
							edit={(l) => edit.block(`[${index}].links[${l}]`)}
						/>{/if}
				</div>
			{:else if block.links?.length}
				<Links
					links={block.links}
					class="s-after"
					edit={(l) => edit.block(`[${index}].links[${l}]`)}
				/>
			{/if}
		</div>
	</div>
</section>

<style>
	.split {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: calc(3rem * var(--space));
		align-items: start;
	}
	.stacked .body {
		max-width: 52rem;
		margin-inline: auto;
	}
	@media (max-width: 860px) {
		.split {
			grid-template-columns: minmax(0, 1fr);
			gap: 0;
		}
	}

	/* Two columns of questions that open. */
	.pairs {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0 calc(2rem * var(--space));
		align-items: start;
	}
	.pairs .q {
		font-family: var(--font-body);
		font-size: var(--step-0);
		font-weight: 500;
		letter-spacing: 0;
		text-transform: none;
		font-style: normal;
	}
	@media (max-width: 760px) {
		.pairs {
			grid-template-columns: minmax(0, 1fr);
		}
		.pairs > .faq + .faq {
			border-top: 0;
		}
	}

	/* Answers that open */
	.faq {
		display: grid;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.qa {
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.25rem;
		padding-block: 1.15rem;
		list-style: none;
		cursor: var(--cursor, pointer);
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 4px;
		border-radius: var(--radius-button);
	}
	.q {
		margin: 0;
		transition: color 0.15s;
	}
	summary:hover .q {
		color: var(--accent-text);
	}
	.plus {
		position: relative;
		flex: none;
		width: 1rem;
		height: 1rem;
	}
	.plus::before,
	.plus::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0;
		right: 0;
		height: 1.5px;
		margin-top: -0.75px;
		background: currentColor;
		transition: transform 0.25s ease;
	}
	.plus::after {
		transform: rotate(90deg);
	}
	details[open] .plus::after {
		transform: rotate(0deg);
	}
	.a {
		max-width: 40rem;
		padding-bottom: 1.25rem;
		white-space: pre-line;
	}
	/* Opening slides where the browser can animate to a height of auto. */
	@supports (interpolate-size: allow-keywords) {
		.qa {
			interpolate-size: allow-keywords;
		}
		.qa::details-content {
			height: 0;
			overflow: clip;
			transition:
				height 0.3s ease,
				content-visibility 0.3s allow-discrete;
		}
		.qa[open]::details-content {
			height: auto;
		}
	}

	/* Under the heading: one card per question, on the second background. */
	.cards {
		gap: 0.75rem;
		border-top: 0;
	}
	.cards .qa {
		padding-inline: 1.5rem;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: var(--radius);
		background: var(--surface);
	}

	/* Every answer showing */
	.qa-open {
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}
	.list {
		display: grid;
	}
	.list .qa-open {
		padding-block: 1.4rem;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.list .qa-open:first-child {
		padding-top: 0;
	}
	dd {
		margin: 0;
		max-width: 40rem;
	}

	@media (prefers-reduced-motion: reduce) {
		.plus::after,
		.qa::details-content {
			transition: none;
		}
	}
	/* The line at the end: a panel after the questions, its buttons beside it. */
	.more {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 1rem 2rem;
		margin-top: calc(2rem * var(--space));
		padding: calc(1.5rem * var(--space)) calc(1.75rem * var(--space));
		border-radius: var(--radius);
		background: var(--surface);
	}
	.more .s-h3 {
		margin: 0;
	}
</style>
