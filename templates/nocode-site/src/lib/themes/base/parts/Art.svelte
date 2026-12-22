<script lang="ts">
	import { Image, type ImageValue } from '@aphexcms/cms-core/image';
	import { useSite } from '$lib/site/context';
	import type { EditAttrs } from '$lib/site/edit';
	import { hasImage } from '$lib/site/images';
	import { frame, styleOf, type FramingValue } from '$lib/site/framing';

	/**
	 * A photograph or a video in its frame, or nothing. A colour field standing
	 * in for a photograph reads as a template, so a block with no picture changes
	 * its layout instead (each block checks `hasImage`). In preview only, an empty
	 * slot says what it's for, so the owner sees where a photograph would go.
	 *
	 * A `video` plays muted and looping, with no controls, and only once the page
	 * is running and the visitor hasn't turned motion off. With an `image` too,
	 * the image is its still: drawn first, as the page's first paint, with the
	 * video over it fading in when it plays, and not downloaded at all for a
	 * visitor who keeps still. Without one, the video's first frame is the still.
	 */
	let {
		image,
		video,
		alt,
		sizes = '(max-width: 768px) 100vw, 50vw',
		ratio = '4 / 3',
		priority = false,
		href,
		shape,
		class: className = '',
		edit = {},
		framing
	}: {
		image?: ImageValue | null;
		/** The address of a video to play in the frame. */
		video?: string | null;
		alt?: string;
		sizes?: string;
		ratio?: string;
		priority?: boolean;
		/** Makes the photograph a link; it then zooms on hover inside its frame. */
		href?: string;
		/** Overrides the brand's photo shape for this one (site.css, `.s-media[data-shape]`). */
		shape?: 'square' | 'round' | 'arch' | 'circle' | 'none';
		class?: string;
		/** Click-to-edit target (site/edit.ts): an image has no text to carry one. */
		edit?: EditAttrs;
		/** The owner's photo options (site/framing.ts): fit, focus, zoom, frame, corners, colour. */
		framing?: FramingValue | null;
	} = $props();
	const site = useSite();

	const still = $derived(hasImage(image));
	const framed = $derived(frame(framing, { ratio, shape }));
	let player = $state<HTMLVideoElement>();
	let playing = $state(false);

	$effect(() => {
		const el = player;
		if (!el) return;
		const reduce = matchMedia('(prefers-reduced-motion: reduce)');
		const update = () => {
			if (reduce.matches) {
				el.pause();
				return;
			}
			// A browser that refuses autoplay (data saver, low power) rejects this;
			// the still stays, which is the right result, so there's nothing to do.
			el.play().catch(() => {});
		};
		update();
		reduce.addEventListener('change', update);
		return () => reduce.removeEventListener('change', update);
	});
</script>

{#if still || video}
	<svelte:element
		this={href ? 'a' : 'div'}
		{href}
		{...edit}
		class="s-media s-zoom {className}"
		data-shape={framed.shape}
		data-fit={framed.fit}
		data-backing={framed.backing}
		data-tone={framed.tone}
		style={styleOf(framed.vars)}
		style:aspect-ratio={framed.ratio}
	>
		{#if still}<Image value={image} {alt} {sizes} {priority} />{/if}
		{#if video}
			<video
				bind:this={player}
				src={video}
				class:over={still}
				class:playing
				muted
				loop
				playsinline
				disablepictureinpicture
				preload={still ? 'none' : 'metadata'}
				aria-hidden="true"
				onplaying={() => (playing = true)}
			></video>
		{/if}
	</svelte:element>
{:else if site.preview}
	<div {...edit} class="slot {className}" style:aspect-ratio={framed.ratio}>Add a photo here</div>
{/if}

<style>
	.slot {
		display: grid;
		place-items: center;
		border: 1.5px dashed color-mix(in srgb, var(--ink) 25%, transparent);
		border-radius: var(--radius);
		color: var(--muted);
		font-size: var(--step--1);
		background: color-mix(in srgb, var(--ink) 4%, transparent);
	}
	/* Behind words (Words on photo, a full-width photo): the label sits clear of them, at the top. */
	.slot:global(.cover) {
		place-items: start center;
		padding-top: calc(2.5rem * var(--space, 1));
		background: color-mix(in srgb, #000 45%, var(--bg, #888));
	}
</style>
