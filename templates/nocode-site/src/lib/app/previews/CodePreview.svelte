<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import Frame from './Frame.svelte';

	/** Code in a post: its label and its first lines, as written. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	const lines = $derived(
		String(data.code ?? '')
			.replace(/\s+$/, '')
			.split('\n')
	);
</script>

<Frame label="code" {selected} {onEdit} {onDelete}>
	<div class="bg-muted/60 overflow-hidden rounded-md">
		{#if data.language}<p class="text-muted-foreground px-3 pt-2 text-xs">{data.language}</p>{/if}
		<pre class="m-0 overflow-hidden px-3 py-2 font-mono text-xs leading-relaxed">{lines
				.slice(0, 8)
				.join('\n') || ' '}{lines.length > 8 ? '\n…' : ''}</pre>
	</div>
</Frame>
