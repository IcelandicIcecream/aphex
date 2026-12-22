<script lang="ts">
	import { ImageIcon } from '@lucide/svelte';
	import { assetUrl } from './asset-url';

	/** One stored photo, drawn in a preview: its picture, or a grey box while it loads. */
	let {
		image,
		alt = '',
		class: className = ''
	}: { image: unknown; alt?: string; class?: string } = $props();
	const url = $derived(assetUrl(image));
</script>

{#await url}
	<div class="bg-muted {className}"></div>
{:then src}
	{#if src}
		<img {src} {alt} class="bg-muted object-cover {className}" draggable="false" />
	{:else}
		<div class="bg-muted text-muted-foreground grid place-items-center {className}">
			<ImageIcon class="size-5" />
		</div>
	{/if}
{/await}
