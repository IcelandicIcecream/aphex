<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import Frame from './Frame.svelte';

	/** A post's divider as it reads: a short line, three dots, or a gap. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	const style = $derived(String(data.style ?? 'line'));
</script>

<Frame label="divider" {selected} {onEdit} {onDelete}>
	<div class="text-muted-foreground grid h-10 place-items-center" role="separator">
		{#if style === 'dots'}
			<span class="tracking-[0.6em]">•••</span>
		{:else if style === 'space'}
			<span
				class="border-border w-full border-t border-dashed text-center text-[0.7rem] leading-none"
				><span class="bg-background relative -top-2 px-2">Space</span></span
			>
		{:else}
			<span class="bg-border h-px w-24"></span>
		{/if}
	</div>
</Frame>
