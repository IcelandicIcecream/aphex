<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { MarkComponentProps } from '@portabletext/svelte';
	import { safeHref } from '$lib/site/resolve';

	let {
		portableText,
		children
	}: {
		portableText: MarkComponentProps<{
			_type: 'link';
			linkType?: string;
			href?: string;
			_href?: string;
			blank?: boolean;
		}>;
		children: Snippet;
	} = $props();
	// `_href`: the page, post or blog it names, resolved by the load (resolveLinks).
	// None for a link from before it could name one: its `href` is the URL.
	const href = $derived(
		portableText.value?.linkType ? portableText.value._href : safeHref(portableText.value?.href)
	);
	const external = $derived(Boolean(href && /^https?:/.test(href)));
	const newTab = $derived(external || portableText.value?.blank === true);
</script>

{#if href}
	<a {href} target={newTab ? '_blank' : undefined} rel={newTab ? 'noopener noreferrer' : undefined}
		>{@render children()}</a
	>
{:else}{@render children()}{/if}
