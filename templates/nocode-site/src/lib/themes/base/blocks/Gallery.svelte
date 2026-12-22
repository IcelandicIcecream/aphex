<script lang="ts">
	import type { GalleryBlock } from '$lib/site/types';
	import { useSite } from '$lib/site/context';
	import { hasImage } from '$lib/site/images';
	import SectionHead from '../parts/SectionHead.svelte';
	import Art from '../parts/Art.svelte';
	import PhotoSet, { PHOTO_SET_LAYOUTS, type PhotoSetLayout } from '../parts/PhotoSet.svelte';
	import { useEdit } from '$lib/site/edit';
	import { hangOf } from '$lib/site/hang';

	/**
	 * Photographs, as a grid, a masonry wall, a mosaic (the first large, the rest
	 * filling round it, every row reaching the edge), rows (every photograph whole
	 * and uncropped, each row the full width: a photographer's contact sheet), a
	 * slideshow (one at a time, whole, with a 01 / 12 counter; both square-cornered
	 * whatever the brand's photo shape, since an arch or circle would crop them; a photographer's
	 * front page, the Cargo way), a collage (photographs in set frames that
	 * overlap at their corners, in a pattern of six, each edged in the ground's
	 * colour like prints laid on a table: tidy because the frames are fixed, so
	 * photographs of any shape land in the same places; never dragged) or
	 * one before-and-after pair. Any of them can hang into the next section. No
	 * captions under pictures: a caption becomes the photograph's alt text. (A
	 * stored "carousel" layout reads as the grid: a carousel hides most of its
	 * photographs from most visitors.) Grid, masonry, rows and slideshow are
	 * parts/PhotoSet.svelte, which a post's gallery draws too.
	 */
	let { block, index }: { block: GalleryBlock; index: number } = $props();
	const site = useSite();
	const images = $derived((block.images ?? []).filter((item) => hasImage(item.image)));
	// `carousel`, an older layout no longer offered, is still in saved pages: it reads as grid.
	const variant = $derived(
		(block.variant as string | undefined) === 'carousel' ? 'grid' : (block.variant ?? 'grid')
	);
	const pair = $derived(images[0]);
	const compare = $derived(variant === 'beforeAfter' && pair && hasImage(pair.after));
	// Grid, masonry, rows and slideshow are drawn by PhotoSet; anything else it doesn't know (a pair without its after photo) as the grid.
	const setLayout = $derived(
		(PHOTO_SET_LAYOUTS as readonly string[]).includes(variant)
			? (variant as PhotoSetLayout)
			: 'grid'
	);
	let split = $state(50);

	// Mosaic: the first photograph two columns by two rows, the rest filling beside
	// it and then in rows; the last row's photographs widen so it reaches the edge.
	const mosaicColumns = $derived(images.length <= 4 ? 3 : 4);
	const mosaicSpans = $derived.by(() => {
		const cols = mosaicColumns;
		const n = images.length;
		const spans = images.map((_, i) => (i === 0 ? 2 : 1));
		const rest = Math.max(0, n - 1 - 2 * (cols - 2));
		const last = rest % cols;
		if (last > 0) {
			const extra = cols - last;
			for (let j = 0; j < extra; j++) spans[n - last + (j % last)] += 1;
		}
		return spans;
	});
	/**
	 * Collage: each photograph's frame on twelve columns and a grid of short rows,
	 * in a pattern of six that repeats below itself: its first column, its width,
	 * its first and last row line, and how high it stacks. Frames share a column
	 * or a row or two with a neighbour, so they overlap at the corners only.
	 */
	const collage = [
		{ col: 1, span: 6, from: 1, to: 11, z: 1 },
		{ col: 6, span: 4, from: 6, to: 20, z: 2 },
		{ col: 9, span: 4, from: 2, to: 11, z: 1 },
		{ col: 2, span: 4, from: 10, to: 20, z: 3 },
		{ col: 9, span: 4, from: 12, to: 20, z: 3 },
		{ col: 4, span: 4, from: 19, to: 26, z: 4 }
	];
	const piece = (i: number) => {
		const at = collage[i % 6];
		const base = Math.floor(i / 6) * 26;
		return `--col: ${at.col} / span ${at.span}; --rows: ${base + at.from} / ${base + at.to}; --z: ${at.z}`;
	};
	const hang = $derived(hangOf(block.hang));
	const hangs = $derived(hang ? ' s-hang' : '');
	const edit = useEdit();
	// Shown ones only, so each finds its place among all of them.
	const place = (item: (typeof images)[number], field = '') =>
		edit.block(`[${index}].images[${(block.images ?? []).indexOf(item)}]${field}`);
</script>

{#if images.length > 0 || site.preview}
	<section
		id={block.anchor || undefined}
		class="s-section"
		data-block={index}
		data-hang={images.length ? hang : undefined}
	>
		<div class="s-container">
			<SectionHead
				eyebrow={block.eyebrow}
				heading={block.heading}
				intro={block.intro}
				head={block.head}
			/>

			{#if images.length === 0}
				<Art image={null} ratio="16 / 5" edit={edit.block(`[${index}].images`)} />
			{:else if compare && pair}
				<figure class="compare{hangs}" style:--split="{split}%">
					<Art
						image={pair.after}
						alt={pair.caption ? `${pair.caption}, ${site.t('after')}` : site.t('after')}
						ratio="3 / 2"
						sizes="(max-width: 1200px) 100vw, 60rem"
						edit={place(pair, '.after')}
						framing={pair.framing}
					/>
					<div class="before">
						<Art
							image={pair.image}
							alt={pair.caption ? `${pair.caption}, ${site.t('before')}` : site.t('before')}
							ratio="3 / 2"
							sizes="(max-width: 1200px) 100vw, 60rem"
							edit={place(pair, '.image')}
							framing={pair.framing}
						/>
					</div>
					<span class="tag tag-before" aria-hidden="true">{site.t('before')}</span>
					<span class="tag tag-after" aria-hidden="true">{site.t('after')}</span>
					<input
						type="range"
						min="0"
						max="100"
						bind:value={split}
						aria-label="{site.t('before')} / {site.t('after')}"
					/>
				</figure>
			{:else if variant === 'collage'}
				<div class="collage{hangs}">
					{#each images as item, i (item._key ?? i)}
						<div class="piece" style={piece(i)}>
							<Art
								image={item.image}
								alt={item.caption ?? undefined}
								ratio="auto"
								shape="square"
								sizes="(max-width: 760px) 85vw, 40vw"
								edit={place(item)}
								framing={item.framing}
							/>
						</div>
					{/each}
				</div>
			{:else if variant === 'mosaic'}
				<div class="mosaic{hangs}" style:--cols={mosaicColumns}>
					{#each images as item, i (item._key ?? i)}
						<div class="tile" class:big={i === 0} style:--span={mosaicSpans[i]}>
							<Art
								image={item.image}
								alt={item.caption ?? undefined}
								ratio="auto"
								sizes={i === 0 ? '(max-width: 768px) 100vw, 50vw' : '(max-width: 768px) 50vw, 25vw'}
								edit={place(item)}
								framing={item.framing}
							/>
						</div>
					{/each}
				</div>
			{:else}
				<!-- The layouts a post's gallery has too (parts/PhotoSet.svelte). -->
				<PhotoSet
					layout={setLayout}
					label={block.heading || undefined}
					class={hang ? 's-hang' : ''}
					items={images.map((item, i) => ({
						key: item._key ?? String(i),
						image: item.image,
						alt: item.caption ?? undefined,
						framing: item.framing,
						edit: place(item)
					}))}
				/>
			{/if}
		</div>
	</section>
{/if}

<style>
	.mosaic {
		display: grid;
		grid-template-columns: repeat(var(--cols, 4), minmax(0, 1fr));
		grid-auto-rows: clamp(9rem, 17vw, 16rem);
		gap: var(--gap);
	}
	.mosaic .tile {
		grid-column: span var(--span, 1);
	}
	.mosaic .tile.big {
		grid-row: span 2;
	}
	.mosaic .tile > :global(*) {
		height: 100%;
	}
	@media (max-width: 640px) {
		.mosaic {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-auto-rows: 9.5rem;
		}
		.mosaic .tile {
			grid-column: span 1;
		}
		.mosaic .tile.big {
			grid-column: 1 / -1;
		}
		/* An odd one out at the end takes the whole row. */
		.mosaic .tile:nth-child(even):last-child {
			grid-column: 1 / -1;
		}
	}
	/* Collage: set frames on twelve columns and short rows, overlapping at the corners, edged in the ground's colour. */
	.collage {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		grid-auto-rows: clamp(0.9rem, 2.1vw, 2rem);
		column-gap: var(--gap);
	}
	.piece {
		grid-column: var(--col);
		grid-row: var(--rows);
		position: relative;
		z-index: var(--z);
		transition: translate 300ms var(--ease);
	}
	.piece > :global(*) {
		height: 100%;
		box-shadow: 0 0 0 clamp(4px, 0.55vw, 9px) var(--bg);
	}
	@media (hover: hover) and (pointer: fine) {
		.piece:hover {
			z-index: 5;
			translate: 0 -4px;
		}
	}
	/* Phones: one column of frames, each a little in from alternate sides, overlapping the one above. */
	@media (max-width: 760px) {
		.collage {
			grid-template-columns: repeat(6, minmax(0, 1fr));
			grid-auto-rows: auto;
		}
		.piece {
			grid-column: 1 / span 5;
			grid-row: auto;
			aspect-ratio: 4 / 3;
			margin-top: -1.5rem;
			z-index: auto;
		}
		.piece:first-child {
			margin-top: 0;
		}
		.piece:nth-child(even) {
			grid-column: 2 / span 5;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.piece {
			transition: none;
		}
	}
	.compare {
		position: relative;
		max-width: 60rem;
		margin: 0;
	}
	.before {
		position: absolute;
		inset: 0;
		clip-path: inset(0 calc(100% - var(--split)) 0 0);
	}
	.compare input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: ew-resize;
	}
	.compare::after {
		content: '';
		position: absolute;
		inset-block: 0;
		left: var(--split);
		width: 2px;
		background: #fff;
		box-shadow: 0 0 0 1px rgb(0 0 0 / 0.2);
		pointer-events: none;
	}
	.tag {
		position: absolute;
		top: 1rem;
		padding: 0.2rem 0.7rem;
		border-radius: 999px;
		background: rgb(17 17 17 / 0.72);
		color: #fff;
		font-size: var(--step--2);
		font-weight: 500;
		pointer-events: none;
	}
	.tag-before {
		left: 1rem;
	}
	.tag-after {
		right: 1rem;
	}
</style>
