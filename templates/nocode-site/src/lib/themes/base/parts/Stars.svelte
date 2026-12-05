<script lang="ts">
	import { useSite } from '$lib/site/context';

	let { score }: { score: number } = $props();
	const site = useSite();
	const clamped = $derived(Math.max(0, Math.min(5, score)));
</script>

<span class="stars" role="img" aria-label={site.t('ratingOutOf', { score: clamped })}>
	<span class="fill" style:width="{(clamped / 5) * 100}%">★★★★★</span>
	<span class="empty">★★★★★</span>
</span>

<style>
	.stars {
		position: relative;
		display: inline-block;
		letter-spacing: 0.08em;
		line-height: 1;
	}
	.empty {
		color: color-mix(in srgb, var(--ink) 18%, transparent);
	}
	.fill {
		position: absolute;
		inset: 0 auto 0 0;
		overflow: hidden;
		white-space: nowrap;
		color: #f5b301;
	}
</style>
