<script lang="ts" module>
	import type { ImageValue } from '@aphexcms/cms-core/image';
	import type { FramingValue } from '$lib/site/framing';

	/** The layouts a set of photos can take, on a page (the Gallery block) or in a post. */
	export const PHOTO_SET_LAYOUTS = ['grid', 'masonry', 'rows', 'slideshow'] as const;
	export type PhotoSetLayout = (typeof PHOTO_SET_LAYOUTS)[number];

	export interface PhotoSetItem {
		key: string;
		image: ImageValue | null | undefined;
		alt?: string;
		framing?: FramingValue | null;
		/** Click-to-edit in preview, for this photo. */
		edit?: Record<string, string>;
	}
</script>

<script lang="ts">
	import { useSite } from '$lib/site/context';
	import Art from './Art.svelte';

	/**
	 * A set of photos in one of four layouts, shared by the page's Gallery block
	 * and a post's gallery:
	 * - grid: squares, as many across as fit (or `columns`);
	 * - masonry: each whole, in columns;
	 * - rows: each whole, a row's photos one height, each row the full width;
	 * - slideshow: one at a time, whole, with a 01 / 12 counter.
	 * Rows and slideshow keep square corners whatever the brand's photo shape,
	 * since an arch or a circle would crop a photograph shown whole.
	 */
	let {
		items,
		layout,
		columns,
		perLine,
		label,
		sizes = '(max-width: 768px) 50vw, 25vw',
		class: className = ''
	}: {
		items: PhotoSetItem[];
		layout: PhotoSetLayout;
		/** Grid only: a fixed number across instead of as many as fit. */
		columns?: number;
		/**
		 * Rows only: whole lines of at most this many, as even as they go (4 → 2 + 2,
		 * 5 → 3 + 2), each line the full width. For a narrow column, where rows that
		 * wrap by height would leave a photo alone with a gap beside it.
		 */
		perLine?: number;
		/** Slideshow only: what it's a slideshow of, for screen readers. */
		label?: string;
		sizes?: string;
		class?: string;
	} = $props();
	const site = useSite();

	/** A photograph's own width over height, from its asset (3:2 when it isn't known). */
	function shapeOf(image: PhotoSetItem['image']): number {
		const asset = (
			image as { asset?: { width?: number; height?: number } | null } | null | undefined
		)?.asset;
		return asset?.width && asset?.height ? asset.width / asset.height : 1.5;
	}

	const lines = $derived.by(() => {
		if (!perLine) return [items];
		const count = Math.ceil(items.length / perLine);
		const out: PhotoSetItem[][] = [];
		let start = 0;
		for (let line = 0; line < count; line++) {
			const take = Math.ceil((items.length - start) / (count - line));
			out.push(items.slice(start, start + take));
			start += take;
		}
		return out;
	});

	// Slideshow: the photograph showing; a press on it, the arrows or the arrow keys move on.
	let at = $state(0);
	const count = $derived(items.length);
	const pad = (n: number) => String(n).padStart(2, '0');
	function go(step: number) {
		if (count) at = (at + step + count) % count;
	}
	function keys(event: KeyboardEvent) {
		if (event.key === 'ArrowRight') go(1);
		else if (event.key === 'ArrowLeft') go(-1);
		else return;
		event.preventDefault();
	}
</script>

{#if layout === 'slideshow'}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		class="show {className}"
		role="group"
		aria-roledescription="slideshow"
		aria-label={label || undefined}
		tabindex="0"
		onkeydown={keys}
	>
		<div class="stage">
			{#each items as item, i (item.key)}
				{@const shape = shapeOf(item.image)}
				<button
					type="button"
					class="slide"
					class:on={i === at}
					aria-hidden={i !== at}
					tabindex="-1"
					onclick={() => go(1)}
					style:--r={shape}
				>
					<Art
						image={item.image}
						alt={item.alt}
						ratio={String(shape)}
						shape="square"
						priority={i === 0}
						sizes="(max-width: 1200px) 100vw, 75rem"
						edit={item.edit}
						framing={item.framing}
					/>
				</button>
			{/each}
		</div>
		<div class="show-bar">
			<button type="button" class="step" onclick={() => go(-1)} aria-label={site.t('previous')}
				>←</button
			>
			<p class="counter" aria-live="polite">{pad(at + 1)} / {pad(count)}</p>
			<button type="button" class="step" onclick={() => go(1)} aria-label={site.t('next')}>→</button
			>
		</div>
	</div>
{:else if layout === 'rows'}
	<div class="rows-set {className}">
		{#each lines as line, l (l)}
			<div class="rows" class:rows--line={!!perLine}>
				{#each line as item (item.key)}
					{@const shape = shapeOf(item.image)}
					<div class="row-item" style:--r={shape}>
						<Art
							image={item.image}
							alt={item.alt}
							ratio={String(shape)}
							shape="square"
							sizes="(max-width: 768px) 100vw, 40vw"
							edit={item.edit}
							framing={item.framing}
						/>
					</div>
				{/each}
			</div>
		{/each}
	</div>
{:else}
	<div
		class="{layout === 'masonry' ? 'masonry' : 'grid'} {className}"
		style:--across={layout === 'grid' ? columns : undefined}
	>
		{#each items as item (item.key)}
			<Art
				image={item.image}
				alt={item.alt}
				ratio={layout === 'masonry' ? 'auto' : '1 / 1'}
				{sizes}
				edit={item.edit}
				framing={item.framing}
			/>
		{/each}
	</div>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
		gap: var(--gap);
	}
	.grid[style*='--across'] {
		grid-template-columns: repeat(var(--across), minmax(0, 1fr));
	}
	@media (max-width: 540px) {
		.grid[style*='--across'] {
			grid-template-columns: repeat(min(var(--across), 2), minmax(0, 1fr));
		}
	}
	.masonry {
		columns: 3 16rem;
		column-gap: var(--gap);
	}
	.masonry > :global(*) {
		break-inside: avoid;
		margin-bottom: var(--gap);
	}
	/* Rows: each photograph at its own shape, a row's photographs one height, the row the full width. */
	.rows {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap);
	}
	.rows::after {
		/* The last row keeps its photographs' size instead of stretching them across. */
		content: '';
		flex: 999 1 0;
	}
	.row-item {
		flex: var(--r) 1 calc(var(--r) * var(--row-height, clamp(9rem, 22vw, 17rem)));
		min-width: 0;
	}
	@media (max-width: 540px) {
		.rows:not(.rows--line) .row-item {
			flex-basis: 100%;
		}
	}
	.rows-set {
		display: grid;
		gap: var(--gap);
	}
	/* A whole line: no wrapping, each photo as wide as its shape asks, all one height. */
	.rows--line {
		flex-wrap: nowrap;
	}
	.rows--line::after {
		content: none;
	}
	.rows--line .row-item {
		flex: var(--r) 1 0;
	}

	/* Slideshow: one photograph whole, as large as the screen allows, the counter under it. */
	.show {
		display: grid;
		gap: 1rem;
		outline-offset: 6px;
	}
	.stage {
		display: grid;
		place-items: center;
	}
	.slide {
		grid-area: 1 / 1;
		width: min(100%, calc(76svh * var(--r)));
		padding: 0;
		border: 0;
		background: none;
		cursor: e-resize;
		opacity: 0;
		visibility: hidden;
		transition:
			opacity 400ms var(--ease),
			visibility 0s 400ms;
	}
	.slide.on {
		opacity: 1;
		visibility: visible;
		transition: opacity 400ms var(--ease);
	}
	.show-bar {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 1.25rem;
	}
	.counter {
		margin: 0;
		font-variant-numeric: tabular-nums;
		letter-spacing: 0.06em;
		min-width: 5.5ch;
		text-align: center;
	}
	.step {
		padding: 0.25rem 0.6rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		font-size: var(--step-1);
		cursor: pointer;
		transition: translate 160ms var(--ease);
	}
	.step:first-child:hover {
		translate: -3px 0;
	}
	.step:last-child:hover {
		translate: 3px 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.slide,
		.slide.on {
			transition: none;
		}
	}
</style>
