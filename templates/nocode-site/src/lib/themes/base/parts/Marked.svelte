<script lang="ts">
	import { highlight } from '$lib/site/highlight';

	/** Heading text with `*marked*` words in the accent (site/highlight.ts). */
	let { text }: { text: string | null | undefined } = $props();
	const segments = $derived(highlight(text));
</script>

{#each segments as segment, i (i)}{#if segment.mark}<span class="s-mark">{segment.text}</span
		>{:else}{segment.text}{/if}{/each}
