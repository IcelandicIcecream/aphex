<script lang="ts">
	import ActionBar from './ActionBar.svelte';
	import type { Snippet } from 'svelte';
	import { stegaClean } from '@aphexcms/visual-editing';
	import '$lib/themes/site.css';
	import { setSite } from './context';
	import { businessJsonLd, scriptJson, websiteJsonLd } from './jsonld';
	import type { PageIndex } from './resolve';
	import type { NavPost, SiteFrame } from './types';
	import type { Look } from '$lib/themes/look';
	import { themeComponents } from '$lib/themes/registry';
	import { fontStylesheet, lookFaces, stack } from '$lib/themes/fonts';
	import { fixContrast, isDark, lookAttributes, lookStyle } from '$lib/themes/look';
	import { fontFaceCss, uploadedFamilies } from './brand-fonts';
	import { isLanguage, textDirection, translator } from '$lib/themes/i18n';
	import { verificationCode } from './verification';
	import { analyticsTags } from './analytics';
	import { canonicalUrl } from './canonical';
	import { letterIcon } from './favicon';
	import { page } from '$app/state';

	/**
	 * A site's frame: its fonts, look, header and footer around the page. Shared by
	 * real sites (src/routes/site) and theme demos (src/routes/themes/[id]), so a
	 * demo is exactly what a site on that theme looks like.
	 */
	let {
		settings,
		look,
		pages,
		preview = false,
		origin,
		latestPosts = [],
		children
	}: {
		settings: SiteFrame;
		look: Look;
		pages: PageIndex;
		preview?: boolean;
		origin: string;
		/** The newest posts, for a dropdown that shows them beside its links. */
		latestPosts?: readonly NavPost[];
		children: Snippet;
	} = $props();

	const language = $derived(isLanguage(settings.language) ? settings.language : 'en');
	const t = $derived(translator(language));
	const theme = $derived(themeComponents(settings.theme));
	// The company's own font files first; any face they don't cover comes from Bunny.
	const uploaded = $derived(uploadedFamilies(settings.brandFonts));
	const fonts = $derived(fontStylesheet(look, uploaded));
	const fontFaces = $derived(fontFaceCss(settings.brandFonts));
	const faces = $derived(lookFaces(look));
	const style = $derived(
		lookStyle(look, { heading: stack(faces.heading), body: stack(faces.body) })
	);
	const palette = $derived(fixContrast(look));
	// `<` can't appear (validation), and is stripped again here: the API is
	// reachable without the admin.
	const customCss = $derived(
		typeof settings.customCss === 'string' ? settings.customCss.replace(/</g, '') : ''
	);

	setSite({
		get settings() {
			return settings;
		},
		get look() {
			return look;
		},
		get themeId() {
			return settings.theme ?? 'plain';
		},
		get language() {
			return language;
		},
		get t() {
			return t;
		},
		get pages() {
			return pages;
		},
		get preview() {
			return preview;
		},
		get origin() {
			return origin;
		},
		get latestPosts() {
			return latestPosts;
		}
	});

	const Header = $derived(theme.Header);
	const Footer = $derived(theme.Footer);
	// Clean: for search engines, and in preview the editor marks text for click-to-edit.
	const jsonLd = $derived(scriptJson(businessJsonLd(stegaClean(settings), origin, language)));
	const websiteLd = $derived(
		scriptJson(websiteJsonLd(stegaClean(settings.name), origin, language))
	);
	// Ownership codes for Google Search Console and Bing, checked to be bare codes.
	const google = $derived(verificationCode(settings.googleVerification));
	const bing = $derived(verificationCode(settings.bingVerification));
	const ahrefs = $derived(verificationCode(settings.ahrefsVerification));
	// The owner's visitor stats, on the live site only: the editor's preview isn't a visit.
	const analytics = $derived(preview ? '' : analyticsTags(settings));
</script>

<svelte:head>
	<link rel="canonical" href={canonicalUrl(page.url)} />
	<meta property="og:url" content={canonicalUrl(page.url)} />
	{#if fonts}
		<link rel="preconnect" href="https://fonts.bunny.net" />
		<link rel="stylesheet" href={fonts} />
	{/if}
	{#if fontFaces}
		{@html `<style data-brand-fonts>${fontFaces}</style>`}
	{/if}
	{#if settings.favicon?.asset?.url}
		<link rel="icon" href={settings.favicon.asset.url} />
	{:else if preview}
		<!-- Drawn inline in preview, so it follows the colours as they're edited. -->
		<link
			rel="icon"
			href="data:image/svg+xml,{encodeURIComponent(letterIcon(settings.name, palette))}"
		/>
	{:else}
		<!-- An address, not a data: URL: search results show only an icon they can fetch. -->
		<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	{/if}
	<meta name="theme-color" content={palette.bg} />
	{#if google}<meta name="google-site-verification" content={google} />{/if}
	{#if bing}<meta name="msvalidate.01" content={bing} />{/if}
	{#if ahrefs}<meta name="ahrefs-site-verification" content={ahrefs} />{/if}
	<meta name="color-scheme" content={isDark(look) ? 'dark' : 'light'} />
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
	{@html `<script type="application/ld+json">${websiteLd}</script>`}
	{#if analytics}{@html analytics}{/if}
	{#if customCss}
		{@html `<style data-custom-css>.aphex-site{}\n${customCss}</style>`}
	{/if}
</svelte:head>

<div
	class="aphex-site {theme.className}"
	{style}
	{...lookAttributes(look)}
	dir={textDirection(language)}
>
	<a class="skip" href="#main">{t('skipToContent')}</a>
	<Header />
	<main id="main">
		{@render children()}
	</main>
	<Footer />
	<ActionBar links={settings.actionBar} />
</div>

<style>
	:global(html) {
		scroll-behavior: smooth;
	}
	:global(body) {
		margin: 0;
	}
	.skip {
		position: absolute;
		left: 1rem;
		top: -3rem;
		z-index: 300;
		padding: 0.5rem 1rem;
		background: var(--ink);
		color: var(--bg);
		border-radius: var(--radius-button);
	}
	.skip:focus {
		top: 1rem;
	}
	main {
		flex: 1;
	}
</style>
