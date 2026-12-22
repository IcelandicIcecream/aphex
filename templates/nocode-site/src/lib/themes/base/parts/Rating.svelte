<script lang="ts">
	import { useSite } from '$lib/site/context';
	import { safeHref } from '$lib/site/resolve';
	import Stars from './Stars.svelte';

	/** “★★★★★ 4.9 · 120 reviews on Google”. */
	let {
		rating
	}: {
		rating?: {
			score?: number | null;
			count?: string | null;
			source?: string | null;
			url?: string | null;
		} | null;
	} = $props();
	const site = useSite();

	const score = $derived(typeof rating?.score === 'number' ? rating.score : null);
	const caption = $derived(
		rating?.count
			? rating.source
				? site.t('reviewsOn', { count: rating.count, source: rating.source })
				: site.t('reviews', { count: rating.count })
			: (rating?.source ?? '')
	);
	const href = $derived(safeHref(rating?.url));
</script>

{#if score !== null}
	<svelte:element this={href ? 'a' : 'p'} {href} class="rating">
		<Stars {score} />
		<strong>{score.toLocaleString(site.language, { maximumFractionDigits: 1 })}</strong>
		{#if caption}<span class="s-muted">· {caption}</span>{/if}
	</svelte:element>
{/if}

<style>
	.rating {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.4rem;
		font-size: var(--step--1);
		text-decoration: none;
	}
</style>
