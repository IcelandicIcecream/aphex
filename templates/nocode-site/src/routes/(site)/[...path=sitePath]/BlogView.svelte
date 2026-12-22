<script lang="ts">
	import { page as current } from '$app/state';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { useSite } from '$lib/site/context';
	import { useEdit } from '$lib/site/edit';
	import { BLOG_KEY, blogPath, postPath } from '$lib/site/resolve';
	import { canonicalUrl } from '$lib/site/canonical';
	import { breadcrumbJsonLd, jsonLdScript } from '$lib/site/jsonld';
	import { isoDate } from '$lib/site/posts';
	import PostCard from '$lib/themes/base/parts/PostCard.svelte';
	import type { PageData } from './$types';

	/**
	 * The blog's own page: its name and intro (Site settings → Blog), a filter by
	 * category when there are any, the posts in the owner's layout, and
	 * older/newer pages. Layouts (Site settings → Blog → Blog page):
	 * - featured: the newest beside its summary, the rest three to a row.
	 * - spotlight: the newest across the page, its words centred under it, the
	 *   rest two to a row with big covers.
	 * - pair: the two newest side by side, the first twice as wide, then three to a row.
	 * - list: one a row, the cover beside the words.
	 * - grid: two to a row, big covers, nothing set apart.
	 * - magazine: the newest big, the next four small beside it, then three to a row.
	 * - panels: each in a bordered panel, category and date across its top.
	 * - ruled: a grid of cells divided by hairlines, each photo whole on the page.
	 * The opening ones are for the first page of everything only.
	 * "The newest" is the featured post when the owner picked one (loadBlog puts it first).
	 */
	let { data }: { data: Extract<PageData, { kind: 'blog' }> } = $props();
	const site = useSite();
	const edit = useEdit();
	const blog = $derived(data.blog);
	const name = $derived(site.pages[BLOG_KEY]?.title ?? site.t('blog'));
	const intro = $derived(blog.category?.description || site.settings.blogIntro);
	const layout = $derived.by(() => {
		const picked = stegaClean(site.settings.blogLayout ?? '');
		return (
			(['spotlight', 'pair', 'list', 'grid', 'magazine', 'panels', 'ruled'] as const).find(
				(one) => one === picked
			) ?? 'featured'
		);
	});
	// The opening posts get more room, on the first page of everything only.
	const opening = $derived.by(() => {
		if (blog.page !== 1 || blog.category) return 0;
		if (layout === 'pair') return blog.posts.length > 3 ? 2 : 0;
		if (layout === 'magazine') return blog.posts.length > 4 ? 5 : 0;
		if (layout === 'featured' || layout === 'spotlight') return blog.posts.length > 2 ? 1 : 0;
		return 0;
	});
	const lead = $derived(opening ? blog.posts[0] : null);
	const second = $derived(opening === 2 ? blog.posts[1] : null);
	const beside = $derived(opening === 5 ? blog.posts.slice(1, 5) : []);
	const columns = $derived(layout === 'spotlight' || layout === 'grid' ? 2 : 3);
	const size = $derived(layout === 'panels' ? 'panel' : layout === 'ruled' ? 'cell' : 'normal');
	const rest = $derived(blog.posts.slice(opening));
	// With some covers, a post without one draws its own (PostCard `fill`).
	const fill = $derived(blog.posts.some((post) => post.cover?.asset));

	/** This page's address with `changes` applied, keeping the preview marker and token. */
	function href(changes: Record<string, string | number | null>) {
		const url = new URL(current.url);
		for (const [key, value] of Object.entries(changes)) {
			if (value === null || value === 1) url.searchParams.delete(key);
			else url.searchParams.set(key, String(value));
		}
		if (changes.category !== undefined) url.searchParams.delete('page');
		return `${url.pathname}${url.search}`;
	}

	const title = $derived(
		stegaClean([blog.category?.title, name, site.settings.name].filter(Boolean).join(' · '))
	);
	const description = $derived(stegaClean(intro || ''));

	// For search engines: this page as a Blog listing its posts, and where it sits
	// (Home › Blog, or Home › Blog › a category).
	const absolute = (path: string) => new URL(path, site.origin).toString();
	const blogUrl = $derived(absolute(blogPath(site.pages)));
	const jsonLd = $derived({
		'@context': 'https://schema.org',
		'@type': 'Blog',
		name: stegaClean(blog.category?.title ? `${blog.category.title} · ${name}` : name),
		...(description ? { description } : {}),
		url: canonicalUrl(current.url),
		inLanguage: site.language,
		publisher: { '@type': 'Organization', name: stegaClean(site.settings.name) },
		blogPost: blog.posts.map((post) => ({
			'@type': 'BlogPosting',
			headline: stegaClean(post.title),
			url: absolute(postPath(stegaClean(post.slug), blogPath(site.pages))),
			...(isoDate(post.date) ? { datePublished: isoDate(post.date) } : {}),
			...(post.cover?.asset?.url ? { image: absolute(post.cover.asset.url) } : {}),
			...(post.author ? { author: { '@type': 'Person', name: stegaClean(post.author) } } : {})
		}))
	});
	const breadcrumbs = $derived(
		breadcrumbJsonLd([
			{ name: stegaClean(site.settings.name), url: `${site.origin}/` },
			{ name: stegaClean(name), url: blogUrl },
			...(blog.category
				? [
						{
							name: stegaClean(blog.category.title),
							url: absolute(
								`${blogPath(site.pages)}?category=${encodeURIComponent(blog.category.slug)}`
							)
						}
					]
				: [])
		])
	);
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:type" content="website" />
	<meta property="og:title" content={title} />
	{#if description}<meta property="og:description" content={description} />{/if}
	<link
		rel="alternate"
		type="application/rss+xml"
		title={stegaClean(`${name} · ${site.settings.name}`)}
		href="{blogPath(site.pages)}/rss.xml"
	/>
	<!-- An empty blog, or a page past the last, is a thin page: kept out of results until it has posts. -->
	{#if site.preview || blog.posts.length === 0}<meta name="robots" content="noindex" />{/if}
	{#if blog.page > 1}<link rel="prev" href={href({ page: blog.page - 1 })} />{/if}
	{#if blog.page < blog.pages}<link rel="next" href={href({ page: blog.page + 1 })} />{/if}
	{#if blog.posts.length}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- scriptJson escapes every `<` -->
		{@html jsonLdScript(jsonLd)}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- scriptJson escapes every `<` -->
		{@html jsonLdScript(breadcrumbs)}
	{/if}
</svelte:head>

<section class="s-section" data-page="blog" data-layout={layout}>
	<div class="s-container">
		<header class="s-head" class:s-center={site.look.heads === 'center'}>
			{#if blog.category}<p class="s-eyebrow">{name}</p>{/if}
			<h1 class="s-h1" {...edit.settings('blogTitle')}>{blog.category?.title ?? name}</h1>
			{#if intro}<p class="s-lede">{intro}</p>{/if}
		</header>

		{#if blog.categories.length > 0}
			<nav
				class="filters"
				aria-label={site.t('categories')}
				class:filters--center={site.look.heads === 'center'}
			>
				<a
					href={href({ category: null })}
					class="filter"
					aria-current={blog.category ? undefined : 'page'}>{site.t('allPosts')}</a
				>
				{#each blog.categories as category (category.id)}
					<a
						href={href({ category: category.slug })}
						class="filter"
						aria-current={blog.category?.id === category.id ? 'page' : undefined}
						>{category.title}</a
					>
				{/each}
			</nav>
		{/if}

		{#if blog.posts.length === 0}
			<div class="nothing">
				<p class="s-lede">{site.t('noPosts')}</p>
				{#if site.preview}<p class="s-muted s-small">
						Write a post under Posts in the admin. Only published posts show on the live site.
					</p>{/if}
			</div>
		{:else}
			{#if lead && beside.length}
				<div class="lead magazine">
					<PostCard post={lead} size="large" level={2} {fill} />
					<ul>
						{#each beside as post (post.id)}
							<li><PostCard {post} level={2} {fill} /></li>
						{/each}
					</ul>
				</div>
			{:else if lead && second}
				<div class="lead pair">
					<PostCard post={lead} size="large" level={2} {fill} />
					<PostCard post={second} size="tall" level={2} {fill} />
				</div>
			{:else if lead}
				<div class="lead lead--{layout}">
					<PostCard
						post={lead}
						size={layout === 'spotlight' ? 'spotlight' : 'large'}
						level={2}
						{fill}
					/>
				</div>
			{/if}
			{#if rest.length > 0}
				{#if layout === 'list'}
					<ul class="rows">
						{#each rest as post (post.id)}
							<li><PostCard {post} size="row" level={2} /></li>
						{/each}
					</ul>
				{:else}
					<ul class="s-grid posts posts--{layout}" style:--cols={columns}>
						{#each rest as post (post.id)}
							<li><PostCard {post} {size} level={2} {fill} /></li>
						{/each}
					</ul>
				{/if}
			{/if}
		{/if}

		{#if blog.pages > 1}
			<nav class="pager" aria-label={site.t('pageOf', { page: blog.page, pages: blog.pages })}>
				{#if blog.page > 1}
					<a class="s-btn s-secondary s-small-btn" href={href({ page: blog.page - 1 })}
						><span aria-hidden="true">←</span> {site.t('newerPosts')}</a
					>
				{:else}<span></span>{/if}
				<span class="s-muted s-small"
					>{site.t('pageOf', { page: blog.page, pages: blog.pages })}</span
				>
				{#if blog.page < blog.pages}
					<a class="s-btn s-secondary s-small-btn" href={href({ page: blog.page + 1 })}
						>{site.t('olderPosts')} <span aria-hidden="true">→</span></a
					>
				{:else}<span></span>{/if}
			</nav>
		{/if}
	</div>
</section>

<style>
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: calc(2.5rem * var(--space));
	}
	.filters--center {
		justify-content: center;
	}
	.filter {
		padding: 0.4rem 0.95rem;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: 999px;
		color: var(--ink);
		font-size: 0.9375rem;
		text-decoration: none;
		transition:
			background-color 120ms var(--ease),
			border-color 120ms var(--ease);
	}
	.filter:hover {
		border-color: color-mix(in srgb, var(--ink) 40%, transparent);
	}
	.filter[aria-current='page'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--bg);
	}
	.lead {
		margin-bottom: calc(3.5rem * var(--space));
	}
	.lead--featured :global(.card--large.card--photo) {
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		align-items: center;
		gap: calc(2.5rem * var(--space));
	}
	.lead--spotlight {
		margin-bottom: calc(5rem * var(--space));
	}
	.pair {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
		gap: calc(1.5rem * var(--space));
		align-items: start;
	}
	.posts {
		row-gap: calc(3rem * var(--space));
	}
	.posts--grid {
		row-gap: calc(4rem * var(--space));
	}
	.posts--grid :global(.title) {
		font-size: var(--step-3);
	}
	.posts--panels {
		row-gap: calc(1.5rem * var(--space));
	}
	/* A row of panels at one height, the tallest's. */
	.posts--panels > li,
	.posts--ruled > li {
		display: grid;
	}
	/* Ruled: the cells share their hairlines, the grid closed on every side. */
	.posts--ruled {
		gap: 0;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-left: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.posts--ruled > li {
		border-right: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	/* Magazine: the newest big on the left, four small in a square beside it. */
	.magazine {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		gap: calc(2rem * var(--space));
		align-items: start;
	}
	.magazine ul {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: calc(2rem * var(--space)) calc(1.25rem * var(--space));
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.magazine ul :global(.minutes) {
		display: none;
	}
	.magazine ul :global(.excerpt) {
		display: none;
	}
	.rows {
		display: grid;
		gap: calc(2.5rem * var(--space));
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.rows > li + li {
		padding-top: calc(2.5rem * var(--space));
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.nothing {
		display: grid;
		gap: 0.5rem;
		padding-block: 3rem;
		text-align: center;
		justify-items: center;
	}
	.pager {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 1rem;
		margin-top: calc(4rem * var(--space));
	}
	.pager > :last-child {
		justify-self: end;
	}
	@media (max-width: 760px) {
		.lead--featured :global(.card--large.card--photo),
		.magazine,
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}
		.pager {
			grid-template-columns: 1fr 1fr;
		}
		.pager > .s-muted {
			display: none;
		}
	}
</style>
