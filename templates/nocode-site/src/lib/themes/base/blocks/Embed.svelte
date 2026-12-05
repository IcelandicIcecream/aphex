<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { EmbedBlock } from '$lib/site/types';
	import { embedAspect, embedSrc } from '$lib/schemaTypes/fields/embed';
	import SectionHead from '../parts/SectionHead.svelte';
	import EmbedFrame from '../parts/EmbedFrame.svelte';

	let { block, index }: { block: EmbedBlock; index: number } = $props();

	const src = $derived(embedSrc(block.url));
	const edit = useEdit();
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		{#if src}
			<EmbedFrame
				{src}
				title={block.heading || 'Embedded content'}
				aspect={embedAspect(block.url, block.aspect)}
				edit={edit.block(`[${index}].url`)}
			/>
		{/if}
	</div>
</section>
