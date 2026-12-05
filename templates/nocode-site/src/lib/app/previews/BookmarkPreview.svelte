<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import { Globe } from '@lucide/svelte';
	import Frame from './Frame.svelte';

	/** A link preview card as the post shows it: title, summary, site, picture. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	type Card = {
		url?: string;
		title?: string;
		description?: string;
		publisher?: string;
		thumbnail?: string;
		icon?: string;
	};
	const card = $derived((data.link ?? {}) as Card);
	const host = $derived.by(() => {
		try {
			return card.url ? new URL(card.url).hostname.replace(/^www\./, '') : '';
		} catch {
			return '';
		}
	});
</script>

<Frame label="link preview" {selected} {onEdit} {onDelete}>
	<div class="border-border flex min-h-24 overflow-hidden rounded-md border">
		<div class="min-w-0 flex-1 space-y-1 p-3">
			<p class="line-clamp-2 text-sm font-medium">{card.title || host || 'Paste a link'}</p>
			{#if card.description}<p class="text-muted-foreground line-clamp-2 text-xs">
					{card.description}
				</p>{/if}
			{#if host}
				<p class="text-muted-foreground flex items-center gap-1.5 pt-1 text-xs">
					{#if card.icon}<img src={card.icon} alt="" class="size-3.5 rounded-sm" />{:else}<Globe
							class="size-3.5"
						/>{/if}
					<span class="truncate">{card.publisher || host}</span>
				</p>
			{/if}
		</div>
		{#if card.thumbnail}<img
				src={card.thumbnail}
				alt=""
				class="bg-muted w-28 shrink-0 object-cover"
			/>{/if}
	</div>
</Frame>
