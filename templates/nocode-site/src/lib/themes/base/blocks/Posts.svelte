<script lang="ts">
	import { stegaClean } from '@aphexcms/visual-editing';
	import { useSite } from '$lib/site/context';
	import { BLOG_KEY, blogPath } from '$lib/site/resolve';
	import type { PostsBlock } from '$lib/site/types';
	import SectionHead from '../parts/SectionHead.svelte';
	import PostCard from '../parts/PostCard.svelte';

	/**
	 * The blog's newest posts on a page. The posts are the blog's, not the page's,
	 * so a click on one in preview opens that post. With nothing to show it draws
	 * nothing, except a note in preview saying why.
	 */
	let { block, index }: { block: PostsBlock; index: number } = $props();
	const site = useSite();
	const posts = $derived(block._posts ?? []);
	const variant = $derived(stegaClean(block.variant) || 'cards');
	const blogHref = $derived(
		block._category
			? `${blogPath(site.pages)}?category=${encodeURIComponent(block._category.slug)}`
			: blogPath(site.pages)
	);
	const blogName = $derived(site.pages[BLOG_KEY]?.title ?? site.t('blog'));
	const columns = $derived(Math.min(3, Math.max(1, posts.length)));
	const center = $derived(site.look.heads === 'center');
	const fill = $derived(posts.some((post) => post.cover?.asset));
</script>

{#if posts.length > 0}
	<section id={block.anchor || undefined} class="s-section" data-block={index}>
		<div class={variant === 'list' ? 's-narrow' : 's-container'}>
			<div class="head" class:head--center={center}>
				<SectionHead
					eyebrow={block.eyebrow}
					heading={block.heading || blogName}
					intro={block.intro}
					head={block.head}
				/>
				{#if block.showLink !== false && !center}
					<a class="s-textlink all" href={blogHref}
						>{site.t('seeAllPosts')} <span aria-hidden="true">→</span></a
					>
				{/if}
			</div>

			{#if variant === 'featured' && posts.length > 1}
				<div class="featured">
					<PostCard post={posts[0]} size="large" />
					<div class="side">
						{#each posts.slice(1) as post (post.id)}
							<PostCard {post} size="row" />
						{/each}
					</div>
				</div>
			{:else if variant === 'list'}
				<ul class="list">
					{#each posts as post (post.id)}
						<li><PostCard {post} size="plain" /></li>
					{/each}
				</ul>
			{:else}
				<ul class="s-grid" style:--cols={columns}>
					{#each posts as post (post.id)}
						<li><PostCard {post} size={posts.length === 1 ? 'row' : 'normal'} {fill} /></li>
					{/each}
				</ul>
			{/if}

			{#if block.showLink !== false && center}
				<p class="more"><a class="s-btn s-secondary" href={blogHref}>{site.t('seeAllPosts')}</a></p>
			{/if}
		</div>
	</section>
{:else if site.preview}
	<section class="s-section" data-block={index}>
		<p class="s-narrow s-muted empty">
			{block.source === 'picked'
				? 'Pick the posts to show here.'
				: block.source === 'category' && !block.category
					? 'Pick a category for this block.'
					: 'Your newest posts will show here. Write one under Posts; only published posts show on the live site.'}
		</p>
	</section>
{/if}

<style>
	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: 1rem 2rem;
	}
	.head > :global(.s-head) {
		flex: 1 1 24rem;
	}
	.head--center {
		justify-content: center;
	}
	.all {
		margin-bottom: calc(2.75rem * var(--space));
		white-space: nowrap;
	}
	.featured {
		display: grid;
		grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
		gap: calc(2.5rem * var(--space));
		align-items: start;
	}
	.side {
		display: grid;
		gap: calc(1.75rem * var(--space));
	}
	.side :global(.card--row.card--photo) {
		grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
	}
	.list {
		display: grid;
	}
	.list li {
		padding-block: 1.25rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.list li:last-child {
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.more {
		display: flex;
		justify-content: center;
		margin-top: 2.5rem;
	}
	.empty {
		text-align: center;
	}
	@media (max-width: 900px) {
		.featured {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
