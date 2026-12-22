<script lang="ts">
	import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
	import Frame from './Frame.svelte';
	import Photo from './Photo.svelte';

	/** A post's gallery as it lays out: its photos in a row (or a grid of squares), the caption under them. */
	let { data, selected, onEdit, onDelete }: BlockPreviewProps = $props();
	type Item = { _key?: string; image?: unknown; alt?: string };
	const photos = $derived(
		((data.images as Item[] | undefined) ?? []).filter((item) => item?.image)
	);
	const layout = $derived(String(data.layout ?? 'rows'));
	const shown = $derived(photos.slice(0, 6));
	const names: Record<string, string> = {
		rows: 'Rows',
		grid: 'Grid',
		masonry: 'Masonry',
		slideshow: 'Slideshow'
	};
</script>

<Frame label="gallery" {selected} {onEdit} {onDelete}>
	<figure class="border-border m-0 space-y-2 rounded-md border p-2">
		{#if shown.length === 0}
			<div class="bg-muted text-muted-foreground grid h-28 place-items-center rounded text-sm">
				Add two or more photos
			</div>
		{:else if layout === 'slideshow'}
			<div class="relative">
				<Photo image={shown[0].image} alt={shown[0].alt} class="aspect-[16/9] w-full rounded" />
				<span
					class="bg-background/90 absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-xs tabular-nums"
					>01 / {String(photos.length).padStart(2, '0')}</span
				>
			</div>
		{:else}
			<div
				class="grid gap-1.5"
				style:grid-template-columns="repeat({Math.min(
					shown.length,
					layout === 'grid' && (shown.length === 2 || shown.length === 4) ? 2 : 3
				)}, minmax(0, 1fr))"
			>
				{#each shown as item, i (item._key ?? i)}
					<Photo
						image={item.image}
						alt={item.alt}
						class="{layout === 'grid' ? 'aspect-square' : 'aspect-[4/3]'} w-full rounded"
					/>
				{/each}
			</div>
		{/if}
		<figcaption class="text-muted-foreground flex justify-between gap-3 px-0.5 text-xs">
			<span class="truncate">{data.caption || 'Gallery'}</span>
			<span class="shrink-0"
				>{names[layout] ?? 'Rows'} · {photos.length}
				{photos.length === 1 ? 'photo' : 'photos'}</span
			>
		</figcaption>
	</figure>
</Frame>
