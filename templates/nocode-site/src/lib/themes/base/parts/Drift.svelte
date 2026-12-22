<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	/**
	 * Things drifting past in an endless loop: the list twice over, one copy
	 * sliding into the other's place. Sideways (a ribbon of cards, testimonials,
	 * logos) or up and down (columns of photographs beside a hero), either way
	 * round, faded at the ends. It stops while a mouse is over it, and stands
	 * still, wrapped, for a visitor who turns motion off (and on a site whose
	 * look has motion off).
	 *
	 * The speed is per thing (`seconds` for each), so a long list passes at the
	 * same pace as a short one.
	 */
	let {
		items,
		item,
		axis = 'x',
		reverse = false,
		seconds = 6,
		gap = '1rem',
		fade = true,
		class: className = ''
	}: {
		items: T[];
		item: Snippet<[T, number]>;
		axis?: 'x' | 'y';
		reverse?: boolean;
		/** Seconds for one thing to pass. */
		seconds?: number;
		gap?: string;
		fade?: boolean;
		class?: string;
	} = $props();
	/**
	 * A short list is repeated until each half of the loop has at least `min`
	 * things, so it is always wider than the page and the loop never shows a gap.
	 * Only the first run is for screen readers and the keyboard.
	 */
	const MIN = 10;
	const runs = $derived(items.length ? Math.max(1, Math.ceil(MIN / items.length)) : 1);
	const half = $derived(
		Array.from({ length: runs }, (_, r) => items.map((thing, i) => ({ thing, i, r }))).flat()
	);
	const duration = $derived(`${Math.max(12, half.length * seconds)}s`);
</script>

<div
	class="drift drift--{axis} {className}"
	class:reverse
	class:fade
	style:--drift-gap={gap}
	style:--drift-seconds={duration}
>
	<ul class="drift-track">
		{#each half as { thing, i, r } (`${r}-${i}`)}
			{#if r === 0}
				<li class="drift-item">{@render item(thing, i)}</li>
			{:else}
				<li class="drift-item drift-copy" aria-hidden="true" inert>{@render item(thing, i)}</li>
			{/if}
		{/each}
		<!-- The second half, for the loop: hidden from screen readers and the tab order. -->
		{#each half as { thing, i, r } (`copy-${r}-${i}`)}
			<li class="drift-item drift-copy" aria-hidden="true" inert>{@render item(thing, i)}</li>
		{/each}
	</ul>
</div>

<style>
	.drift {
		overflow: hidden;
	}
	.drift--x.fade {
		mask-image: linear-gradient(to right, transparent, #000 7%, #000 93%, transparent);
	}
	.drift--y {
		height: 100%;
	}
	.drift--y.fade {
		mask-image: linear-gradient(to bottom, transparent, #000 10%, #000 90%, transparent);
	}
	.drift-track {
		display: flex;
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.drift--x .drift-track {
		width: max-content;
		align-items: center;
	}
	.drift--y .drift-track {
		flex-direction: column;
	}
	/* Spacing as padding, not gap, so the two copies join with the same space between them. */
	.drift--x .drift-item {
		flex: none;
		padding-inline-end: var(--drift-gap);
	}
	.drift--y .drift-item {
		flex: none;
		padding-block-end: var(--drift-gap);
	}
	@media (prefers-reduced-motion: no-preference) {
		.drift--x .drift-track {
			animation: drift-x var(--drift-seconds) linear infinite;
		}
		.drift--y .drift-track {
			animation: drift-y var(--drift-seconds) linear infinite;
		}
		.reverse .drift-track {
			animation-direction: reverse;
		}
		.drift:hover .drift-track {
			animation-play-state: paused;
		}
	}
	@keyframes drift-x {
		to {
			transform: translateX(-50%);
		}
	}
	@keyframes drift-y {
		to {
			transform: translateY(-50%);
		}
	}
	/* Still: the list once, wrapped. */
	@media (prefers-reduced-motion: reduce) {
		.drift--x .drift-track {
			flex-wrap: wrap;
			width: auto;
			justify-content: center;
			row-gap: var(--drift-gap);
		}
		.drift-copy {
			display: none;
		}
	}
	:global(.aphex-site[data-motion='none']) .drift--x .drift-track {
		flex-wrap: wrap;
		width: auto;
		justify-content: center;
		row-gap: var(--drift-gap);
		animation: none;
	}
	:global(.aphex-site[data-motion='none']) .drift--y .drift-track {
		animation: none;
	}
	:global(.aphex-site[data-motion='none']) .drift-copy {
		display: none;
	}
</style>
