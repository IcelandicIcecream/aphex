<script lang="ts">
	import { useSite } from '$lib/site/context';
	import { resolveHead, type HeadLayout, type HeadValue } from '$lib/site/head';
	import Marked from './Marked.svelte';

	/**
	 * How every section opens: eyebrow, heading, intro, laid out by one rule
	 * (lib/site/head.ts). The owner's Heading layout wins wherever the block's
	 * layout can draw it; `allow` says what it can, `fallback` what Automatic
	 * means here (else the brand's `heads` token). `side` puts the whole opening
	 * in a column beside the content (site.css, `.s-side`). `inline`: the opening
	 * sits inside a column with more under it (a card, beside a photo), so it
	 * keeps no space of its own below. Nothing renders when all are empty.
	 */
	let {
		eyebrow,
		heading,
		intro,
		head,
		fallback,
		allow,
		inline = false,
		level = 2
	}: {
		eyebrow?: string | null;
		heading?: string | null;
		intro?: string | null;
		head?: HeadValue;
		fallback?: HeadLayout;
		allow?: HeadLayout[];
		inline?: boolean;
		level?: 1 | 2;
	} = $props();
	const site = useSite();
	// Values from a list are never stega-marked, so they compare as they are.
	const resolved = $derived(resolveHead(head, site.look.heads, { fallback, allow }));
	const layout = $derived(resolved.layout);
</script>

{#if eyebrow || heading || intro}
	<header
		class="s-head"
		class:s-inline={inline}
		class:s-center={layout === 'center'}
		class:s-split={layout === 'split' && !!intro}
		class:s-side={layout === 'side'}
		class:s-large={resolved.size === 'large'}
		class:s-display={resolved.size === 'display'}
	>
		{#if eyebrow}<p class="s-eyebrow">{eyebrow}</p>{/if}
		{#if heading}
			<svelte:element this={level === 1 ? 'h1' : 'h2'} class={level === 1 ? 's-h1' : 's-h2'}
				><Marked text={heading} /></svelte:element
			>
		{/if}
		{#if intro}<p class="s-lede">{intro}</p>{/if}
	</header>
{/if}
