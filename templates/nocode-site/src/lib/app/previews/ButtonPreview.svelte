<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import Frame from './Frame.svelte';

	/** A button in a post: the button, with where it goes beside it. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	const goesTo = $derived.by(() => {
		const kind = String(data.linkType ?? 'custom');
		if (kind === 'page') return 'A page';
		if (kind === 'post') return 'A post';
		if (kind === 'blog') return 'The blog';
		return String(data.url ?? '');
	});
	const appearance = $derived(String(data.appearance ?? 'primary'));
</script>

<Frame label="button" {selected} {onEdit} {onDelete}>
	<div class="flex items-center gap-3 py-1">
		{#if appearance === 'link'}
			<span class="text-sm font-medium underline underline-offset-4">{data.label || 'Link'}</span>
		{:else}
			<span
				class="rounded-md px-4 py-2 text-sm font-medium {appearance === 'secondary'
					? 'border-border border'
					: 'bg-primary text-primary-foreground'}">{data.label || 'Button'}</span
			>
		{/if}
		{#if goesTo}<span class="text-muted-foreground truncate text-xs">→ {goesTo}</span>{/if}
	</div>
</Frame>
