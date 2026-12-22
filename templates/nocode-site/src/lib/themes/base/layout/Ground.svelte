<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ImageValue } from '@aphexcms/cms-core/image';
	import Art from '../parts/Art.svelte';
	import { scopedCss } from '$lib/site/scoped-css';
	import { ground, type StyleValue } from './ground';

	/**
	 * Any element with a style object: a container in a custom section. Draws its
	 * ground (tone, gradient, grain, pattern, photo and scrim), its frame (padding,
	 * corners, border, shadow, size, where it shows), and its own scoped CSS. The
	 * layout of the contents is the caller's (`class`, `layout`).
	 */
	let {
		style,
		key,
		class: className = '',
		layout = '',
		attrs = {},
		children
	}: {
		style: StyleValue;
		/** The node's _key: scopes its custom CSS. */
		key?: string | null;
		class?: string;
		/** The contents' layout, as inline custom properties. */
		layout?: string;
		attrs?: Record<string, string | undefined>;
		children: Snippet;
	} = $props();

	const g = $derived(ground(style));
	const css = $derived(scopedCss(key, (style as { css?: unknown } | null | undefined)?.css));
	const photo = $derived((style as { image?: ImageValue } | null | undefined)?.image);
</script>

{#if css}{@html `<style>${css}</style>`}{/if}
<div
	class="s-node {className}"
	class:s-tone={!!g.tone}
	data-tone={g.tone ?? undefined}
	data-css={css ? key : undefined}
	style={[g.vars, layout].filter(Boolean).join('; ') || undefined}
	{...g.attrs}
	{...attrs}
>
	{#if g.photo}
		<Art
			image={photo}
			video={g.video}
			ratio="auto"
			sizes="100vw"
			class="s-ground-photo"
			shape="square"
		/>
		<div class="s-ground-scrim" aria-hidden="true"></div>
	{/if}
	{@render children()}
</div>
