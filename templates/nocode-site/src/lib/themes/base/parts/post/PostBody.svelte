<script lang="ts">
	import { PortableText, type InputValue } from '@portabletext/svelte';
	import RichLink from '../RichLink.svelte';
	import PostImage from './PostImage.svelte';
	import PostEmbed from './PostEmbed.svelte';
	import PostBookmark from './PostBookmark.svelte';
	import PostButton from './PostButton.svelte';
	import PostCode from './PostCode.svelte';
	import PostGallery from './PostGallery.svelte';
	import PostCallout from './PostCallout.svelte';
	import PostDivider from './PostDivider.svelte';
	import PostHeading from './PostHeading.svelte';
	import { postHeadings } from '$lib/site/posts';

	/**
	 * A post's body: its paragraphs in the theme's prose styles, made for reading
	 * (a measure of about 68 characters, a larger size), with photos, videos and
	 * buttons between them. A "wider" photo breaks out of the column.
	 */
	let {
		value,
		edit
	}: { value: unknown; edit?: (key: string | undefined) => Record<string, string> } = $props();
	const blocks = $derived((Array.isArray(value) ? value : []) as unknown[]);
	// Each h2 and h3 gets an id, for the contents list and for links to a part.
	const headingIds = $derived(new Map(postHeadings(blocks).map((h) => [h.key, h.id])));
	const components = {
		types: {
			postImage: PostImage,
			postGallery: PostGallery,
			postEmbed: PostEmbed,
			postBookmark: PostBookmark,
			postButton: PostButton,
			postCallout: PostCallout,
			postCode: PostCode,
			postDivider: PostDivider
		},
		// Only h2 and h3 change: PortableText keeps its own for the other styles.
		block: { h2: PostHeading, h3: PostHeading } as never,
		marks: { link: RichLink }
	};
</script>

{#if blocks.length > 0}
	<div class="s-prose post-body">
		<PortableText
			value={blocks as InputValue}
			{components}
			context={{ edit, headingIds }}
			onMissingComponent={false}
		/>
	</div>
{/if}

<style>
	.post-body {
		font-size: var(--step-1);
		line-height: 1.7;
		gap: 1.25em;
	}
	/* Heading sizes are the site's type scale (site.css, .s-prose); a post only
	   gives its headings more room above, as reading text wants. */
	.post-body :global(:where(h1, h2, h3, h4, h5, h6)) {
		margin-top: 1em;
		/* A link to a part lands with it clear of the sticky header. */
		scroll-margin-top: calc(var(--header-height, 5rem) + 1.5rem);
	}
	.post-body :global(:where(blockquote)) {
		margin-block: 0.5em;
		font-size: var(--step-1);
		line-height: 1.5;
		color: var(--ink);
		font-family: var(--font-heading);
	}
	/* A tall photo in its own shape stops short of filling the screen. */
	.post-body :global(.post-figure .s-media[style*='aspect-ratio: auto'] img) {
		max-height: min(85vh, 52rem);
	}
	.post-body :global(.post-figure) {
		display: grid;
		gap: 0.65rem;
		margin-block: 0.75em;
	}
	.post-body :global(.post-wide) {
		/* Out of the text column, never past the screen. */
		--wide: min(64rem, 100vw - var(--gutter, 2.5rem));
		width: var(--wide);
		margin-inline: calc((100% - var(--wide)) / 2);
	}
	.post-body :global(figcaption) {
		font-size: var(--step--1);
		color: var(--muted);
		text-align: center;
	}
	.post-body :global(.post-frame) {
		position: relative;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius);
		overflow: hidden;
		background: var(--surface);
	}
	.post-body :global(.post-frame--audio) {
		aspect-ratio: auto;
		height: 10rem;
	}
	.post-body :global(.post-frame iframe) {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}
	.post-body :global(.post-bookmark) {
		display: flex;
		min-height: 7.5rem;
		margin-block: 0.5em;
		border: 1px solid color-mix(in srgb, var(--ink) 12%, transparent);
		border-radius: var(--radius);
		overflow: hidden;
		color: inherit;
		text-decoration: none;
		transition: border-color 0.15s;
	}
	.post-body :global(.post-bookmark:hover) {
		border-color: color-mix(in srgb, var(--ink) 30%, transparent);
	}
	.post-body :global(.post-bookmark-text) {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 0.35rem;
		padding: 1rem 1.25rem;
		font-size: var(--step--1);
		line-height: 1.45;
	}
	.post-body :global(.post-bookmark-title) {
		font-size: var(--step-0);
		font-weight: 600;
		color: var(--ink);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.post-body :global(.post-bookmark-summary) {
		color: var(--muted);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.post-body :global(.post-bookmark-site) {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: auto;
		padding-top: 0.25rem;
		color: var(--ink);
		white-space: nowrap;
		overflow: hidden;
	}
	.post-body :global(.post-bookmark-site span) {
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.post-body :global(.post-bookmark-site img) {
		flex: none;
		width: 1rem;
		height: 1rem;
		border-radius: 3px;
	}
	.post-body :global(.post-bookmark-picture) {
		flex: none;
		width: 33%;
		max-width: 14rem;
		object-fit: cover;
		background: var(--surface);
	}
	@media (max-width: 30rem) {
		.post-body :global(.post-bookmark-picture) {
			display: none;
		}
	}
	.post-body :global(.post-code) {
		margin-block: 0.25em;
		border-radius: var(--radius);
		background: color-mix(in srgb, var(--ink) 6%, transparent);
		overflow: hidden;
	}
	.post-body :global(.post-code-bar) {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.5rem 0.75rem 0 1rem;
		font-size: var(--step--1);
		color: var(--muted);
	}
	.post-body :global(.post-code-copy) {
		margin-left: auto;
		padding: 0.25rem 0.6rem;
		border-radius: calc(var(--radius) / 2);
		font: inherit;
		color: inherit;
		background: none;
		border: 1px solid color-mix(in srgb, var(--ink) 15%, transparent);
		cursor: pointer;
	}
	.post-body :global(.post-code-copy:hover) {
		color: var(--ink);
	}
	.post-body :global(.post-code pre) {
		margin: 0;
		padding: 0.75rem 1rem 1rem;
		overflow-x: auto;
		font-size: 0.85em;
		line-height: 1.6;
		tab-size: 2;
	}
	.post-body :global(.post-code pre code) {
		padding: 0;
		background: none;
		font-size: inherit;
		border-radius: 0;
	}
	.post-body :global(.post-gallery) {
		--gap: 0.5rem;
	}
	.post-body :global(.post-callout) {
		display: flex;
		gap: 0.9rem;
		margin-block: 0.5em;
		padding: 1.1rem 1.25rem;
		border-radius: var(--radius);
		font-size: var(--step-0);
		line-height: 1.6;
	}
	.post-body :global(.post-callout[data-tone='tint']) {
		background: color-mix(in srgb, var(--accent) 10%, var(--bg));
	}
	.post-body :global(.post-callout[data-tone='line']) {
		border: var(--border-width, 1px) var(--border-style, solid)
			color-mix(in srgb, var(--ink) 18%, transparent);
	}
	.post-body :global(.post-callout-icon) {
		flex: none;
		width: 1.4rem;
		height: 1.4rem;
		margin-top: 0.1rem;
		color: var(--accent);
	}
	.post-body :global(.post-callout-text) {
		display: grid;
		gap: 0.3rem;
		min-width: 0;
	}
	.post-body :global(.post-callout-text p) {
		margin: 0;
	}
	.post-body :global(.post-callout-title) {
		font-weight: 600;
		color: var(--ink);
	}
	.post-body :global(.post-divider) {
		display: flex;
		justify-content: center;
		gap: 1.1rem;
		margin-block: 1em;
		color: var(--muted);
	}
	.post-body :global(.post-divider[data-style='line']) {
		height: 1px;
		width: min(8rem, 40%);
		margin-inline: auto;
		background: var(--line);
	}
	.post-body :global(.post-divider[data-style='space']) {
		height: 2rem;
	}
	.post-body :global(.post-button) {
		margin-block: 0.25em;
	}
</style>
