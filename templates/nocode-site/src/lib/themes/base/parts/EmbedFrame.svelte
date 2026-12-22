<script lang="ts">
	import type { EditAttrs } from '$lib/site/edit';

	/**
	 * Another site's page framed in this one: a player, a map, a booking page. Only
	 * ever given a `src` that passed the embed allow-list (fields/embed.ts). In
	 * preview the frame would take the click, so a cover over it opens the editor
	 * at `edit` instead.
	 */
	let {
		src,
		title,
		aspect = 'video',
		edit = {}
	}: { src: string; title: string; aspect?: string | null; edit?: EditAttrs } = $props();

	const ratio = $derived(aspect === 'square' ? '1 / 1' : aspect === 'tall' ? '3 / 4' : '16 / 9');
</script>

<div class="frame" style:aspect-ratio={ratio} class:tall={aspect === 'tall'}>
	{#if Object.keys(edit).length}<div class="cover" {...edit}></div>{/if}
	<iframe
		{src}
		{title}
		loading="lazy"
		allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
		referrerpolicy="strict-origin-when-cross-origin"
		sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
	></iframe>
</div>

<style>
	.cover {
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	.frame {
		position: relative;
		max-width: 60rem;
		margin-inline: auto;
		border-radius: var(--radius);
		overflow: hidden;
		background: var(--surface);
		box-shadow: var(--shadow);
	}
	.frame.tall {
		max-width: 34rem;
		/* Tall enough for a booking page on a phone. The explicit width matters: with
		   auto margins the frame isn't stretched, so its width would come from this
		   height through the aspect ratio (33rem), wider than a phone. */
		min-height: 44rem;
	}
	.frame {
		width: 100%;
	}
	iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
	}
</style>
