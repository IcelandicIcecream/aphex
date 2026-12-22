<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import PhosphorIcon from '@aphexcms/plugin-phosphor-icons/icon';
	import { isDrawableIcon } from '@aphexcms/plugin-phosphor-icons/value';
	import Frame from './Frame.svelte';

	/** A post's callout as a reader sees it: the note in its box, tinted or outlined. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	const tinted = $derived(data.tone !== 'line');
</script>

<Frame label="callout" {selected} {onEdit} {onDelete}>
	<aside
		class="flex gap-3 rounded-md px-4 py-3 text-sm leading-relaxed {tinted
			? 'bg-primary/10'
			: 'border-border border'}"
	>
		{#if isDrawableIcon(data.symbol)}<PhosphorIcon
				value={data.symbol}
				class="text-primary mt-0.5 size-5 shrink-0"
			/>{/if}
		<div class="min-w-0 space-y-1">
			{#if data.title}<p class="font-semibold">{data.title}</p>{/if}
			<p class={data.text ? '' : 'text-muted-foreground'}>{data.text || 'Write the note'}</p>
		</div>
	</aside>
</Frame>
