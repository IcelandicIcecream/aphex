<script lang="ts">
	import { Image } from '@aphexcms/cms-core/image';
	import { safeHref } from '$lib/site/resolve';
	import Art from '../parts/Art.svelte';
	import EmbedFrame from '../parts/EmbedFrame.svelte';
	import RichText from '../parts/RichText.svelte';
	import Drift from '../parts/Drift.svelte';
	import Icon from '../parts/Icon.svelte';
	import PostCardPart from '../parts/PostCard.svelte';
	import type { PostCard as PostCardValue } from '$lib/site/types';
	import SiteForm from '../parts/SiteForm.svelte';
	import { formFor } from '$lib/site/forms';
	import type { PublicForm } from '$lib/site/types';
	import { useSite } from '$lib/site/context';
	import { partCssName } from '$lib/site/css-reference';
	import { embedAspect, embedSrc } from '$lib/schemaTypes/fields/embed';
	import Links from '../parts/Links.svelte';
	import Marked from '../parts/Marked.svelte';
	import Stars from '../parts/Stars.svelte';
	import Ground from './Ground.svelte';
	import Tabs from './Tabs.svelte';
	import Accordion from './Accordion.svelte';
	import Carousel from './Carousel.svelte';
	import Node from './Node.svelte';
	import { clamp, oneOf } from './ground';
	import { useEdit } from '$lib/site/edit';

	/**
	 * One node of a custom section (schemaTypes/layout/nodes.ts), and through
	 * `Node` itself, everything inside it. Containers lay out their children;
	 * leaves draw themselves. Every value that reaches a style is clamped or one of
	 * a closed list.
	 */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type AnyNode = Record<string, any> & { _type: string; _key?: string };

	let {
		node,
		path,
		h1Key = null,
		priority = false,
		center = false
	}: {
		node: AnyNode;
		/** Where the node is stored, from the page's blocks: `[2].columns[0].parts[1]` (site/edit.ts). */
		path: string;
		/** The key of the page's first heading, drawn as its h1. */
		h1Key?: string | null;
		priority?: boolean;
		/** Centred by the column or container it sits in (buttons and logos follow). */
		center?: boolean;
	} = $props();

	const GAP: Record<string, string> = {
		none: '0',
		xs: '0.4rem',
		s: 'calc(0.9rem * var(--space))',
		m: 'calc(1.6rem * var(--space))',
		l: 'calc(2.75rem * var(--space))',
		xl: 'calc(4.5rem * var(--space))'
	};
	const gap = (value: unknown, fallback = 'm') => GAP[oneOf(value, Object.keys(GAP), fallback)];
	const kids = (value: unknown): AnyNode[] => (Array.isArray(value) ? (value as AnyNode[]) : []);

	const COLOR: Record<string, string> = {
		ink: 'var(--ink)',
		accent: 'var(--accent-text)',
		accent2: 'var(--accent2-text)',
		muted: 'var(--muted)'
	};
	const LARGE: Record<string, string> = {
		...COLOR,
		accent: 'var(--accent-large, var(--accent-text))'
	};
	const FILL: Record<string, string> = {
		ink: 'var(--ink)',
		accent: 'var(--accent)',
		accent2: 'var(--accent2)'
	};
	const color = (value: unknown) => COLOR[value as string] ?? COLOR.ink;
	const rotate = (n: AnyNode) => clamp(n.rotate, -12, 12, 0);
	const tilt = (n: AnyNode) => (rotate(n) ? `--tilt: ${rotate(n)}deg` : undefined);
	const RATIOS = ['4 / 5', '3 / 4', '1 / 1', '4 / 3', '16 / 9', '21 / 9', 'auto'] as const;
	const shapeOf = (value: unknown) => {
		const shape = oneOf(
			value,
			['brand', 'square', 'round', 'arch', 'circle', 'none'] as const,
			'brand'
		);
		return shape === 'brand' ? undefined : shape;
	};
	const spanVar = (n: AnyNode) =>
		typeof n.span === 'number' ? `--span: ${clamp(n.span, 1, 12, 1)}` : '';
	const centred = (n: AnyNode) =>
		center || (n.style as { textAlign?: string } | undefined)?.textAlign === 'center';

	// In preview, a click on a container's own space, or on a part with no text
	// of its own, opens it; its text opens it at the text.
	const edit = useEdit();
	const site = useSite();
	/** Its name for custom CSS, `[data-part="video"]` (site/css-reference.ts). */
	const part = $derived(partCssName(String(node._type ?? '')));
	/**
	 * An exact text size (Advanced): its number of rem on a wide screen, shrinking with
	 * the screen so a big one still fits a phone, never below body size or itself.
	 */
	const exactSize = (n: AnyNode): string | undefined => {
		if (typeof n.exactSize !== 'number' || !Number.isFinite(n.exactSize)) return undefined;
		const x = Math.min(14, Math.max(0.6, n.exactSize));
		return `clamp(${Math.min(x, 1)}rem, ${(x * 1.25).toFixed(3)}vw, ${x}rem)`;
	};
	const ICON_SIZE: Record<string, string> = { s: '2rem', m: '3rem', l: '4.5rem', xl: '6.5rem' };
	const here = $derived(edit.block(path));
	const at = (sub: string) => edit.block(`${path}.${sub}`);
</script>

{#if node._type === 'compStack'}
	{@const row = node.direction === 'row'}
	<Ground
		style={node.style}
		key={node._key}
		class="n-stack"
		layout={[
			`--gap: ${gap(node.gap)}`,
			`--dir: ${row ? 'row' : 'column'}`,
			`--items: ${{ stretch: 'stretch', start: 'flex-start', center: 'center', end: 'flex-end', baseline: 'baseline' }[oneOf(node.align, ['stretch', 'start', 'center', 'end', 'baseline'], 'stretch')]}`,
			`--justify: ${{ start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' }[oneOf(node.justify, ['start', 'center', 'end', 'between'], 'start')]}`,
			spanVar(node)
		]
			.filter(Boolean)
			.join('; ')}
		attrs={{
			...here,
			'data-part': part,
			'data-row': row ? '' : undefined,
			'data-wrap': row && node.wrap !== false ? '' : undefined,
			'data-phones': row && node.stackOnPhones !== false ? 'down' : undefined
		}}
	>
		{#each kids(node.children) as child, i (child._key ?? i)}<Node
				node={child}
				path="{path}.children[{i}]"
				{h1Key}
				{priority}
				center={centred(node)}
			/>{/each}
	</Ground>
{:else if node._type === 'compGrid'}
	{@const columns = clamp(node.columns, 1, 12, 3)}
	<Ground
		style={node.style}
		key={node._key}
		class="n-grid"
		layout={[
			`--cols: ${columns}`,
			`--cols-tab: ${clamp(node.columnsTablet, 1, 6, Math.min(columns, 2))}`,
			`--cols-phone: ${clamp(node.columnsPhone, 1, 3, 1)}`,
			`--gap: ${gap(node.gap)}`,
			`--items: ${{ stretch: 'stretch', start: 'start', center: 'center', end: 'end' }[oneOf(node.align, ['stretch', 'start', 'center', 'end'], 'stretch')]}`,
			spanVar(node)
		]
			.filter(Boolean)
			.join('; ')}
		attrs={{
			...here,
			'data-part': part,
			'data-flow': node.flow === 'masonry' ? 'masonry' : undefined,
			'data-dividers': node.dividers === true ? '' : undefined
		}}
	>
		{#each kids(node.children) as child, i (child._key ?? i)}<Node
				node={child}
				path="{path}.children[{i}]"
				{h1Key}
				{priority}
				center={centred(node)}
			/>{/each}
	</Ground>
{:else if node._type === 'compBox'}
	{@const href = node.link?._href}
	<Ground
		style={node.style}
		key={node._key}
		class="n-box {href ? 's-lift' : ''}"
		layout={[
			`--gap: ${gap(node.gap, 's')}`,
			`--justify: ${{ start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' }[oneOf(node.align, ['start', 'center', 'end', 'between'], 'start')]}`,
			spanVar(node)
		]
			.filter(Boolean)
			.join('; ')}
		attrs={{
			...here,
			'data-part': part,
			'data-bleed': node.bleed === true ? '' : undefined,
			'data-linked': href ? '' : undefined,
			'data-over':
				node.over && node.over !== 'none'
					? oneOf(
							node.over,
							['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center', 'bottom'],
							'top-left'
						)
					: undefined
		}}
	>
		{#if href}<a
				class="n-box-link"
				{href}
				target={node.link?.newTab ? '_blank' : undefined}
				aria-label={node.link?._label || undefined}
			></a>{/if}
		{#each kids(node.children) as child, i (child._key ?? i)}<Node
				node={child}
				path="{path}.children[{i}]"
				{h1Key}
				{priority}
				center={centred(node)}
			/>{/each}
	</Ground>
{:else if node._type === 'compTabs'}
	<Ground
		style={node.style}
		key={node._key}
		class="n-tabs"
		layout={spanVar(node)}
		attrs={{ ...here, 'data-part': part }}
	>
		<Tabs
			items={kids(node.items)}
			placement={node.placement === 'top' ? 'top' : 'side'}
			look={oneOf(node.look, ['pill', 'outline', 'underline', 'bar'], 'outline')}
		>
			{#snippet panel(item)}
				{@const t = (kids(node.items) as unknown[]).indexOf(item)}
				{#each kids(item.children) as child, i (child._key ?? i)}<Node
						node={child}
						path="{path}.items[{t}].children[{i}]"
						{h1Key}
						{priority}
					/>{/each}
			{/snippet}
		</Tabs>
	</Ground>
{:else if node._type === 'compAccordion'}
	<Ground
		style={node.style}
		key={node._key}
		class="n-accordion"
		layout={spanVar(node)}
		attrs={{ ...here, 'data-part': part }}
	>
		<Accordion
			items={kids(node.items)}
			firstOpen={node.firstOpen !== false}
			name={node._key ?? 'accordion'}
		>
			{#snippet panel(item)}
				{@const t = (kids(node.items) as unknown[]).indexOf(item)}
				{#each kids(item.children) as child, i (child._key ?? i)}<Node
						node={child}
						path="{path}.items[{t}].children[{i}]"
						{h1Key}
						{priority}
					/>{/each}
			{/snippet}
		</Accordion>
	</Ground>
{:else if node._type === 'compMarquee'}
	<!-- Moving row: its things drifting past in a loop (parts/Drift.svelte); still and wrapped under reduced motion. -->
	{@const things = kids(node.children).map((child, i) => ({ child, i }))}
	{#snippet thing({ child, i }: { child: AnyNode; i: number })}
		<div class="n-drift-item" style={spanVar(child)}>
			<Node node={child} path="{path}.children[{i}]" {h1Key} {priority} />
		</div>
	{/snippet}
	<Ground
		style={node.style}
		key={node._key}
		class="n-marquee"
		layout={spanVar(node)}
		attrs={{ ...here, 'data-part': part }}
	>
		<Drift
			items={things}
			item={thing}
			reverse={node.direction === 'right'}
			seconds={{ slow: 9, normal: 6, fast: 3.5 }[
				oneOf(node.speed, ['slow', 'normal', 'fast'], 'normal')
			]}
			gap={gap(node.gap)}
			fade={node.fade !== false}
		/>
	</Ground>
{:else if node._type === 'compCarousel'}
	<Ground
		style={node.style}
		key={node._key}
		class="n-carousel"
		layout={spanVar(node)}
		attrs={{ ...here, 'data-part': part }}
	>
		<Carousel
			count={kids(node.children).length}
			perView={clamp(node.perView, 1, 5, 3)}
			perViewPhone={typeof node.perViewPhone === 'number'
				? Math.min(2, Math.max(1, node.perViewPhone))
				: 1}
			gap={gap(node.gap)}
			arrows={node.arrows !== false}
		>
			{#each kids(node.children) as child, i (child._key ?? i)}
				<div class="n-slide">
					<Node node={child} path="{path}.children[{i}]" {h1Key} {priority} />
				</div>
			{/each}
		</Carousel>
	</Ground>
{:else if node._type === 'compLabel'}
	{#if node.look === 'chip'}<p data-part={part}><span class="s-tag">{node.text}</span></p>{:else}<p
			class="s-eyebrow"
			data-part={part}
		>
			{node.text}
		</p>{/if}
{:else if node._type === 'compHeading'}
	{@const big = node.size === 'display' || node.size === 'giant'}
	<svelte:element
		this={node._key && node._key === h1Key ? 'h1' : 'h2'}
		data-part={part}
		class="h h--{oneOf(node.size, ['s', 'm', 'l', 'xl', 'display', 'giant'], 'l')}"
		class:outline={big && node.outline === true}
		class:tilted={rotate(node) !== 0}
		style:color={(big ? LARGE : COLOR)[node.color as string] ?? COLOR.ink}
		style:font-style={node.italic ? 'italic' : undefined}
		style:font-size={exactSize(node)}
		style={tilt(node)}><Marked text={node.text} /></svelte:element
	>
{:else if node._type === 'compText'}
	{#if Array.isArray(node.content) && node.content.length}
		<div
			class="text text--{oneOf(node.size, ['small', 'normal', 'large'], 'normal')}"
			data-part={part}
			style:color={color(node.color)}
			style:font-size={exactSize(node)}
		>
			<RichText value={node.content} class="n-rich" />
		</div>
	{:else}
		<p
			class="text text--{oneOf(node.size, ['small', 'normal', 'large'], 'normal')}"
			data-part={part}
			style:color={color(node.color)}
			style:font-size={exactSize(node)}
		>
			{node.text}
		</p>
	{/if}
{:else if node._type === 'compImage'}
	<div
		class="n-pic"
		data-part={part}
		class:tilted={rotate(node) !== 0}
		style={[
			tilt(node),
			typeof node.maxHeight === 'number' ? `--max-h: ${clamp(node.maxHeight, 1, 60, 10)}rem` : ''
		]
			.filter(Boolean)
			.join('; ') || undefined}
		data-capped={typeof node.maxHeight === 'number' ? '' : undefined}
	>
		<Art
			image={node.image}
			ratio={oneOf(node.ratio, RATIOS, '4 / 5')}
			shape={shapeOf(node.shape)}
			sizes="(max-width: 760px) 100vw, 50vw"
			{priority}
			edit={at('image')}
			framing={node.framing}
		/>
	</div>
{:else if node._type === 'compPosts'}
	<!-- Live: filled by the server (attachPosts), newest first; nothing until there's a post. -->
	{@const posts = (node._posts ?? []) as PostCardValue[]}
	{#if posts.length}
		{#if node.look === 'list'}
			<ul class="n-live-list" data-part={part} {...here}>
				{#each posts as post (post.id)}<li>
						<PostCardPart {post} size="plain" level={3} />
					</li>{/each}
			</ul>
		{:else}
			<ul
				class="n-live-grid"
				data-part={part}
				style:--cols={clamp(node.columns, 1, 4, 3)}
				{...here}
			>
				{#each posts as post (post.id)}<li><PostCardPart {post} level={3} /></li>{/each}
			</ul>
		{/if}
	{/if}
{:else if node._type === 'compIcon'}
	<div
		class="n-icon"
		data-part={part}
		data-size={oneOf(node.size, ['s', 'm', 'l', 'xl'], 'm')}
		{...here}
	>
		<Icon
			symbol={node.symbol}
			image={node.iconImage as never}
			size={ICON_SIZE[oneOf(node.size, ['s', 'm', 'l', 'xl'], 'm')]}
			plain={node.tile !== true}
		/>
	</div>
{:else if node._type === 'compDivider'}
	<hr
		class="n-rule"
		data-part={part}
		data-line={oneOf(node.line, ['solid', 'dashed', 'dotted', 'thick'], 'solid')}
		data-length={oneOf(node.length, ['full', 'short'], 'full')}
		data-space={oneOf(node.size, ['s', 'm', 'l'], 'm')}
		style:color={color(node.color ?? 'muted')}
		{...here}
	/>
{:else if node._type === 'compTable'}
	{@const rows = kids(node.rows).map((row) =>
		Array.isArray(row.cells) ? (row.cells as unknown[]).map((cell) => String(cell ?? '')) : []
	)}
	{@const head = node.header !== false && rows.length > 1 ? rows[0] : null}
	{#if rows.length}
		<div class="n-table" data-part={part} class:striped={node.striped === true} {...here}>
			<table>
				{#if head}<thead
						><tr
							>{#each head as cell, c (c)}<th scope="col">{cell}</th>{/each}</tr
						></thead
					>{/if}
				<tbody>
					{#each head ? rows.slice(1) : rows as row, r (r)}<tr
							>{#each row as cell, c (c)}<td>{cell}</td>{/each}</tr
						>{/each}
				</tbody>
			</table>
		</div>
	{/if}
{:else if node._type === 'compForm'}
	{@const form = formFor(node as { form?: unknown; _form?: PublicForm | null })}
	{#if form}<div class="n-form" data-part={part} {...here}>
			<SiteForm {form} compact={node.compact === true} />
		</div>{/if}
{:else if node._type === 'compMap'}
	<!-- Built here from the address, never a stored URL: Google's map of it, no key needed. -->
	{@const place = (
		typeof node.address === 'string' && node.address.trim()
			? node.address
			: (site.settings.address ?? '')
	)
		.trim()
		.replace(/\n+/g, ', ')}
	{#if place}
		<div class="n-frame" data-part={part}>
			<EmbedFrame
				src="https://www.google.com/maps?q={encodeURIComponent(place)}&output=embed"
				title="Map: {place}"
				aspect={node.aspect as string | undefined}
				edit={here}
			/>
		</div>
	{/if}
{:else if node._type === 'compVideo'}
	<!-- A clip on a silent loop over its still (parts/Art.svelte); still, for a visitor who turns motion off. -->
	<div class="n-pic" data-part={part} class:tilted={rotate(node) !== 0} style={tilt(node)}>
		<Art
			image={node.poster}
			video={(node.video as { asset?: { url?: string } } | undefined)?.asset?.url}
			ratio={oneOf(node.ratio, RATIOS, '16 / 9')}
			shape={shapeOf(node.shape)}
			sizes="(max-width: 760px) 100vw, 50vw"
			edit={at('video')}
		/>
	</div>
{:else if node._type === 'compEmbed'}
	{@const src = embedSrc(node.url as string | undefined)}
	{#if src}<div class="n-frame" data-part={part}>
			<EmbedFrame
				{src}
				title="Embedded content"
				aspect={embedAspect(node.url as string | undefined, node.aspect)}
				edit={here}
			/>
		</div>{/if}
{:else if node._type === 'compButtons'}
	<div class="n-buttons" data-part={part}>
		<Links links={node.links} {center} edit={(l) => at(`links[${l}]`)} />
	</div>
{:else if node._type === 'compList'}
	<ul
		data-part={part}
		class="list list--{oneOf(node.marker, ['dash', 'check', 'number', 'arrow', 'none'], 'dash')}"
	>
		{#each node.items ?? [] as item, i (i)}<li>{item}</li>{/each}
	</ul>
{:else if node._type === 'compStat'}
	<div class="stat" data-part={part}>
		<p class="stat-value">{node.value}</p>
		{#if node.label}<p class="s-muted">{node.label}</p>{/if}
	</div>
{:else if node._type === 'compQuote'}
	<figure data-part={part} class="quote quote--{node.size === 'normal' ? 'normal' : 'large'}">
		{#if typeof node.stars === 'number'}<Stars score={clamp(node.stars, 1, 5, 5)} />{/if}
		<blockquote>“{node.quote}”</blockquote>
		{#if node.name || node.detail}
			<figcaption>
				<strong>{node.name}</strong>{#if node.detail}<span class="s-muted">
						· {node.detail}</span
					>{/if}
			</figcaption>
		{/if}
	</figure>
{:else if node._type === 'compRating'}
	<p
		class="rating"
		data-part={part}
		style:justify-content={center ? 'center' : undefined}
		{...here}
	>
		<Stars score={typeof node.score === 'number' ? Math.min(5, Math.max(0, node.score)) : 5} />
		{#if node.text}<span class="s-eyebrow">{node.text}</span>{/if}
	</p>
{:else if node._type === 'compShape'}
	<div
		data-part={part}
		class="shape shape--{oneOf(
			node.shape,
			['circle', 'square', 'pill', 'arch', 'star', 'rule'],
			'circle'
		)} size--{oneOf(node.size, ['s', 'm', 'l'], 'm')}"
		class:tilted={rotate(node) !== 0}
		style:background={FILL[node.color as string] ?? FILL.accent}
		style={tilt(node)}
		aria-hidden="true"
		{...here}
	></div>
{:else if node._type === 'compLogos'}
	<ul
		data-part={part}
		class="logos logos--{oneOf(node.size, ['s', 'm', 'l'], 'm')}"
		style:justify-content={center ? 'center' : undefined}
	>
		{#each node.logos ?? [] as logo, l (logo._key ?? l)}
			{@const href = safeHref(logo.url)}
			{#if logo.image?.asset?.url}
				<li>
					<svelte:element this={href ? 'a' : 'span'} {href} {...at(`logos[${l}]`)}>
						<Image value={logo.image} alt={logo.name ?? logo.image.alt ?? ''} sizes="12rem" />
					</svelte:element>
				</li>
			{/if}
		{/each}
	</ul>
{:else if node._type === 'compCode'}
	<figure class="code" data-part={part}>
		{#if node.filename}<figcaption>{node.filename}</figcaption>{/if}
		<pre><code>{node.code}</code></pre>
	</figure>
{:else if node._type === 'compSpace'}
	<div
		data-part={part}
		class="space space--{oneOf(node.size, ['s', 'm', 'l'], 'm')}"
		aria-hidden="true"
		{...here}
	></div>
{/if}

<style>
	/* Containers */
	/* Moving row: each thing takes its span's share of the row (a quarter at span 3),
	   never narrower than a phone card. Without a width, a photo inside sets it, at
	   the photo's full size. */
	:global(.n-marquee) {
		container-type: inline-size;
	}
	:global(.n-drift-item) {
		width: clamp(12rem, calc(var(--span, 3) * 100cqi / 12), 100cqi);
	}
	:global(.n-stack) {
		display: flex;
		flex-direction: var(--dir, column);
		gap: var(--gap);
		align-items: var(--items, stretch);
		justify-content: var(--justify, flex-start);
	}
	:global(.n-stack[data-wrap]) {
		flex-wrap: wrap;
	}
	:global(.n-stack[data-row]) > :global(*) {
		min-width: 0;
	}
	@media (max-width: 760px) {
		:global(.n-stack[data-phones='down']) {
			flex-direction: column;
			align-items: stretch;
		}
	}
	:global(.n-grid) {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		gap: var(--gap);
		align-items: var(--items, stretch);
	}
	:global(.n-grid) > :global(*) {
		grid-column: span min(var(--span, 1), var(--cols));
	}
	@media (max-width: 960px) {
		:global(.n-grid) {
			grid-template-columns: repeat(var(--cols-tab), minmax(0, 1fr));
		}
		:global(.n-grid) > :global(*) {
			grid-column: span min(var(--span, 1), var(--cols-tab));
		}
	}
	@media (max-width: 640px) {
		:global(.n-grid) {
			grid-template-columns: repeat(var(--cols-phone), minmax(0, 1fr));
		}
		:global(.n-grid) > :global(*) {
			grid-column: span min(var(--span, 1), var(--cols-phone));
		}
	}
	/* Staggered: a wall of different heights, in columns. */
	:global(.n-grid[data-flow='masonry']) {
		display: block;
		columns: var(--cols);
		column-gap: var(--gap);
	}
	:global(.n-grid[data-flow='masonry']) > :global(*) {
		break-inside: avoid;
		margin-bottom: var(--gap);
	}
	@media (max-width: 960px) {
		:global(.n-grid[data-flow='masonry']) {
			columns: var(--cols-tab);
		}
	}
	@media (max-width: 640px) {
		:global(.n-grid[data-flow='masonry']) {
			columns: var(--cols-phone);
		}
	}
	/* Lines between cells, as the brand draws lines; the outer edges are clipped away. */
	:global(.n-grid[data-dividers]) {
		gap: 0;
		clip-path: inset(0 var(--border-width, 1px) var(--border-width, 1px) 0);
	}
	:global(.n-grid[data-dividers]) > :global(*) {
		padding: calc(1.5rem * var(--space));
		border-inline-end: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-block-end: var(--border-width, 1px) var(--border-style, solid) var(--line);
		/* Over a cell's own corners, which would break the lines where cells meet. */
		border-radius: 0 !important;
	}
	:global(.n-box) {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: var(--gap);
		justify-content: var(--justify, flex-start);
		align-items: var(--node-justify, stretch);
		overflow: hidden;
	}
	/*
	 * Put the rest over the first: the box's parts share one cell, the first as the
	 * base, the rest over it at the chosen place, later ones in front. Its parts are
	 * its children after the background, its scrim and its link layer.
	 */
	:global(.n-box[data-over]) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	:global(.n-box[data-over]) > :global(:not(.s-ground-photo, .s-ground-scrim, .n-box-link)) {
		grid-area: 1 / 1;
	}
	:global(.n-box[data-over])
		> :global(
			:not(.s-ground-photo, .s-ground-scrim, .n-box-link):not(
				:nth-child(1 of :not(.s-ground-photo, .s-ground-scrim, .n-box-link))
			)
		) {
		position: relative;
		z-index: 1;
		margin: calc(1rem * var(--space, 1));
		max-width: calc(100% - 2rem * var(--space, 1));
	}
	:global(.n-box[data-over='top-left']) > :global(*) {
		align-self: start;
		justify-self: start;
	}
	:global(.n-box[data-over='top-right']) > :global(*) {
		align-self: start;
		justify-self: end;
	}
	:global(.n-box[data-over='bottom-left']) > :global(*) {
		align-self: end;
		justify-self: start;
	}
	:global(.n-box[data-over='bottom-right']) > :global(*) {
		align-self: end;
		justify-self: end;
	}
	:global(.n-box[data-over='center']) > :global(*) {
		align-self: center;
		justify-self: center;
	}
	:global(.n-box[data-over='bottom']) > :global(*) {
		align-self: end;
		justify-self: stretch;
	}
	/* Along the bottom: a caption over the picture, on a dark fade so it reads on any photo. */
	:global(.n-box[data-over='bottom'])
		> :global(
			:not(.s-ground-photo, .s-ground-scrim, .n-box-link):not(
				:nth-child(1 of :not(.s-ground-photo, .s-ground-scrim, .n-box-link))
			)
		) {
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.85);
		margin: 0;
		max-width: none;
		padding: calc(3rem * var(--space, 1)) calc(1.25rem * var(--space, 1))
			calc(1.25rem * var(--space, 1));
		background: linear-gradient(to top, rgb(0 0 0 / 0.66), rgb(0 0 0 / 0.3) 60%, transparent);
		color: #ffffff;
	}
	/* The base fills the cell whatever the place chosen for the rest. */
	:global(.n-box[data-over])
		> :global(:nth-child(1 of :not(.s-ground-photo, .s-ground-scrim, .n-box-link))) {
		align-self: stretch;
		justify-self: stretch;
	}

	:global(.n-box[data-align='center']) {
		align-items: center;
	}
	.n-box-link {
		position: absolute;
		inset: 0;
		z-index: 1;
	}
	:global(.n-box[data-linked]) :global(:is(a, button):not(.n-box-link)) {
		position: relative;
		z-index: 2;
	}
	/* First image to the edges, above the padding. */
	:global(.n-box[data-bleed]) > .n-pic:first-of-type {
		margin: calc(-1 * var(--pad, 0px)) calc(-1 * var(--pad, 0px)) 0;
		width: auto;
	}
	:global(.n-box[data-bleed]) > .n-pic:first-of-type :global(.s-media) {
		border-radius: 0;
	}
	.n-slide {
		height: 100%;
	}
	.n-slide > :global(*) {
		height: 100%;
	}

	/* Headings */
	.h {
		max-width: 100%;
		overflow-wrap: break-word;
	}
	.h--s {
		font-size: var(--step-1);
		line-height: 1.2;
	}
	.h--m {
		font-size: var(--step-2);
		line-height: 1.15;
	}
	.h--l {
		font-size: var(--step-4);
	}
	.h--xl {
		font-size: var(--step-6);
		line-height: 1.02;
	}
	.h--display {
		font-size: var(--step-7);
		line-height: 0.92;
	}
	.h--giant {
		font-size: var(--step-8);
		line-height: 0.84;
		letter-spacing: -0.03em;
	}
	.outline {
		color: transparent !important;
		-webkit-text-stroke: max(1.5px, 0.018em) var(--ink);
	}
	.h.tilted {
		transform-origin: left center;
	}
	.tilted {
		rotate: var(--tilt, 0deg);
	}
	@media (max-width: 760px) {
		.tilted {
			rotate: calc(var(--tilt, 0deg) / 2);
		}
	}

	.text {
		white-space: pre-line;
		max-width: 40rem;
	}
	:global([data-align='center']) > .text {
		margin-inline: auto;
	}
	/* Formatted text keeps the part's own size (Small, Normal, Large) and colour. */
	.text :global(.n-rich) {
		font-size: inherit;
		white-space: normal;
		gap: 0.75em;
	}
	.text--small {
		font-size: var(--step--1);
	}
	.text--large {
		font-size: var(--step-1);
		line-height: 1.5;
	}
	.n-pic {
		width: 100%;
	}
	.n-pic[data-capped] :global(.s-media) {
		max-height: var(--max-h);
	}
	.n-pic[data-capped] :global(img) {
		object-fit: contain;
	}

	.list {
		display: grid;
		gap: 0.5rem;
		counter-reset: item;
		text-align: start;
	}
	.list li {
		position: relative;
		padding-inline-start: 1.6rem;
	}
	.list--none li {
		padding-inline-start: 0;
	}
	.list li::before {
		position: absolute;
		inset-inline-start: 0;
		color: var(--accent-text);
	}
	.list--dash li::before {
		content: '—';
	}
	.list--check li::before {
		content: '✓';
	}
	.list--arrow li::before {
		content: '›';
		font-weight: 700;
	}
	.list--number li::before {
		counter-increment: item;
		content: counter(item, decimal-leading-zero);
		font-size: 0.8em;
		top: 0.2em;
	}
	.list--number li {
		padding-inline-start: 2.2rem;
	}

	.stat {
		display: grid;
		gap: 0.25rem;
	}
	.stat-value {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-size: var(--step-6);
		line-height: 0.95;
		letter-spacing: var(--heading-tracking);
		color: var(--accent-large, var(--accent-text));
	}

	.quote {
		display: grid;
		gap: 0.9rem;
		margin: 0;
	}
	.quote--large blockquote {
		font-family: var(--font-heading);
		font-size: var(--step-3);
		line-height: 1.25;
		letter-spacing: var(--heading-tracking);
	}
	.quote--normal blockquote {
		font-size: var(--step-0);
	}
	.rating {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem;
	}

	.shape {
		flex: none;
	}
	.size--s {
		width: 4rem;
	}
	.size--m {
		width: 8rem;
	}
	.size--l {
		width: min(14rem, 100%);
	}
	.shape--circle,
	.shape--square,
	.shape--star {
		aspect-ratio: 1;
	}
	.shape--circle {
		border-radius: 50%;
	}
	.shape--pill {
		aspect-ratio: 2.4;
		border-radius: 999px;
	}
	.shape--arch {
		aspect-ratio: 3 / 4;
		border-radius: 999px 999px 0 0;
	}
	.shape--star {
		clip-path: polygon(
			50% 0%,
			61% 18%,
			82% 10%,
			79% 32%,
			100% 39%,
			85% 55%,
			96% 75%,
			74% 77%,
			68% 98%,
			50% 86%,
			32% 98%,
			26% 77%,
			4% 75%,
			15% 55%,
			0% 39%,
			21% 32%,
			18% 10%,
			39% 18%
		);
	}
	.shape--rule {
		width: 100%;
		height: 0.6rem;
	}
	.shape--rule.size--s {
		height: 0.25rem;
	}
	.shape--rule.size--l {
		height: 1.25rem;
	}

	.logos {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.5rem;
	}
	.logos a,
	.logos span {
		display: block;
	}
	.logos :global(img) {
		width: auto;
		object-fit: contain;
		max-width: 12rem;
	}
	.logos--s :global(img) {
		height: 1.5rem;
	}
	.logos--m :global(img) {
		height: 2.5rem;
	}
	.logos--l :global(img) {
		height: 3.5rem;
	}

	/* Code: always dark, monospaced, scrolling sideways rather than wrapping. */
	.code {
		margin: 0;
		width: 100%;
		border-radius: var(--radius);
		overflow: hidden;
		background: #161616;
		color: #e8e6e1;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		text-align: start;
	}
	:global(.aphex-site:is([data-shadows='hard'], [data-shadows='soft'])) .code {
		box-shadow: var(--shadow);
	}
	.code figcaption {
		padding: 0.6rem 1rem;
		border-bottom: 1px solid rgb(255 255 255 / 0.1);
		font:
			0.8125rem/1.4 ui-monospace,
			'SF Mono',
			Menlo,
			monospace;
		color: rgb(255 255 255 / 0.6);
	}
	.code pre {
		margin: 0;
		padding: 1rem;
		overflow-x: auto;
		font:
			0.8125rem/1.7 ui-monospace,
			'SF Mono',
			Menlo,
			monospace;
	}

	.space--s {
		height: 1rem;
	}
	.space--m {
		height: 3rem;
	}
	.space--l {
		height: 6rem;
	}
	/* Divider: a line in the part's colour, full width or a short rule. */
	.n-rule {
		width: 100%;
		margin-inline: 0;
		border: 0;
		border-top: 1px solid currentColor;
		opacity: 0.6;
	}
	.n-rule[data-line='dashed'] {
		border-top-style: dashed;
	}
	.n-rule[data-line='dotted'] {
		border-top-style: dotted;
		border-top-width: 2px;
	}
	.n-rule[data-line='thick'] {
		border-top-width: 3px;
		opacity: 1;
	}
	.n-rule[data-length='short'] {
		width: 4rem;
	}
	:global([data-align='center']) > .n-rule[data-length='short'] {
		margin-inline: auto;
	}
	.n-rule[data-space='s'] {
		margin-block: 0.25rem;
	}
	.n-rule[data-space='m'] {
		margin-block: 1rem;
	}
	.n-rule[data-space='l'] {
		margin-block: 2.25rem;
	}
	/* Table: ruled rows, scrolling sideways on a phone rather than squeezing. */
	.n-table {
		overflow-x: auto;
		width: 100%;
	}
	.n-table table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--step--1);
	}
	.n-table :is(th, td) {
		padding: 0.7rem 0.9rem 0.7rem 0;
		text-align: start;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
		vertical-align: top;
	}
	.n-table th {
		font-weight: 600;
		border-bottom-color: currentColor;
	}
	.n-table.striped tbody tr:nth-child(odd) {
		background: color-mix(in srgb, var(--ink) 4%, transparent);
	}
	.n-table.striped :is(th, td) {
		padding-inline-start: 0.9rem;
	}
	.n-form {
		width: 100%;
	}
	/* Live content: cards across, as many as chosen, one on a phone; or a plain list. */
	.n-live-grid,
	.n-live-list {
		list-style: none;
		margin: 0;
		padding: 0;
		width: 100%;
	}
	.n-live-grid {
		display: grid;
		grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
		gap: calc(1.5rem * var(--space, 1));
	}
	@media (max-width: 760px) {
		.n-live-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.n-live-list {
		display: grid;
	}
	.n-live-list > li {
		padding-block: 0.9rem;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
</style>
