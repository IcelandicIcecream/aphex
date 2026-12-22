<script lang="ts">
	import { readingTime } from '$lib/blog/reading-time';
	import PostCard from '$lib/blog/PostCard.svelte';
	import Seo from '$lib/blog/Seo.svelte';
	import { usePreview, stegaClean } from '@aphexcms/visual-editing';
	import { Image } from '@aphexcms/cms-core/image';
	import type { SiteSettings } from '$lib/generated-types';

	let { data } = $props();
	const ve = usePreview();

	const posts = $derived(data.posts);
	const settings = $derived(ve.live<SiteSettings | null>(data.settings, { type: 'siteSettings' }));
	const featured = $derived(posts[0] ?? null);
	const rest = $derived(posts.slice(1));

	// Home hero — editor-controlled via Site Settings → Home, with the studio's
	// default copy as a fallback so a fresh site still reads well.
	const heroEyebrow = $derived(settings?.heroEyebrow || 'The Journal');
	const heroTitle = $derived(settings?.heroTitle || 'Stories from\nthe studio.');
	const heroSubtitle = $derived(
		settings?.heroSubtitle ||
			'Essays on craft, process, and the work in progress — written by the people making it.'
	);
	const heroImage = $derived(ve.image(settings?.heroImage));
	// Strip stega metadata before matching the layout keyword, else in-editor drafts
	// never match and always fall back to 'split'.
	const heroLayout = $derived(stegaClean(settings?.heroLayout || '') || 'split');
	// The hero's rendered width depends on which layout the editor picked, and the
	// three differ by ~4x — an overlay hero is full-bleed, a split hero is half a
	// column. One conservative `sizes` for all three would either over-fetch on
	// split or under-fetch on overlay, so it's derived alongside the layout.
	const heroSizes = $derived(
		heroLayout === 'overlay'
			? '100vw'
			: heroLayout === 'banner'
				? '(max-width: 640px) calc(100vw - 2.5rem), (max-width: 72rem) calc(100vw - 4rem), 1088px'
				: '(max-width: 820px) calc(100vw - 4rem), (max-width: 72rem) calc((100vw - 7.5rem) * 0.475), 490px'
	);

	function formatDate(dateStr: string | null | undefined) {
		if (!dateStr) return null;
		return new Date(dateStr).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric'
		});
	}
</script>

<Seo
	title="Stories"
	description={settings?.tagline ?? 'Field notes, essays, and dispatches from the studio.'}
/>

<section class="masthead masthead--{heroImage.src ? heroLayout : 'text'}">
	{#if heroImage.src}
		<div class="masthead__media">
			<!-- Above the fold on the site's front page: the LCP image, so `priority`. -->
			<Image
				value={settings?.heroImage}
				alt={heroImage.alt || heroTitle}
				sizes={heroSizes}
				priority
			/>
		</div>
	{/if}
	<div class="masthead__text">
		<p class="eyebrow">{heroEyebrow}</p>
		<h1>{heroTitle}</h1>
		<p class="masthead__sub">{heroSubtitle}</p>
	</div>
</section>

{#if posts.length === 0}
	<div class="empty">
		<p>No published stories yet.</p>
		<a href="/admin">Open the studio to write one →</a>
	</div>
{:else}
	{#if featured}
		{@const cover = ve.image(featured.coverImage)}
		<!-- App-level list item (not a stored reference): make it click-to-edit its
		     post in the studio preview. No-op outside preview. -->
		<a
			class="featured"
			href="/blog/{featured.slug}"
			{...ve.edit({ id: featured.id, type: 'blog_post' })}
		>
			{#if cover.src}
				<div class="featured__media">
					<!-- Second image down and often still in the first viewport, but the
					     hero already holds `priority`; two eager LCP candidates compete. -->
					<Image
						value={featured.coverImage}
						alt={cover.alt || featured.title}
						sizes="(max-width: 820px) calc(100vw - 4rem), (max-width: 72rem) calc((100vw - 7.5rem) * 0.476), 491px"
						crop="landscape"
					/>
				</div>
			{/if}
			<div class="featured__body">
				<p class="meta">
					<span class="meta__tag">Featured</span>
					{#if featured.postDate}<time datetime={featured.postDate}
							>{formatDate(featured.postDate)}</time
						>{/if}
					<span class="meta__dot">·</span>
					<span>{readingTime(featured.content)}</span>
				</p>
				<h2>{featured.title ?? 'Untitled'}</h2>
				{#if featured.excerpt}<p class="featured__excerpt">{featured.excerpt}</p>{/if}
				<span class="readlink">Read story</span>
			</div>
		</a>
	{/if}

	{#if rest.length > 0}
		<div class="rule"></div>
		<div class="grid">
			{#each rest as post}
				<PostCard {post} tagMap={data.tagMap} />
			{/each}
		</div>
	{/if}
{/if}

<style>
	.masthead {
		max-width: 72rem;
		margin: 0 auto;
		padding: 5rem 2rem 3.5rem;
	}
	.masthead__media {
		overflow: hidden;
		border-radius: 14px;
		background: var(--rule-soft);
	}
	/* :global — <Image> renders the <img>, so it carries no scoping class. */
	.masthead__media :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* ── Split: headline left, image right ── */
	.masthead--split {
		display: grid;
		grid-template-columns: 1.05fr 0.95fr;
		gap: 3.5rem;
		align-items: center;
	}
	.masthead--split .masthead__text {
		order: -1;
	}
	.masthead--split .masthead__media {
		aspect-ratio: 5 / 4;
	}

	/* ── Banner: headline above a wide image ── */
	.masthead--banner {
		display: flex;
		flex-direction: column;
	}
	.masthead--banner .masthead__text {
		order: -1;
		margin-bottom: 2.5rem;
	}
	.masthead--banner .masthead__media {
		aspect-ratio: 21 / 9;
	}

	/* ── Overlay: headline set over the image ── */
	.masthead--overlay {
		position: relative;
		display: grid;
		align-items: end;
		min-height: min(70vh, 34rem);
		padding: 0;
		border-radius: 18px;
		overflow: hidden;
		margin-top: 2.5rem;
	}
	.masthead--overlay .masthead__media {
		position: absolute;
		inset: 0;
		border-radius: 0;
		z-index: 0;
	}
	.masthead--overlay .masthead__media::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			200deg,
			color-mix(in srgb, #000 8%, transparent) 0%,
			color-mix(in srgb, #000 66%, transparent) 100%
		);
	}
	.masthead--overlay .masthead__text {
		position: relative;
		z-index: 1;
		padding: clamp(2rem, 5vw, 4rem);
		max-width: 44rem;
	}
	.masthead--overlay .eyebrow {
		color: color-mix(in srgb, #fff 78%, transparent);
	}
	.masthead--overlay h1,
	.masthead--overlay .masthead__sub {
		color: #fff;
	}
	.eyebrow {
		font-size: 0.78rem;
		font-weight: 600;
		letter-spacing: 0.18em;
		text-transform: uppercase;
		color: var(--accent-ink);
		margin: 0 0 1.25rem;
	}
	.masthead h1 {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: clamp(2.75rem, 7vw, 5rem);
		line-height: 0.98;
		letter-spacing: -0.035em;
		margin: 0;
		color: var(--ink);
		white-space: pre-line;
	}
	.masthead__sub {
		margin: 1.5rem 0 0;
		max-width: 32rem;
		font-size: 1.18rem;
		line-height: 1.55;
		color: var(--ink-soft);
	}

	/* ---- Featured ---- */
	.featured {
		max-width: 72rem;
		margin: 0 auto;
		padding: 1rem 2rem 0;
		display: grid;
		grid-template-columns: 1.1fr 1fr;
		gap: 3.5rem;
		align-items: center;
		text-decoration: none;
		color: inherit;
	}
	.featured__media {
		overflow: hidden;
		border-radius: 12px;
		background: var(--rule-soft);
	}
	/* :global — <Image> renders the <img>. Its `crop` shapes it; this only animates. */
	.featured__media :global(img) {
		transition: transform 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
	}
	.featured:hover .featured__media :global(img) {
		transform: scale(1.03);
	}
	.featured__body h2 {
		font-family: var(--font-display);
		font-weight: 600;
		font-size: clamp(2rem, 3.6vw, 3rem);
		line-height: 1.04;
		letter-spacing: -0.03em;
		margin: 0.9rem 0 0;
		color: var(--ink);
	}
	.featured__excerpt {
		margin: 1.1rem 0 0;
		font-size: 1.08rem;
		line-height: 1.6;
		color: var(--ink-soft);
		max-width: 30rem;
	}
	.readlink {
		display: inline-block;
		margin-top: 1.6rem;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--accent-ink);
		border-bottom: 1.5px solid color-mix(in srgb, var(--accent) 35%, transparent);
		padding-bottom: 2px;
		transition: border-color 0.2s ease;
	}
	.featured:hover .readlink {
		border-color: var(--accent);
	}

	/* ---- Meta line ---- */
	.meta {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		font-size: 0.82rem;
		color: var(--ink-faint);
		margin: 0;
	}
	.meta__dot {
		opacity: 0.5;
	}
	.meta__tag {
		font-weight: 600;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		font-size: 0.68rem;
		color: var(--accent-ink);
		background: color-mix(in srgb, var(--accent) 12%, transparent);
		padding: 0.2rem 0.5rem;
		border-radius: 999px;
	}

	/* ---- Rule ---- */
	.rule {
		max-width: 72rem;
		margin: 4.5rem auto 0;
		border-top: 1px solid var(--rule-soft);
	}

	/* ---- Grid ---- */
	.grid {
		max-width: 72rem;
		margin: 0 auto;
		padding: 3.5rem 2rem 0;
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 3rem 3.5rem;
	}

	/* ---- Empty ---- */
	.empty {
		max-width: 72rem;
		margin: 0 auto;
		padding: 2rem;
		text-align: center;
	}
	.empty p {
		color: var(--ink-soft);
		font-size: 1.1rem;
	}
	.empty a {
		display: inline-block;
		margin-top: 0.75rem;
		color: var(--accent-ink);
		font-weight: 600;
		text-decoration: none;
	}

	@media (max-width: 820px) {
		.masthead--split {
			grid-template-columns: 1fr;
			gap: 2rem;
		}
		.masthead--split .masthead__media {
			aspect-ratio: 16 / 9;
		}
		.masthead--split .masthead__text {
			order: 0;
		}
		.masthead--overlay {
			min-height: min(72vh, 30rem);
		}
		.featured {
			grid-template-columns: 1fr;
			gap: 1.75rem;
		}
		.grid {
			grid-template-columns: 1fr;
			gap: 2.75rem;
		}
	}
	@media (max-width: 640px) {
		.masthead,
		.featured,
		.grid,
		.rule {
			padding-left: 1.25rem;
			padding-right: 1.25rem;
		}
		.masthead {
			padding-top: 3.5rem;
		}
		/* Overlay draws its own inset padding on the text; keep the image full-bleed. */
		.masthead--overlay {
			padding: 0;
		}
	}
</style>
