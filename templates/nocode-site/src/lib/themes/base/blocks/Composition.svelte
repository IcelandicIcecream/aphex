<script lang="ts">
	import type { CompositionBlock } from '$lib/site/types';
	import { hasImage } from '$lib/site/images';
	import Art from '../parts/Art.svelte';
	import Node from '../layout/Node.svelte';
	import { useEdit } from '$lib/site/edit';
	import { hangOf, largestHang } from '$lib/site/hang';
	import { ENTERS } from '../layout/ground';

	/**
	 * A composed section (schemaTypes/blocks/composition.ts): columns on a
	 * twelve-column grid, each filled with parts. Placement arrives as CSS
	 * variables, so the phone layout (every column full width, in order, no
	 * offsets) is plain CSS that overrides it. Every value that reaches a style is
	 * a number we clamp or one of a closed list, so nothing stored can write CSS.
	 */
	let { block, index }: { block: CompositionBlock; index: number } = $props();

	type Column = NonNullable<CompositionBlock['columns']>[number];

	const clamp = (value: unknown, min: number, max: number, fallback: number) =>
		typeof value === 'number' && Number.isFinite(value)
			? Math.min(max, Math.max(min, Math.round(value)))
			: fallback;
	const oneOf = <T extends string>(value: unknown, list: readonly T[], fallback: T): T =>
		list.includes(value as T) ? (value as T) : fallback;

	const columns = $derived(block.columns ?? []);
	const width = $derived(oneOf(block.width, ['page', 'wide', 'full'] as const, 'page'));
	const height = $derived(oneOf(block.height, ['auto', 'tall', 'screen'] as const, 'auto'));
	const gap = $derived(oneOf(block.gap, ['none', 's', 'm', 'l'] as const, 'm'));
	const align = $derived(
		oneOf(block.align, ['start', 'center', 'end', 'stretch'] as const, 'center')
	);
	const photo = $derived(hasImage(block.backgroundImage));
	/** Columns that reach into the next section; the section makes room for the furthest (site.css, [data-hang]). */
	const hang = $derived(largestHang(columns.map((column) => column.hang)));
	const scrim = $derived(oneOf(block.scrim, ['dark', 'light', 'brand', 'none'] as const, 'dark'));

	/** The page's first heading is its h1 when this section opens the page: found depth first, through containers. */
	const firstHeadingKey = $derived.by(() => {
		if (index !== 0) return null;
		const find = (nodes: unknown): string | null => {
			if (!Array.isArray(nodes)) return null;
			for (const node of nodes as Record<string, unknown>[]) {
				if (node._type === 'compHeading') return (node._key as string) ?? null;
				const inner =
					find(node.children) ??
					(Array.isArray(node.items)
						? find(
								(node.items as Record<string, unknown>[]).flatMap(
									(item) => (item.children as unknown[]) ?? []
								)
							)
						: null);
				if (inner) return inner;
			}
			return null;
		};
		for (const column of columns) {
			const key = find(column.parts);
			if (key) return key;
		}
		return null;
	});

	/**
	 * Where each column goes. With a row and no start, a column follows the one
	 * before it on that row (a row reads left to right, as an editor expects);
	 * left entirely to auto-placement, it would be pushed past the twelfth track
	 * rather than share the row. Overlap only ever comes from an explicit start.
	 */
	const placements = $derived.by(() => {
		const cursor = new Map<number, number>();
		return columns.map((column) => {
			const span = clamp(column.span, 1, 12, 6);
			const row = column.row == null ? null : clamp(column.row, 1, 6, 1);
			let start = column.start == null ? null : clamp(column.start, 1, 12, 1);
			if (row && start === null) start = cursor.get(row) ?? 1;
			if (start !== null) start = Math.min(start, 13 - span);
			if (row && start !== null) cursor.set(row, Math.max(cursor.get(row) ?? 1, start + span));
			return { span, start, row };
		});
	});

	function columnStyle(column: Column, position: number): string {
		const { span, start, row } = placements[position];
		const vars = [
			`--column: ${start ? `${start} / span ${span}` : `span ${span}`}`,
			`--row: ${row ?? 'auto'}`,
			`--nudge: ${clamp(column.nudge, -8, 8, 0)}`,
			`--order: ${column.mobileOrder == null ? position + 1 : clamp(column.mobileOrder, 1, 12, position + 1)}`
		];
		if (typeof column.spanTablet === 'number')
			vars.push(`--span-tablet: ${clamp(column.spanTablet, 1, 12, 12)}`);
		return vars.join('; ');
	}

	/** Only shapes and space: collage that needs the wide layout around it, so phones leave it out. */
	const decorative = (column: Column) =>
		(column.parts ?? []).length > 0 &&
		(column.parts ?? []).every((part) => part._type === 'compShape' || part._type === 'compSpace');
	const edit = useEdit();
	const panelTone = (value: unknown) =>
		oneOf(value, ['none', 'surface', 'accent', 'highlight', 'inverse'] as const, 'none');
</script>

<section
	id={block.anchor || undefined}
	class="s-section comp comp--{height}"
	class:has-photo={photo}
	data-scrim={photo && scrim !== 'none' ? scrim : undefined}
	data-block={index}
	data-hang={hang}
>
	{#if photo}
		<Art
			image={block.backgroundImage}
			ratio="auto"
			sizes="100vw"
			priority={index === 0}
			class="comp-photo"
			edit={edit.block(`[${index}].backgroundImage`)}
		/>
		<div class="comp-scrim" aria-hidden="true"></div>
	{/if}
	<div class="grid grid--{width} gap--{gap}" style:align-items={align}>
		{#each columns as column, c (column._key ?? c)}
			{@const tone = panelTone(column.panel)}
			<div
				class="col"
				data-part="column"
				class:front={column.front}
				class:sticky={column.sticky === true}
				data-tablet={typeof column.spanTablet === 'number' ? '' : undefined}
				data-phone={column.spanPhone === 'half' ? 'half' : undefined}
				data-enter={column.enter && column.enter !== 'none'
					? oneOf(column.enter, ENTERS, 'none')
					: undefined}
				class:s-hang={!!hangOf(column.hang)}
				data-hang={hangOf(column.hang)}
				class:decor={decorative(column) || column.hideOnPhones === true}
				class:s-tone={tone !== 'none'}
				class:panel={tone !== 'none'}
				data-texture={tone !== 'none'
					? oneOf(column.texture, ['none', 'grid', 'dots'] as const, 'none')
					: undefined}
				data-measure={oneOf(column.measure, ['full', 'wide', 'narrow'] as const, 'full')}
				data-tone={tone !== 'none' ? tone : undefined}
				style={columnStyle(column, c)}
				{...edit.block(`[${index}].columns[${c}]`)}
				style:align-self={align === 'stretch'
					? 'stretch'
					: oneOf(column.align, ['start', 'center', 'end'] as const, 'start')}
				style:text-align={oneOf(column.textAlign, ['start', 'center', 'end'] as const, 'start')}
				style:justify-items={oneOf(column.textAlign, ['start', 'center', 'end'] as const, 'start')}
			>
				{#each column.parts ?? [] as part, p (part._key ?? p)}
					<Node
						node={part}
						path="[{index}].columns[{c}].parts[{p}]"
						h1Key={firstHeadingKey}
						priority={index === 0}
						center={column.textAlign === 'center'}
					/>
				{/each}
			</div>
		{/each}
	</div>
</section>

<style>
	.comp {
		position: relative;
		isolation: isolate;
		display: grid;
	}
	.comp--tall {
		min-height: 70svh;
		align-content: center;
	}
	.comp--screen {
		min-height: 100svh;
		align-content: center;
	}

	/* Background photograph and its scrim: fixed colours, so text on it always reads. */
	.comp :global(.comp-photo) {
		position: absolute;
		inset: 0;
		z-index: -2;
		border-radius: 0;
	}
	.comp-scrim {
		position: absolute;
		inset: 0;
		z-index: -1;
	}
	.comp[data-scrim='dark'] {
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.84);
		--accent-text: #ffffff;
		--accent2-text: #ffffff;
		--line: rgb(255 255 255 / 0.3);
		color: #ffffff;
	}
	.comp[data-scrim='dark'] .comp-scrim {
		background: rgb(0 0 0 / 0.55);
	}
	.comp[data-scrim='light'] {
		--ink: var(--brand-ink);
		--muted: color-mix(in srgb, var(--brand-ink) 75%, transparent);
		color: var(--brand-ink);
	}
	.comp[data-scrim='light'] .comp-scrim {
		background: color-mix(in srgb, var(--brand-bg) 78%, transparent);
	}
	.comp[data-scrim='brand'] {
		--ink: var(--brand-on-inverse);
		--muted: color-mix(in srgb, var(--brand-on-inverse) 80%, transparent);
		--accent-text: var(--brand-accent-on-inverse);
		--accent2-text: var(--brand-accent-on-inverse);
		color: var(--brand-on-inverse);
	}
	.comp[data-scrim='brand'] .comp-scrim {
		background: color-mix(in srgb, var(--brand-inverse) 80%, transparent);
	}

	/* The grid */
	.grid {
		display: grid;
		grid-template-columns: repeat(12, minmax(0, 1fr));
		margin-inline: auto;
	}
	.grid--page {
		width: min(var(--container, 74rem), 100% - var(--gutter, 2.5rem));
	}
	.grid--wide {
		width: min(96rem, 100% - var(--gutter, 2.5rem));
	}
	.grid--full {
		width: 100%;
	}
	.gap--none {
		gap: 0;
	}
	.gap--s {
		gap: 1rem;
	}
	.gap--m {
		gap: calc(2rem * var(--space));
	}
	.gap--l {
		gap: calc(4rem * var(--space));
	}
	.col {
		grid-column: var(--column);
		grid-row: var(--row);
		translate: 0 calc(var(--nudge) * 1rem * var(--space));
		position: relative;
		z-index: 1;
		display: grid;
		gap: 1.1rem;
		align-content: start;
		min-width: 0;
	}
	.col.front {
		z-index: 2;
	}
	/* Stays in view while the rest scrolls: under the header, wide screens only. */
	@media (min-width: 761px) {
		.col.sticky {
			position: sticky;
			top: 6rem;
			align-self: start;
		}
	}
	/* Contents width: a panel across the page whose words stop before the art beside them. */
	.col[data-measure='wide'] > :global(*) {
		max-width: 40rem;
	}
	.col[data-measure='narrow'] > :global(*) {
		max-width: 26rem;
	}
	.panel {
		padding: calc(2rem * var(--space));
		border-radius: var(--radius);
	}
	.panel[data-texture='grid'] {
		background-image:
			linear-gradient(color-mix(in srgb, var(--ink) 14%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in srgb, var(--ink) 14%, transparent) 1px, transparent 1px);
		background-size: 32px 32px;
	}
	.panel[data-texture='dots'] {
		background-image: radial-gradient(
			color-mix(in srgb, var(--ink) 22%, transparent) 1.2px,
			transparent 1.6px
		);
		background-size: 20px 20px;
	}

	/* Tablets: a column given its own tablet width flows in rows at that width, its wide-screen placement set aside. */
	@media (min-width: 761px) and (max-width: 1080px) {
		.col[data-tablet] {
			grid-column: span var(--span-tablet);
			grid-row: auto;
			translate: none;
		}
	}

	@media (max-width: 760px) {
		/* Two tracks, not twelve: twelve keep eleven gaps, which alone can be wider
		   than a phone. A column takes both unless it's set to half. */
		.grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.col[data-phone='half'] {
			grid-column: span 1;
		}
		.gap--l {
			gap: calc(2rem * var(--space));
		}
		.col {
			grid-column: 1 / -1;
			grid-row: auto;
			translate: none;
			order: var(--order);
		}
		.col.decor {
			display: none;
		}
	}
</style>
