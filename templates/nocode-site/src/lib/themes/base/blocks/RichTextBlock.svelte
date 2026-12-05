<script lang="ts">
	import type { RichTextBlock } from '$lib/site/types';
	import RichText from '../parts/RichText.svelte';

	let { block, index }: { block: RichTextBlock; index: number } = $props();
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class={block.variant === 'wide' ? 's-container' : 's-narrow'}>
		<RichText value={block.content} class={block.align === 'center' ? 's-prose-center' : ''} />
	</div>
</section>
