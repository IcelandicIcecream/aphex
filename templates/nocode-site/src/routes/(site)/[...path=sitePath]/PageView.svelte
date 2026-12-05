<script lang="ts">
	import PageCss from '$lib/site/PageCss.svelte';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { useSite } from '$lib/site/context';
	import { useLive } from '$lib/site/live';
	import { mergeLive, resolveLinks } from '$lib/site/resolve';
	import Blocks from '$lib/site/Blocks.svelte';
	import { pageImage, pageSummary } from '$lib/site/seo';
	import { faqJsonLd, jsonLdScript } from '$lib/site/jsonld';
	import type { Block } from '$lib/site/types';
	import type { PageData } from './$types';

	let { data }: { data: Extract<PageData, { kind: 'page' }> } = $props();
	const site = useSite();
	const live = useLive();

	// The editor's unsaved version of this page, in preview; otherwise the load's.
	const page = $derived(
		live.page && live.page.id === data.page.id
			? (resolveLinks(mergeLive(data.page, live.page.doc), site.pages) as typeof data.page)
			: data.page
	);
	const blocks = $derived((page.blocks ?? []) as Block[]);

	// Clean: in preview these carry click-to-edit markers, which a tab title would show.
	const title = $derived(
		stegaClean(
			page.seo?.metaTitle ||
				(page.slug === 'home'
					? [site.settings.name, site.settings.tagline].filter(Boolean).join(' · ')
					: `${page.title} · ${site.settings.name}`)
		)
	);
	// The owner's words when they wrote some; else what the page itself says (each page
	// its own, not one sentence repeated across the site); else the site's.
	const description = $derived(
		stegaClean(
			page.seo?.metaDescription ||
				pageSummary(blocks) ||
				site.settings.description ||
				site.settings.tagline ||
				''
		)
	);
	// The image a shared link shows: the one they chose, the page's first photo, the
	// site's, then the logo. Absolute: Facebook, iMessage and Slack ignore a path.
	const faq = $derived(faqJsonLd(stegaClean(blocks)));
	const shareImage = $derived.by(() => {
		const path =
			page.seo?.ogImage?.asset?.url ||
			(pageImage(blocks)?.asset as { url?: string } | undefined)?.url ||
			site.settings.shareImage?.asset?.url ||
			site.settings.logo?.asset?.url;
		return path ? new URL(path, site.origin).toString() : undefined;
	});
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}<meta name="description" content={description} />{/if}
	<meta property="og:type" content="website" />
	<meta property="og:title" content={stegaClean(page.seo?.metaTitle || page.title)} />
	<meta property="og:site_name" content={stegaClean(site.settings.name)} />
	{#if description}<meta property="og:description" content={description} />{/if}
	{#if shareImage}
		<meta property="og:image" content={shareImage} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
	{#if page.seo?.noIndex || site.preview}<meta name="robots" content="noindex" />{/if}
	{#if faq}{@html jsonLdScript(faq)}{/if}
</svelte:head>

<PageCss css={(page as { css?: unknown }).css} />

{#if blocks.length > 0}
	<Blocks {blocks} layout={page.layout} />
{:else}
	<section class="s-section">
		<div class="s-narrow empty">
			<h1 class="s-h2">{page.title}</h1>
			{#if site.preview}<p class="s-muted">Add blocks to this page and they’ll show here.</p>{/if}
		</div>
	</section>
{/if}

<style>
	.empty {
		display: grid;
		gap: 1rem;
		text-align: center;
	}
</style>
