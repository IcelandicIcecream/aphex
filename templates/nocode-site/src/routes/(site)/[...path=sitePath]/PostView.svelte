<script lang="ts">
	import PageCss from '$lib/site/PageCss.svelte';
	import { stegaClean, usePreview } from '@aphexcms/visual-editing';
	import { Image } from '@aphexcms/cms-core/image';
	import { useSite } from '$lib/site/context';
	import { useLive } from '$lib/site/live';
	import { BLOG_KEY, blogPath, mergeLive, postPath, resolveLinks } from '$lib/site/resolve';
	import {
		bodyText,
		formatPostDate,
		isoDate,
		postHeadings,
		readingMinutes,
		updatedDate
	} from '$lib/site/posts';
	import PostContents from '$lib/themes/base/parts/post/PostContents.svelte';
	import { hasImage } from '$lib/site/images';
	import { useEdit } from '$lib/site/edit';
	import { breadcrumbJsonLd, jsonLdScript } from '$lib/site/jsonld';
	import type { SitePost } from '$lib/site/types';
	import Art from '$lib/themes/base/parts/Art.svelte';
	import PostBody from '$lib/themes/base/parts/post/PostBody.svelte';
	import PostCard from '$lib/themes/base/parts/PostCard.svelte';
	import type { PageData } from './$types';

	/**
	 * A post: made for reading. Its category and date over the title, the summary
	 * as a lede, the cover wider than the text, the body at a reading measure, then
	 * a way to share it, the posts either side, and three to read next.
	 */
	let { data }: { data: Extract<PageData, { kind: 'post' }> } = $props();
	const site = useSite();
	const live = useLive();
	const ve = usePreview();
	const edit = useEdit();

	// The editor's unsaved version of this post, in preview; otherwise the load's.
	const post = $derived(
		(live.post && live.post.id === data.post.id
			? resolveLinks(mergeLive(data.post, live.post.doc), site.pages)
			: data.post) as SitePost & {
			id: string;
			seo?: {
				metaTitle?: string;
				metaDescription?: string;
				noIndex?: boolean;
				ogImage?: { asset?: { url?: string } };
			};
		}
	);
	const blogName = $derived(site.pages[BLOG_KEY]?.title ?? site.t('blog'));
	const blog = $derived(blogPath(site.pages));
	const date = $derived(formatPostDate(post.date, site.language));
	// Republished a day or more after it was written: when, beside the written date.
	const updated = $derived(updatedDate(post.date, data.modified));
	const updatedLabel = $derived(updated ? formatPostDate(updated, site.language) : undefined);
	const minutes = $derived(readingMinutes(post.body));
	// A contents list for a post with three or more headings: beside the text, or folded above it.
	const headings = $derived(postHeadings(post.body));
	const withContents = $derived(headings.length >= 3);
	// Who wrote it: the author profile picked on it (the load resolves it).
	const writer = $derived(data.author ?? null);
	const author = $derived(stegaClean(writer?.name ?? '').trim());
	const coverEdit = $derived(ve.documentType === 'post' ? ve.edit({ field: 'cover' }) : {});
	const href = $derived(postPath(stegaClean(post.slug ?? ''), blog));
	// Where the cover goes: the post's own choice, else Site settings → Layouts → Blog: under the title, over it, or only on lists and shares.
	const coverAt = $derived.by(() => {
		const valid = (value: unknown) =>
			(['title', 'cover', 'none'] as const).find((one) => one === stegaClean(value ?? ''));
		return valid(post.layout) ?? valid(site.settings.postLayout) ?? 'title';
	});

	const title = $derived(
		stegaClean(post.seo?.metaTitle || `${post.title} · ${site.settings.name}`)
	);
	const description = $derived(
		stegaClean(post.seo?.metaDescription || post.excerpt || bodyText(post.body).slice(0, 160) || '')
	);
	const shareImage = $derived(
		post.seo?.ogImage?.asset?.url ||
			post.cover?.asset?.url ||
			site.settings.shareImage?.asset?.url ||
			site.settings.logo?.asset?.url
	);
	const absolute = (path: string | undefined) =>
		path ? new URL(path, site.origin).toString() : undefined;

	const words = $derived(bodyText(post.body).split(/\s+/).filter(Boolean).length);
	// What the share picture shows, for screen readers on the sites it's shared to.
	const shareAlt = $derived.by(() => {
		const image = post.seo?.ogImage?.asset?.url
			? post.seo.ogImage
			: post.cover?.asset?.url
				? post.cover
				: null;
		return stegaClean(image?.alt || image?.asset?.alt || '');
	});
	const authorImage = $derived(
		writer?.photo?.asset?.url ? absolute(writer.photo.asset.url) : undefined
	);

	const jsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'BlogPosting',
		headline: stegaClean(post.title),
		description: description || undefined,
		image: absolute(shareImage),
		datePublished: isoDate(post.date),
		dateModified: data.modified ?? isoDate(post.date),
		author: author
			? {
					'@type': 'Person',
					name: author,
					...(writer?.role ? { jobTitle: stegaClean(writer.role) } : {}),
					...(authorImage ? { image: authorImage } : {})
				}
			: { '@type': 'Organization', name: stegaClean(site.settings.name) },
		publisher: {
			'@type': 'Organization',
			name: stegaClean(site.settings.name),
			...(site.settings.logo?.asset?.url ? { logo: absolute(site.settings.logo.asset.url) } : {})
		},
		mainEntityOfPage: absolute(href),
		isPartOf: { '@type': 'Blog', name: stegaClean(blogName), url: absolute(blog) },
		...(data.category ? { articleSection: stegaClean(data.category.title) } : {}),
		...(words ? { wordCount: words } : {}),
		inLanguage: site.language
	});
	// Home › Blog › its category › the post.
	const breadcrumbs = $derived(
		breadcrumbJsonLd([
			{ name: stegaClean(site.settings.name), url: `${site.origin}/` },
			{ name: stegaClean(blogName), url: absolute(blog) ?? '' },
			...(data.category
				? [
						{
							name: stegaClean(data.category.title),
							url: absolute(`${blog}?category=${encodeURIComponent(data.category.slug)}`) ?? ''
						}
					]
				: []),
			{ name: stegaClean(post.title ?? ''), url: absolute(href) ?? '' }
		])
	);

	// Where the post can be shared: each site's own share address, with this post's.
	const shareTo = $derived.by(() => {
		const url = encodeURIComponent(absolute(href) ?? '');
		const text = encodeURIComponent(stegaClean(post.title ?? ''));
		return [
			{
				site: 'LinkedIn',
				href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
				icon: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4V21H3V9.75Zm6.5 0h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.03c0-1.2-.02-2.74-1.67-2.74-1.67 0-1.93 1.3-1.93 2.65V21h-4V9.75Z'
			},
			{
				site: 'Facebook',
				href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
				icon: 'M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3C16.7 2.2 15.6 2 14.3 2 11.6 2 10 3.6 10 6.6v1.9H7.3V12H10v10h4V12h2.8l.4-3.5H14Z'
			},
			{
				site: 'X',
				href: `https://x.com/intent/post?url=${url}&text=${text}`,
				icon: 'M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.77L17.75 3Zm-1.08 16.2h1.7L7.4 4.73H5.58l11.1 14.47Z'
			}
		];
	});
	const mailTo = $derived(
		`mailto:?subject=${encodeURIComponent(stegaClean(post.title ?? ''))}&body=${encodeURIComponent(absolute(href) ?? '')}`
	);

	let copied = $state(false);
	async function share() {
		const url = absolute(href) ?? location.href;
		if (navigator.share && matchMedia('(pointer: coarse)').matches) {
			await navigator.share({ title: stegaClean(post.title), url }).catch(() => {});
			return;
		}
		await navigator.clipboard.writeText(url);
		copied = true;
		setTimeout(() => (copied = false), 1800);
	}
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:type" content="article" />
	<meta property="og:title" content={stegaClean(post.seo?.metaTitle || post.title)} />
	<meta property="og:site_name" content={stegaClean(site.settings.name)} />
	{#if description}<meta property="og:description" content={description} />{/if}
	{#if isoDate(post.date)}<meta
			property="article:published_time"
			content={isoDate(post.date)}
		/>{/if}
	{#if data.modified}<meta property="article:modified_time" content={data.modified} />{/if}
	{#if shareImage}
		<meta property="og:image" content={absolute(shareImage)} />
		{#if shareAlt}<meta property="og:image:alt" content={shareAlt} />{/if}
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
	<link
		rel="alternate"
		type="application/rss+xml"
		title={stegaClean(`${blogName} · ${site.settings.name}`)}
		href="{blog}/rss.xml"
	/>
	{#if post.seo?.noIndex || site.preview}<meta name="robots" content="noindex" />{/if}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- scriptJson escapes every `<` -->
	{@html jsonLdScript(jsonLd)}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- scriptJson escapes every `<` -->
	{@html jsonLdScript(breadcrumbs)}
</svelte:head>

<PageCss css={(post as { css?: unknown }).css} />

{#snippet shareRow()}
	<div class="share">
		{#each shareTo as to (to.site)}
			<a
				class="share-btn"
				href={to.href}
				target="_blank"
				rel="noopener noreferrer"
				aria-label={site.t('shareOn', { site: to.site })}
				title={site.t('shareOn', { site: to.site })}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d={to.icon} fill="currentColor" /></svg>
			</a>
		{/each}
		<a
			class="share-btn"
			href={mailTo}
			aria-label={site.t('shareByEmail')}
			title={site.t('shareByEmail')}
		>
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6 8.5-6" /></svg
			>
		</a>
		<button
			type="button"
			class="share-btn"
			onclick={share}
			aria-label={copied ? site.t('linkCopied') : site.t('copyLink')}
			title={copied ? site.t('linkCopied') : site.t('copyLink')}
		>
			{#if copied}
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="2"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg
				>
			{:else}
				<svg
					viewBox="0 0 24 24"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
					><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path
						d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"
					/></svg
				>
			{/if}
		</button>
	</div>
{/snippet}

{#snippet avatar(large = false)}
	<span class="avatar" class:avatar--large={large} aria-hidden="true">
		{#if hasImage(writer?.photo)}<Image
				value={writer?.photo}
				alt=""
				sizes={large ? '4.5rem' : '2.5rem'}
			/>{:else}{author.charAt(0).toUpperCase()}{/if}
	</span>
{/snippet}

{#snippet coverPhoto()}
	{#if hasImage(post.cover)}
		<div class="cover">
			<Art
				image={post.cover}
				ratio="16 / 9"
				sizes="(max-width: 768px) 100vw, 64rem"
				priority
				edit={coverEdit}
				alt={stegaClean(post.title)}
				framing={post.coverFraming}
			/>
		</div>
	{:else if site.preview}
		<div class="cover"><Art image={null} ratio="21 / 9" edit={coverEdit} /></div>
	{/if}
{/snippet}

<article
	class="post"
	data-page="post"
	data-cover={coverAt}
	class:post--cover-first={coverAt === 'cover'}
>
	{#if coverAt === 'cover'}{@render coverPhoto()}{/if}
	<header class="s-section intro">
		<div class="s-narrow head">
			<p class="crumbs s-small">
				<a class="s-textlink" href={blog}>{blogName}</a>
				{#if data.category}
					<span aria-hidden="true">/</span>
					<a class="s-textlink" href="{blog}?category={encodeURIComponent(data.category.slug)}"
						>{data.category.title}</a
					>
				{/if}
			</p>
			<h1 class="s-h1 title">{post.title}</h1>
			{#if post.excerpt}<p class="s-lede">{post.excerpt}</p>{/if}
			<div class="byline s-small">
				{#if author}{@render avatar()}{/if}
				<p class="facts">
					{#if author}<span class="who">{site.t('byAuthor', { name: writer?.name ?? '' })}</span
						>{/if}
					<span class="s-muted when">
						{#if date}<time datetime={isoDate(post.date)}>{date}</time>{/if}
						{#if updatedLabel}<span>{site.t('updatedOn', { date: updatedLabel })}</span>{/if}
						<span>{site.t('minRead', { count: minutes })}</span>
					</span>
				</p>
			</div>
			{@render shareRow()}
		</div>
	</header>

	{#if coverAt === 'title'}{@render coverPhoto()}{/if}

	<div class="reading" class:reading--contents={withContents}>
		{#if withContents}<aside class="side-contents"><PostContents {headings} /></aside>{/if}
		<div class="s-narrow body">
			{#if Array.isArray(post.body) && post.body.length > 0}
				<PostBody value={post.body} edit={edit.inBody('post', 'body', post.body)} />
			{:else if site.preview}
				<p class="s-muted">Write your post in the editor and it shows here as you type.</p>
			{/if}

			<footer class="end">
				{#if writer?.bio}
					<section class="about" aria-label={site.t('aboutAuthor')} data-part="author">
						{@render avatar(true)}
						<div class="about-text">
							<p class="s-small s-muted about-label">{site.t('writtenBy')}</p>
							<p class="about-name">
								{writer.name}{#if writer.role}<span class="s-muted">, {writer.role}</span>{/if}
							</p>
							<p class="about-bio">{writer.bio}</p>
						</div>
					</section>
				{/if}
				{@render shareRow()}
				{#if data.newer || data.older}
					<nav class="sides" aria-label={blogName}>
						{#if data.newer}
							<a href={postPath(stegaClean(data.newer.slug), blog)} class="side">
								<span class="s-small s-muted">← {site.t('newerPost')}</span>
								<span class="s-h3">{data.newer.title}</span>
							</a>
						{:else}<span></span>{/if}
						{#if data.older}
							<a href={postPath(stegaClean(data.older.slug), blog)} class="side side--older">
								<span class="s-small s-muted">{site.t('olderPost')} →</span>
								<span class="s-h3">{data.older.title}</span>
							</a>
						{/if}
					</nav>
				{/if}
			</footer>
		</div>
	</div>
</article>

{#if data.readNext.length > 0}
	<section class="s-section next" data-part="read-next">
		<div class="s-container">
			<header class="next-head">
				<h2 class="s-h2">{site.t('readNext')}</h2>
				<a class="s-textlink" href={blog}
					>{site.t('backToBlog', { blog: blogName })} <span aria-hidden="true">→</span></a
				>
			</header>
			<ul class="s-grid" style:--cols={3}>
				{#each data.readNext as next (next.id)}
					<li><PostCard post={next} fill={data.readNext.some((post) => post.cover?.asset)} /></li>
				{/each}
			</ul>
		</div>
	</section>
{/if}

<style>
	.post {
		overflow-x: clip;
	}
	.intro {
		padding-bottom: calc(2.5rem * var(--space));
	}
	.head {
		display: grid;
		gap: 1.1rem;
		text-align: center;
		justify-items: center;
	}
	.head :global(.s-lede) {
		margin-inline: auto;
	}
	.crumbs {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
		color: var(--muted);
	}
	.title {
		font-size: clamp(2.3rem, 5.2vw, 4rem);
		line-height: 1.06;
		text-wrap: balance;
	}
	.byline {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		margin-top: 0.4rem;
	}
	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 2.5rem;
		height: 2.5rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent, #fff);
		font-family: var(--font-heading);
		font-size: var(--step-0);
	}
	.avatar :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.avatar:has(:global(img)) {
		overflow: hidden;
		background: var(--surface, var(--line));
	}
	.avatar--large {
		width: 4.5rem;
		height: 4.5rem;
		font-size: var(--step-2);
	}
	.about {
		display: flex;
		align-items: start;
		gap: 1.25rem;
		width: 100%;
		padding-bottom: 2rem;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.about-text {
		display: grid;
		gap: 0.35rem;
		min-width: 0;
	}
	.about-text p {
		margin: 0;
	}
	.about-label {
		text-transform: uppercase;
		letter-spacing: 0.08em;
	}
	.about-name {
		font-family: var(--font-heading);
		font-size: var(--step-1);
		color: var(--ink);
	}
	.about-bio {
		color: var(--muted);
		max-width: 36rem;
	}
	.facts {
		display: grid;
		gap: 0.1rem;
		margin: 0;
		text-align: start;
	}
	.byline:not(:has(.avatar)) .facts {
		text-align: center;
	}
	.who {
		color: var(--ink);
		font-weight: 600;
	}
	.when {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.6rem;
	}
	.when > * + *::before {
		content: '·';
		margin-inline-end: 0.6rem;
	}
	.share {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
	}
	.share-btn {
		display: grid;
		place-items: center;
		width: 2.5rem;
		height: 2.5rem;
		padding: 0;
		border: var(--border-width, 1px) var(--border-style, solid)
			color-mix(in srgb, var(--ink) 22%, transparent);
		border-radius: 999px;
		background: none;
		color: var(--ink);
		cursor: pointer;
		transition:
			background-color 150ms var(--ease),
			border-color 150ms var(--ease),
			color 150ms var(--ease);
	}
	.share-btn:hover {
		border-color: var(--ink);
		background: var(--ink);
		color: var(--bg);
	}
	.share-btn svg {
		width: 1rem;
		height: 1rem;
	}
	/* With a contents list: it beside the text on a wide screen, the text where it always is. */
	.reading--contents {
		display: grid;
		width: min(82rem, 100% - var(--gutter, 2.5rem));
		margin-inline: auto;
		grid-template-columns: minmax(0, 1fr) min(var(--narrow, 44rem), 100%) minmax(0, 1fr);
		column-gap: calc(3rem * var(--space));
		align-items: start;
	}
	.reading--contents .body {
		grid-column: 2;
		grid-row: 1;
		width: 100%;
		margin-inline: 0;
	}
	/* Beside a contents list, a wider photo keeps to the text's width instead of running under the list. */
	@media (min-width: 1181px) {
		.reading.reading--contents :global(.post-body .post-wide) {
			width: 100%;
			margin-inline: 0;
		}
	}
	.side-contents {
		grid-column: 1;
		grid-row: 1;
		justify-self: start;
		width: min(15rem, 100%);
		height: 100%;
	}
	@media (max-width: 1180px) {
		.reading--contents {
			display: block;
		}
		.side-contents {
			/* Its box is already inside the page's margins: as wide as the text. */
			width: min(44rem, 100%);
			margin: 0 auto calc(2rem * var(--space));
		}
	}
	.cover {
		width: min(64rem, 100% - var(--gutter, 2.5rem));
		margin-inline: auto;
		margin-bottom: calc(3rem * var(--space));
	}
	.post--cover-first .cover {
		margin-top: calc(2rem * var(--space));
		margin-bottom: 0;
	}
	.body {
		padding-bottom: var(--section-y);
	}
	.end {
		display: grid;
		gap: 2rem;
		margin-top: calc(3.5rem * var(--space));
		padding-top: 2rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
		justify-items: start;
	}
	.end .share {
		justify-content: start;
	}
	.sides {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1.5rem;
		width: 100%;
	}
	.side {
		display: grid;
		gap: 0.3rem;
		color: inherit;
		text-decoration: none;
	}
	.side:hover .s-h3 {
		text-decoration: underline;
		text-underline-offset: 0.18em;
		text-decoration-thickness: 1px;
	}
	.side--older {
		grid-column: 2;
		text-align: end;
	}
	.next-head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: calc(2.75rem * var(--space));
	}
	@media (max-width: 640px) {
		.avatar--large {
			width: 3.25rem;
			height: 3.25rem;
			font-size: var(--step-1);
		}
		.about {
			gap: 1rem;
		}
		.sides {
			grid-template-columns: minmax(0, 1fr);
		}
		.side--older {
			grid-column: auto;
		}
	}
</style>
