<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useSite } from '$lib/site/context';

	/**
	 * A row that scrolls sideways: native scroll with snapping (touch, trackpad
	 * and keyboard work as they do everywhere), and arrows that move one slide.
	 * The arrows hide at each end, and entirely when everything fits.
	 */
	let {
		count,
		perView,
		perViewPhone,
		gap,
		arrows,
		children
	}: {
		count: number;
		perView: number;
		perViewPhone: number;
		gap: string;
		arrows: boolean;
		children: Snippet;
	} = $props();
	const site = useSite();

	let track: HTMLDivElement | undefined = $state();
	let atStart = $state(true);
	let atEnd = $state(false);

	function update() {
		if (!track) return;
		atStart = track.scrollLeft <= 2;
		atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
	}

	function move(direction: 1 | -1) {
		if (!track) return;
		const slide = track.firstElementChild as HTMLElement | null;
		const step = slide
			? slide.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || '0')
			: track.clientWidth;
		track.scrollBy({ left: direction * step, behavior: 'smooth' });
	}

	$effect(() => {
		void count;
		update();
	});
</script>

<div class="carousel" style="--per: {perView}; --per-phone: {perViewPhone}; --gap: {gap}">
	<!-- A scrolling region takes focus so a keyboard can scroll it (WCAG 2.1.1); it isn't a control. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="track"
		bind:this={track}
		onscroll={update}
		tabindex="0"
		role="region"
		aria-roledescription="carousel"
	>
		{@render children()}
	</div>
	{#if arrows && count > 1 && !(atStart && atEnd)}
		<button
			type="button"
			class="arrow prev"
			aria-label={site.t('previous')}
			disabled={atStart}
			onclick={() => move(-1)}>←</button
		>
		<button
			type="button"
			class="arrow next"
			aria-label={site.t('next')}
			disabled={atEnd}
			onclick={() => move(1)}>→</button
		>
	{/if}
</div>

<style>
	.carousel {
		position: relative;
	}
	.track {
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: calc((100% - (var(--per) - 1) * var(--gap)) / var(--per));
		gap: var(--gap);
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
		padding-block: 0.5rem;
		overscroll-behavior-x: contain;
	}
	.track::-webkit-scrollbar {
		display: none;
	}
	.track > :global(*) {
		scroll-snap-align: start;
	}
	@media (max-width: 640px) {
		.track {
			grid-auto-columns: calc((100% - (var(--per-phone) - 1) * var(--gap)) / var(--per-phone));
		}
	}
	.arrow {
		position: absolute;
		top: 50%;
		translate: 0 -50%;
		z-index: 3;
		width: 2.75rem;
		height: 2.75rem;
		display: grid;
		place-items: center;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: 999px;
		background: var(--brand-bg);
		color: var(--brand-ink);
		box-shadow: 0 6px 18px -8px rgb(0 0 0 / 0.35);
		font-size: var(--step-1);
		cursor: pointer;
		transition: opacity 150ms var(--ease);
	}
	.arrow:disabled {
		opacity: 0;
		pointer-events: none;
	}
	.prev {
		left: -1.1rem;
	}
	.next {
		right: -1.1rem;
	}
	@media (max-width: 640px) {
		.prev {
			left: 0.25rem;
		}
		.next {
			right: 0.25rem;
		}
	}
</style>
