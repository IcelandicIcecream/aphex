<script lang="ts">
	// A page shrunk into a card: drawn at a desktop's width (a phone's, when the card
	// is phone-sized) and scaled to fit, so the preview is the real thing and not a
	// picture of it. Without a `height` the card takes the screen's own shape, so it
	// always shows one whole first screen, never a strip cut from the top of one.
	let { src, title, height }: { src: string; title: string; height?: number } = $props();

	let width = $state(0);
	let screenWidth = $state(0);
	// The phone layout only for someone on a phone, whose card is too narrow for a
	// desktop page to read. On a computer a card shows the desktop page, scaled down,
	// however narrow the card is: a row of three theme cards is about 320px each,
	// and showing those as phones made every theme look like its mobile version.
	const phone = $derived(width > 0 && width < 400 && screenWidth > 0 && screenWidth < 640);
	const WIDTH = $derived(phone ? 390 : 1280);
	/** The screen drawn: a laptop's 1280 × 800, or a phone's 390 × 700. */
	const SCREEN = $derived(phone ? 700 : 800);
	const scale = $derived(width ? Math.min(1, width / WIDTH) : 0.25);
	const shown = $derived(height ?? (width ? Math.round(SCREEN * scale) : 200));
</script>

<svelte:window bind:innerWidth={screenWidth} />

<!-- Its own styles, not Tailwind's: /welcome/ready shows it, and Tailwind isn't loaded there. -->
<div class="frame" style:height="{shown}px" bind:clientWidth={width}>
	<iframe
		{title}
		{src}
		loading="lazy"
		scrolling="no"
		inert
		tabindex="-1"
		style:width="{WIDTH}px"
		style:height="{shown / scale}px"
		style:transform="scale({scale})"
	></iframe>
</div>

<style>
	.frame {
		position: relative;
		overflow: hidden;
		border-bottom: 1px solid var(--border, rgb(22 20 15 / 0.1));
		background: var(--muted, #f4f2ee);
	}
	iframe {
		position: absolute;
		top: 0;
		left: 0;
		border: 0;
		transform-origin: top left;
		pointer-events: none;
	}
</style>
