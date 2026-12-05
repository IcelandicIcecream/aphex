<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import Frame from './Frame.svelte';
	import Photo from './Photo.svelte';

	/** A photo in a post: the photo itself, its caption under it, and "Wider" when it breaks out of the text. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
</script>

<Frame label="photo" {selected} {onEdit} {onDelete}>
	<figure class="m-0 space-y-1.5">
		<Photo
			image={data.image}
			alt={String(data.alt ?? '')}
			class="max-h-80 w-full rounded-md {data.image ? '' : 'h-40'}"
		/>
		{#if data.caption || data.size === 'wide'}
			<figcaption class="text-muted-foreground flex justify-between gap-3 text-xs">
				<span class="truncate">{data.caption ?? ''}</span>
				{#if data.size === 'wide'}<span class="shrink-0">Wider than the text</span>{/if}
			</figcaption>
		{/if}
	</figure>
</Frame>
