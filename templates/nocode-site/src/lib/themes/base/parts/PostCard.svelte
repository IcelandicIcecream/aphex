<script lang="ts">
	import { useSite } from '$lib/site/context';
	import { formatPostDate, isoDate } from '$lib/site/posts';
	import { blogPath, postPath } from '$lib/site/resolve';
	import { hasImage } from '$lib/site/images';
	import { stegaClean, usePreview } from '@aphexcms/visual-editing';
	import type { PostCard } from '$lib/site/types';
	import { inList } from '$lib/site/framing';
	import Art from './Art.svelte';

	/**
	 * A post on a list: its cover, category, title, summary and date. The whole
	 * card is one link (the title's, stretched over it), so it reads as one thing
	 * to a screen reader and is easy to tap. In preview, a click opens the post.
	 *
	 * - `large`: the newest, given the room of two cards.
	 * - `row`: cover beside the words, for a list.
	 * - `plain`: no cover at all, for a list of titles.
	 * - `spotlight`: the newest across the page, its words centred under a wide cover.
	 * - `tall`: beside a large one in a row of two, the cover taller to match its height.
	 * - `panel`: in a bordered panel, its category and date across the top.
	 * - `cell`: a cell of a ruled grid, the photo whole on the page's colour.
	 *
	 * `fill`: the cards beside this one have photos, so one without draws a cover
	 * of the brand's colours and its category's name, and the row stays even.
	 */
	let {
		post,
		size = 'normal',
		level = 3,
		fill = false
	}: {
		post: PostCard;
		size?: 'normal' | 'large' | 'row' | 'plain' | 'spotlight' | 'tall' | 'panel' | 'cell';
		level?: 2 | 3;
		fill?: boolean;
	} = $props();
	const site = useSite();
	const ve = usePreview();
	const href = $derived(postPath(stegaClean(post.slug), blogPath(site.pages)));
	const date = $derived(formatPostDate(post.date, site.language));
	const photo = $derived(size !== 'plain' && hasImage(post.cover));
	const drawn = $derived(!photo && fill && size !== 'row' && size !== 'plain');
	const ratio = $derived(
		// tall: beside a large one at twice its width, the same height (16/10 at 2× ≈ 4/5).
		(
			{
				large: '16 / 10',
				spotlight: '2 / 1',
				tall: '4 / 5',
				row: '4 / 3',
				panel: '16 / 9',
				cell: '4 / 3'
			} as Record<string, string>
		)[size] ?? '3 / 2'
	);
	const open = $derived(ve.inPreview ? ve.edit({ id: post.id, type: 'post', field: 'title' }) : {});
</script>

<article class="card card--{size} s-lift" data-post-card={size} class:card--photo={photo || drawn}>
	{#if drawn}
		<div class="s-media drawn" style:aspect-ratio={ratio} aria-hidden="true">
			<span>{post.category?.title ?? site.settings.name}</span>
		</div>
	{:else if photo}
		<Art
			image={post.cover}
			{ratio}
			sizes={size === 'spotlight'
				? '(max-width: 1200px) 100vw, 75rem'
				: size === 'large'
					? '(max-width: 768px) 100vw, 60vw'
					: '(max-width: 768px) 100vw, 33vw'}
			class="cover"
			framing={size === 'cell'
				? { ...inList(post.coverFraming), fit: 'whole', backing: 'none' }
				: inList(post.coverFraming)}
		/>
	{/if}
	<div class="words">
		{#if post.category || date}
			<p class="meta s-small">
				{#if post.category}<span class="s-tag">{post.category.title}</span>{/if}
				{#if date}<time datetime={isoDate(post.date)} class="s-muted">{date}</time>{/if}
				{#if post.minutes && size !== 'plain'}<span class="s-muted minutes"
						>{site.t('minRead', { count: post.minutes })}</span
					>{/if}
			</p>
		{/if}
		<svelte:element
			this={`h${level}`}
			class={size === 'large' || size === 'spotlight' ? 's-h2 title' : 's-h3 title'}
		>
			<a {href} class="stretch" {...open}>{post.title}</a>
		</svelte:element>
		{#if post.excerpt && size !== 'plain'}<p class="s-muted excerpt">{post.excerpt}</p>{/if}
	</div>
</article>

<style>
	.card {
		position: relative;
		display: grid;
		align-content: start;
		gap: 1rem;
		min-width: 0;
		border-radius: var(--radius);
	}
	.card--row.card--photo {
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
		align-items: center;
		gap: calc(1.5rem * var(--space));
	}
	.card--large .title {
		font-size: var(--step-3);
	}
	/* Cofounder-style: a panel, the category at one end of the top line and the date at the other. */
	.card--panel {
		gap: 0;
		overflow: hidden;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		background: var(--surface);
	}
	.card--panel :global(.s-media) {
		border-radius: 0;
	}
	.card--panel {
		align-content: start;
		height: 100%;
	}
	.card--panel .words {
		padding: calc(1.25rem * var(--space)) calc(1.4rem * var(--space)) calc(1.6rem * var(--space));
	}
	.card--panel .meta {
		justify-content: space-between;
	}
	.card--panel .minutes {
		display: none;
	}
	/* A cell of a ruled grid: square, the photo whole, the words under it. */
	.card--cell {
		border-radius: 0;
		padding: calc(1.5rem * var(--space));
		height: 100%;
	}
	.card--cell :global(.s-media) {
		border-radius: 0;
		background: transparent;
	}
	.card--cell .meta .s-tag {
		background: none;
		padding: 0;
	}
	.card--spotlight {
		gap: calc(1.75rem * var(--space));
	}
	.card--spotlight .words {
		justify-items: center;
		text-align: center;
		max-width: 46rem;
		margin-inline: auto;
	}
	.card--spotlight .meta {
		justify-content: center;
	}
	.card--spotlight .title {
		font-size: var(--step-4);
		line-height: 1.06;
	}
	.card--spotlight .excerpt {
		font-size: var(--step-1);
	}
	.words {
		display: grid;
		gap: 0.6rem;
		min-width: 0;
	}
	.meta > .minutes::before {
		content: '·';
		margin-inline-end: 0.75rem;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem 0.75rem;
	}
	.title {
		text-wrap: balance;
	}
	.title a {
		color: inherit;
		text-decoration: none;
	}
	/* The title's link covers the card. */
	.stretch::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
	}
	.stretch:focus-visible {
		outline: none;
	}
	.card:has(.stretch:focus-visible) {
		outline: 2px solid var(--accent);
		outline-offset: 6px;
	}
	@media (hover: hover) and (pointer: fine) {
		.card:hover .title a {
			text-decoration: underline;
			text-decoration-thickness: 1px;
			text-underline-offset: 0.18em;
		}
	}
	.drawn {
		display: grid;
		place-items: center;
		padding: 1.5rem;
		background: var(--accent-soft, var(--surface));
		color: var(--accent-ink, var(--ink));
		text-align: center;
	}
	.drawn span {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		font-size: var(--step-2);
		line-height: 1.1;
		transition: transform 400ms var(--ease);
	}
	@media (hover: hover) and (pointer: fine) {
		.card:hover .drawn span {
			transform: scale(1.04);
		}
	}
	.excerpt {
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	/* `s-lift` moves a card up; a card without a frame shouldn't grow a shadow. */
	.card:hover {
		box-shadow: none;
	}
	@media (max-width: 640px) {
		.card--row.card--photo {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
