<script lang="ts">
	import { onMount } from 'svelte';
	import { SHOT_READY } from './shot';
	import { settledFrame, settledVideo } from './shot-still';

	/**
	 * In a page being photographed for the owner's AI (src/lib/server/agent/screenshot.ts):
	 * every picture loaded, nothing moving, then a mark that it's ready. A screenshot never
	 * scrolls, so what waits for a scroll would come out blank, and the AI would set about
	 * mending a section that was never broken.
	 */
	const PATIENCE_MS = 12_000;

	const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

	/** A moving picture, stopped where it makes sense. */
	async function still(image: HTMLImageElement) {
		if (!image.checkVisibility() || !image.currentSrc) return;
		const frame = await settledFrame(image.currentSrc);
		if (!frame) return;
		image.removeAttribute('srcset');
		image.src = frame;
		await image.decode();
	}

	async function settle() {
		const images = [...document.images];
		for (const image of images) {
			image.loading = 'eager';
			image.decoding = 'sync';
		}
		for (const frame of document.querySelectorAll('iframe')) frame.loading = 'eager';
		await document.fonts.ready;
		await Promise.all(images.map((image) => image.decode().catch(() => undefined)));
		await Promise.all(images.map((image) => still(image).catch(() => undefined)));
		// One over a still is hidden (below), leaving the still.
		const videos = [...document.querySelectorAll<HTMLVideoElement>('video:not(.over)')];
		await Promise.all(videos.map((video) => settledVideo(video).catch(() => undefined)));
		// Anything a script draws once its pictures are in.
		await pause(400);
	}

	onMount(() => {
		void Promise.race([settle(), pause(PATIENCE_MS)]).then(() => {
			document.documentElement.setAttribute(SHOT_READY, '');
		});
	});
</script>

<!--
	In the head, not in <style>: a component's <style> loads wherever it's imported, rendered
	or not, and these rules stop every animation. SiteRoot imports this on every page, so
	in <style> they stopped motion on every site (moving rows, entrances, hovers).
-->
<svelte:head>
	{@html `<style data-shot>
		html { scroll-behavior: auto !important; }
		*, *::before, *::after {
			animation: none !important;
			transition: none !important;
			caret-color: transparent !important;
		}
		/* Caught wherever it happens to be, often before anything is on it. */
		video.over { display: none !important; }
	</style>`}
</svelte:head>
