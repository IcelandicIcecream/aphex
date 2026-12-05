<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { FeaturesBlock } from '$lib/site/types';
	import { hasImage } from '$lib/site/images';
	import { featuresLayout } from '$lib/site/layouts';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import Art from '../parts/Art.svelte';
	import Icon from '../parts/Icon.svelte';
	import Drift from '../parts/Drift.svelte';

	/**
	 * A set of things: services, features, reasons. Layouts that are built round
	 * photographs (tiles, alternating rows) fall back to cards when the items have
	 * none. A card that links lifts on hover and its photograph zooms in its frame.
	 * Tabs switch on click only.
	 */
	let { block, index }: { block: FeaturesBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const variant = $derived(featuresLayout(block, hasImage));
	/** Words over photos, either at the foot (overlay) or at the top (overlayTop). */
	const over = $derived(variant === 'overlay' || variant === 'overlayTop');
	const columns = $derived(Math.min(4, Math.max(2, block.columns ?? 3)));
	const drawn = $derived(block.imageStyle === 'illustrations');
	// Icons above the title, or in the card's top-right corner (a photograph keeps its place on top).
	const corner = $derived(block.iconPlace === 'corner');
	// Icons without the coloured tile behind them.
	const plainIcons = $derived(block.iconStyle === 'plain');
	/** Photos that open: the bands take the brand's colours in turn. */
	const BANDS = ['accent', 'inverse', 'highlight'] as const;
	// Photos that widen: the panel open now (the first, until the pointer or keyboard moves).
	let wide = $state(0);
	let tab = $state(0);
	const active = $derived(items[Math.min(tab, items.length - 1)]);

	/**
	 * Bento: on a six-column grid the first item takes four columns and two rows,
	 * the next two stack beside it, and the rest go three to a row, the last row
	 * shared out so it always reaches the edge.
	 */
	function bentoSpan(i: number, count: number): number {
		if (i === 0) return count === 1 ? 6 : count === 2 ? 3 : 4;
		if (count === 2) return 3;
		if (i <= 2) return 2;
		const rest = count - 3;
		const lastRow = rest % 3 || 3;
		return i - 3 >= rest - lastRow ? 6 / lastRow : 2;
	}

	// Big list: the hovered item's photo follows a mouse pointer, measured from its row.
	let pointer = $state({ x: 0, y: 0 });
	function follow(event: PointerEvent) {
		if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
		const row = event.target.closest('.entry');
		if (!row) return;
		const box = row.getBoundingClientRect();
		pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
	}
</script>

<section
	id={block.anchor || undefined}
	class="s-section features features--{variant}"
	data-block={index}
>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>

		{#if variant === 'alternating'}
			<div class="rows">
				{#each items as item, i (item._key ?? i)}
					<article class="row" {...edit.block(`[${index}].items[${i}]`)}>
						<Art image={item.image} ratio="4 / 3" href={item.link?._href} framing={item.framing} />
						<div class="row-copy">
							<h3 class="s-h2">{item.title}</h3>
							{#if item.body}<p class="s-lede">{item.body}</p>{/if}
							{#if item.link?._href}<Links
									links={[{ ...item.link, appearance: 'link' }]}
									edit={() => edit.block(`[${index}].items[${i}].link`)}
								/>{/if}
						</div>
					</article>
				{/each}
			</div>
		{:else if variant === 'bento'}
			<ul class="bento" class:pair={items.length === 2}>
				{#each items as item, i (item._key ?? i)}
					{@const photo = hasImage(item.image)}
					<li
						{...edit.block(`[${index}].items[${i}]`)}
						class="tile"
						class:big={i === 0 && items.length > 2}
						class:over={photo}
						class:s-card={!photo}
						class:lead={i === 0 && !photo}
						class:s-lift={Boolean(item.link?._href)}
						style:--span={bentoSpan(i, items.length)}
					>
						{#if photo}
							<Art
								image={item.image}
								ratio="auto"
								class="item-art"
								sizes={i === 0
									? '(max-width: 960px) 100vw, 66vw'
									: '(max-width: 960px) 100vw, 33vw'}
								framing={item.framing}
							/>
						{:else}
							<Icon
								symbol={item.symbol}
								emoji={item.icon}
								image={item.iconImage}
								plain={plainIcons}
							/>
						{/if}
						<div class="tile-copy">
							{#if item.tag}<p><span class="s-tag">{item.tag}</span></p>{/if}
							<h3 class="s-h3">
								{#if item.link?._href}<a href={item.link._href} class="stretch">{item.title}</a
									>{:else}{item.title}{/if}
							</h3>
							{#if item.body}<p class="s-muted">{item.body}</p>{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else if variant === 'index'}
			<ol class="index" onpointermove={follow} style:--x="{pointer.x}px" style:--y="{pointer.y}px">
				{#each items as item, i (item._key ?? i)}
					<li
						{...edit.block(`[${index}].items[${i}]`)}
						class="entry"
						class:has-art={hasImage(item.image)}
					>
						<span class="entry-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
						<h3 class="entry-title">
							{#if item.link?._href}<a href={item.link._href} class="stretch">{item.title}</a
								>{:else}{item.title}{/if}
						</h3>
						{#if item.body}<p class="entry-body s-muted">{item.body}</p>{/if}
						{#if hasImage(item.image)}<Art
								image={item.image}
								ratio="4 / 5"
								class="entry-art"
								sizes="18rem"
								framing={item.framing}
							/>{/if}
					</li>
				{/each}
			</ol>
		{:else if variant === 'tabs' && items.length > 0}
			<div class="tabs" role="tablist">
				{#each items as item, i (item._key ?? i)}
					<button
						type="button"
						role="tab"
						aria-selected={tab === i}
						class="tab"
						class:on={tab === i}
						onclick={() => (tab = i)}
						{...edit.block(`[${index}].items[${i}]`)}
					>
						{item.title}
					</button>
				{/each}
			</div>
			{#if active}
				<div class="panel" role="tabpanel">
					<div class="row-copy">
						<h3 class="s-h2">{active.title}</h3>
						{#if active.body}<p class="s-lede">{active.body}</p>{/if}
						{#if active.link?._href}<Links
								links={[{ ...active.link, appearance: 'link' }]}
								edit={() => edit.block(`[${index}].items[${items.indexOf(active)}].link`)}
							/>{/if}
					</div>
					<Art
						image={active.image}
						ratio="4 / 3"
						edit={edit.block(`[${index}].items[${items.indexOf(active)}].image`)}
						framing={active.framing}
					/>
				</div>
			{/if}
		{:else if variant === 'reveal'}
			<!-- Photos that open: a tall photo over a band of colour with the title; the band
			     grows on hover (or focus) to show the description. Touch screens show it. -->
			<ul class="reveal" style:--cols={Math.min(columns, Math.max(items.length, 1))}>
				{#each items as item, i (item._key ?? i)}
					<li
						{...edit.block(`[${index}].items[${i}]`)}
						class="opener"
						class:s-lift={Boolean(item.link?._href)}
					>
						<Art
							image={item.image}
							ratio="auto"
							class="opener-art"
							sizes="(max-width: 860px) 100vw, 33vw"
							framing={item.framing}
						/>
						<div class="band s-tone" data-tone={BANDS[i % BANDS.length]}>
							{#if item.tag}<p><span class="s-tag">{item.tag}</span></p>{/if}
							<h3 class="band-title">
								{#if item.link?._href}<a href={item.link._href} class="stretch">{item.title}</a
									>{:else}{item.title}{/if}
							</h3>
							{#if item.body}
								<div class="band-more"><p>{item.body}</p></div>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else if variant === 'panels'}
			<!-- Photos that widen: a row of photo panels, the title running up each narrow one;
			     the one under the pointer (or in focus) widens to show its words. -->
			<ul class="panels">
				{#each items as item, i (item._key ?? i)}
					<li
						{...edit.block(`[${index}].items[${i}]`)}
						class="pnl"
						class:on={wide === i}
						onpointerenter={() => (wide = i)}
						onfocusin={() => (wide = i)}
					>
						<Art
							image={item.image}
							ratio="auto"
							class="pnl-art"
							sizes="(max-width: 860px) 100vw, 50vw"
							framing={item.framing}
						/>
						<p class="pnl-side" aria-hidden="true">{item.title}</p>
						<div class="pnl-words s-tone" data-tone="surface">
							{#if item.tag}<p class="pnl-tag s-small">{item.tag}</p>{/if}
							<h3 class="pnl-title">
								{#if item.link?._href}<a href={item.link._href} class="stretch">{item.title}</a
									>{:else}{item.title}{/if}
							</h3>
							{#if item.body}<p class="s-small">{item.body}</p>{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else if variant === 'strip'}
			<!-- Moving photos: tall photo cards drifting across the page, the title at the top of each. -->
			{#snippet stripCard({ item, i }: { item: (typeof items)[number]; i: number })}
				<div class="strip-card" {...edit.block(`[${index}].items[${i}]`)}>
					<Art image={item.image} ratio="2 / 3" sizes="22rem" framing={item.framing} />
					<div class="strip-words">
						<h3 class="strip-title">
							{#if item.link?._href}<a href={item.link._href}>{item.title}</a
								>{:else}{item.title}{/if}
						</h3>
					</div>
				</div>
			{/snippet}
			<div class="strip-bleed">
				<Drift
					items={items.map((item, i) => ({ item, i }))}
					item={stripCard}
					seconds={7}
					gap="0.75rem"
					fade={false}
				/>
			</div>
		{:else if variant === 'list'}
			<ul class="list">
				{#each items as item, i (item._key ?? i)}
					<li {...edit.block(`[${index}].items[${i}]`)}>
						<h3 class="s-h3">
							{#if item.link?._href}<a class="s-textlink" href={item.link._href}>{item.title}</a
								>{:else}{item.title}{/if}
						</h3>
						{#if item.body}<p class="s-muted">{item.body}</p>{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<ul class="s-grid" style:--cols={columns}>
				{#each items as item, i (item._key ?? i)}
					{@const photo = hasImage(item.image)}
					<li
						{...edit.block(`[${index}].items[${i}]`)}
						class="item"
						class:s-card={variant !== 'grid' && !over}
						class:s-lift={Boolean(item.link?._href)}
						class:has-art={photo}
						class:over={over && photo}
						class:top={variant === 'overlayTop' && photo}
						class:cornered={corner &&
							!photo &&
							Boolean(item.symbol || item.icon || hasImage(item.iconImage))}
					>
						{#if photo}
							<Art
								image={item.image}
								ratio={drawn && !over ? '3 / 2' : variant === 'tiles' ? '4 / 5' : '4 / 3'}
								shape={drawn && !over ? 'none' : undefined}
								class="item-art {drawn ? 'drawn' : ''}"
								framing={item.framing}
							/>
						{:else}
							<Icon
								symbol={item.symbol}
								emoji={item.icon}
								image={item.iconImage}
								plain={plainIcons}
								class={corner ? 'corner' : ''}
							/>
						{/if}
						{#if item.tag}<p><span class="s-tag">{item.tag}</span></p>{/if}
						<h3 class="s-h3">
							{#if item.link?._href}<a href={item.link._href} class="stretch">{item.title}</a
								>{:else}{item.title}{/if}
						</h3>
						{#if item.body}<p class="s-muted">{item.body}</p>{/if}
					</li>
				{/each}
			</ul>
		{/if}

		{#if block.links?.length}<Links
				links={block.links}
				class="s-after"
				edit={(l) => edit.block(`[${index}].links[${l}]`)}
			/>{/if}
	</div>
</section>

<style>
	/* Photos that widen */
	.panels {
		display: flex;
		gap: 0;
		height: clamp(26rem, 38vw, 34rem);
		width: 100vw;
		margin: 0 calc(50% - 50vw);
		padding: 0;
		list-style: none;
	}
	.pnl {
		position: relative;
		flex: 1 1 0;
		min-width: 0;
		overflow: hidden;
		isolation: isolate;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		transition: flex-grow 0.6s var(--ease);
	}
	.pnl.on {
		flex-grow: 2.6;
	}
	.pnl :global(.pnl-art) {
		position: absolute;
		inset: 0;
		height: 100%;
		border-radius: 0;
		z-index: -1;
	}
	.pnl :global(.pnl-art img) {
		height: 100%;
		object-fit: cover;
	}
	.pnl-side {
		position: absolute;
		right: 1.1rem;
		bottom: 1.5rem;
		margin: 0;
		writing-mode: vertical-rl;
		rotate: 180deg;
		color: #fff;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		font-size: var(--step-2);
		text-shadow: 0 1px 12px rgb(0 0 0 / 0.45);
		white-space: nowrap;
		transition: opacity 0.3s ease;
	}
	.pnl.on .pnl-side {
		opacity: 0;
	}
	.pnl-words {
		grid-row: 2;
		display: grid;
		gap: 0.4rem;
		padding: calc(1.5rem * var(--space)) calc(1.75rem * var(--space));
		background: var(--bg);
		translate: 0 100%;
		opacity: 0;
		transition:
			translate 0.5s var(--ease),
			opacity 0.3s ease;
	}
	.pnl.on .pnl-words {
		translate: 0 0;
		opacity: 1;
		transition-delay: 0.15s;
	}
	.pnl-words p {
		margin: 0;
		max-width: 34rem;
	}
	.pnl-tag {
		color: var(--muted);
	}
	.pnl-title {
		margin: 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-2);
		line-height: 1.15;
	}
	.pnl-title a {
		color: inherit;
		text-decoration: none;
	}
	/* Phones: no pointer to widen one, so the panels stack, each showing its words. */
	@media (max-width: 860px) {
		.panels {
			flex-direction: column;
			height: auto;
			gap: 0.75rem;
			width: auto;
			margin: 0;
		}
		.pnl {
			min-height: 22rem;
			border-radius: var(--radius);
		}
		.pnl-side {
			display: none;
		}
		.pnl-words {
			translate: none;
			opacity: 1;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.pnl,
		.pnl-words {
			transition: none;
		}
	}

	/* Moving photos */
	.strip-bleed {
		width: 100vw;
		margin-inline: calc(50% - 50vw);
	}
	.strip-card {
		position: relative;
		width: clamp(15rem, 22vw, 21rem);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.strip-card :global(.s-media) {
		border-radius: 0;
	}
	.strip-words {
		position: absolute;
		inset: 0 0 auto;
		padding: 1.4rem 1.25rem 4rem;
		background: linear-gradient(to bottom, rgb(0 0 0 / 0.45), rgb(0 0 0 / 0));
		color: #fff;
	}
	.strip-title {
		margin: 0;
		text-align: center;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-2);
		line-height: 1.1;
	}
	.strip-title a {
		color: inherit;
		text-decoration: none;
	}

	/* Photos that open */
	.reveal {
		display: grid;
		grid-template-columns: repeat(var(--cols, 3), minmax(0, 1fr));
		gap: calc(1rem * var(--space));
		list-style: none;
		margin: 0;
		padding: 0;
		align-items: end;
	}
	.opener {
		position: relative;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		height: clamp(28rem, 46vw, 40rem);
		border-radius: var(--radius);
		overflow: hidden;
		isolation: isolate;
	}
	.opener :global(.opener-art) {
		height: 100%;
		min-height: 0;
		border-radius: 0;
	}
	.opener :global(.opener-art img) {
		height: 100%;
		object-fit: cover;
	}
	.band {
		display: grid;
		gap: 0;
		padding: calc(1.6rem * var(--space)) calc(1.75rem * var(--space)) calc(1.75rem * var(--space));
		background: var(--bg);
		color: var(--ink);
	}
	.band-title {
		margin: 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-2);
		line-height: 1.1;
	}
	.band-title a {
		color: inherit;
		text-decoration: none;
	}
	/* The description: folded to nothing, opened by animating its row from 0fr to 1fr. */
	.band-more {
		display: grid;
		grid-template-rows: 0fr;
		opacity: 0;
		transition:
			grid-template-rows 0.45s var(--ease, ease),
			opacity 0.3s ease,
			margin 0.45s var(--ease, ease);
	}
	.band-more > p {
		min-height: 0;
		overflow: hidden;
		margin: 0;
		max-width: 34rem;
		font-size: var(--step-0);
		line-height: 1.5;
	}
	.opener:hover .band-more,
	.opener:focus-within .band-more {
		grid-template-rows: 1fr;
		opacity: 1;
		margin-top: 1rem;
	}
	.opener :global(.opener-art img) {
		transition: scale 0.6s var(--ease, ease);
	}
	.opener:hover :global(.opener-art img) {
		scale: 1.03;
	}
	@media (hover: none) {
		.band-more {
			grid-template-rows: 1fr;
			opacity: 1;
			margin-top: 0.75rem;
		}
	}
	@media (max-width: 860px) {
		.reveal {
			grid-template-columns: minmax(0, 1fr);
		}
		.opener {
			height: auto;
			grid-template-rows: auto auto;
		}
		.opener :global(.opener-art) {
			aspect-ratio: 4 / 3 !important;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.band-more,
		.opener :global(.opener-art img) {
			transition: none;
		}
	}

	.item {
		position: relative;
		display: grid;
		align-content: start;
		gap: 0.75rem;
	}
	/* An icon in the top-right corner: its own first row, beside the tag when there is one. */
	.item.cornered {
		grid-template-columns: minmax(0, 1fr) auto;
	}
	.item.cornered > :global(*) {
		grid-column: 1 / -1;
	}
	.item.cornered > :global(.s-icon.corner) {
		grid-column: 2;
		grid-row: 1;
	}
	.item.cornered > :global(p:has(.s-tag)) {
		grid-column: 1;
		grid-row: 1;
		align-self: start;
	}
	/* Cards: a photograph runs to the card's edges, above its words. */
	.item :global(.item-art.drawn) {
		max-height: 9rem;
	}
	.features--cards .item.has-art :global(.item-art:not(.drawn)) {
		margin: calc(-1.75rem * var(--space)) calc(-1.75rem * var(--space)) 0.5rem;
		border-radius: var(--radius) var(--radius) 0 0;
	}
	.features--cards .item.has-art {
		overflow: hidden;
	}

	/* Words over photos: the words at the foot of the photograph, on a fixed dark fade. */
	.item.over {
		position: relative;
		display: grid;
		align-content: end;
		min-height: 22rem;
		padding: calc(1.75rem * var(--space));
		border-radius: var(--radius);
		overflow: hidden;
		isolation: isolate;
		color: #ffffff;
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.86);
	}
	.item.over :global(.item-art) {
		position: absolute;
		inset: 0;
		z-index: -2;
		aspect-ratio: auto !important;
		border-radius: 0;
	}
	.item.over::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: linear-gradient(
			to top,
			rgb(0 0 0 / 0.82),
			rgb(0 0 0 / 0.35) 55%,
			rgb(0 0 0 / 0.05)
		);
	}
	.item.over .s-h3 {
		font-size: var(--step-2);
	}
	/* At the top: the title and its words at the card's head, over a fade from the top; a taller card. */
	.item.over.top {
		align-content: start;
		min-height: clamp(24rem, 34vw, 30rem);
	}
	.item.over.top::before {
		background: linear-gradient(
			to bottom,
			rgb(0 0 0 / 0.72),
			rgb(0 0 0 / 0.3) 45%,
			rgb(0 0 0 / 0) 75%
		);
	}
	.item.over.top .s-h3 {
		font-size: var(--step-3);
	}
	.item.over.top p {
		max-width: 30rem;
	}

	/* A brand that centres its headings centres the items under them too. */
	:global(.aphex-site[data-heads='center']) .features--grid .item {
		justify-items: center;
		text-align: center;
	}

	.features--tiles .item {
		padding: 0;
		border: 0;
		background: none;
	}
	.features--tiles .item :global(.s-media) {
		margin-bottom: 0.5rem;
	}
	.stretch {
		text-decoration: none;
	}
	.stretch::after {
		content: '';
		position: absolute;
		inset: 0;
	}
	.rows {
		display: grid;
		gap: calc(4.5rem * var(--space));
	}
	.row,
	.panel {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: calc(3.5rem * var(--space));
		align-items: start;
	}
	.row-copy {
		display: grid;
		gap: 1rem;
	}
	.panel {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
	}
	@media (max-width: 800px) {
		.row,
		.panel {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-bottom: 2rem;
	}
	.tab {
		padding: 0.6rem 1.1rem;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: var(--radius-button);
		background: transparent;
		font-weight: 500;
		cursor: pointer;
		transition:
			background-color 150ms var(--ease),
			color 150ms var(--ease);
	}
	.tab.on {
		background: var(--ink);
		color: var(--bg);
		border-color: var(--ink);
	}
	.list {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 2rem calc(3rem * var(--space));
	}
	@media (max-width: 700px) {
		.list {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.list li {
		display: grid;
		gap: 0.4rem;
		padding-top: 1.25rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}

	/* Bento: one big tile, the rest around it, on six columns. */
	.bento {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		grid-auto-rows: minmax(15rem, auto);
		gap: var(--gap);
	}
	.tile {
		position: relative;
		grid-column: span var(--span, 2);
		display: grid;
		align-content: space-between;
		gap: 1.5rem;
	}
	.tile.big {
		grid-row: span 2;
	}
	.tile-copy {
		display: grid;
		gap: 0.6rem;
		max-width: 34rem;
	}
	.tile.big .s-h3,
	.bento.pair .s-h3 {
		font-size: var(--step-3);
		line-height: 1.08;
	}
	.tile.big .s-muted {
		font-size: var(--step-0);
	}
	/* The first tile without a photograph sits on the accent, so the grid has a lead. */
	.tile.lead {
		background: var(--accent);
		border-color: transparent;
		color: var(--on-accent);
		--ink: var(--on-accent);
		--muted: color-mix(in srgb, var(--on-accent) 82%, transparent);
		--accent-text: var(--on-accent);
	}
	/* A tile with a photograph: the photograph fills it, the words on a dark fade at its foot. */
	.tile.over {
		align-content: end;
		padding: calc(1.75rem * var(--space));
		border-radius: var(--radius);
		overflow: hidden;
		isolation: isolate;
		color: #ffffff;
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.86);
	}
	.tile.over :global(.item-art) {
		position: absolute;
		inset: 0;
		z-index: -2;
		border-radius: 0;
	}
	.tile.over::before {
		content: '';
		position: absolute;
		inset: 0;
		z-index: -1;
		background: linear-gradient(to top, rgb(0 0 0 / 0.78), rgb(0 0 0 / 0.25) 55%, rgb(0 0 0 / 0));
	}
	@media (max-width: 960px) {
		.bento {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.tile {
			grid-column: span 1;
		}
		.tile.big {
			grid-column: 1 / -1;
			grid-row: auto;
			min-height: 22rem;
		}
	}
	@media (max-width: 640px) {
		.bento {
			grid-template-columns: minmax(0, 1fr);
			grid-auto-rows: minmax(12rem, auto);
		}
	}

	/* Big list: one item a row, its title large; a mouse brings its photograph along. */
	.index {
		position: relative;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.entry {
		position: relative;
		display: grid;
		grid-template-columns: 3.5rem minmax(0, 1.4fr) minmax(0, 1fr);
		align-items: baseline;
		gap: 0 2rem;
		padding-block: calc(1.6rem * var(--space));
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.entry-n {
		font-size: var(--step--1);
		font-variant-numeric: tabular-nums;
		color: var(--muted);
	}
	.entry-title {
		margin: 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		text-transform: var(--heading-transform);
		font-style: var(--heading-style);
		font-size: var(--step-4);
		line-height: 1.02;
		transition:
			transform 300ms var(--ease),
			color 200ms var(--ease);
	}
	.entry-body {
		margin: 0;
	}
	.entry-title a {
		color: inherit;
	}
	/* The photograph: hidden until its row is hovered, then it follows the mouse. */
	.entry :global(.entry-art) {
		position: absolute;
		z-index: 2;
		left: 0;
		top: 0;
		width: clamp(11rem, 16vw, 15rem);
		pointer-events: none;
		opacity: 0;
		translate: calc(var(--x, 50%) - 50%) calc(var(--y, 0px) - 50%);
		scale: 0.92;
		rotate: -3deg;
		transition:
			opacity 220ms var(--ease),
			scale 320ms var(--ease);
		box-shadow: 0 24px 60px -24px rgb(0 0 0 / 0.45);
	}
	@media (hover: hover) and (pointer: fine) {
		.entry.has-art:hover :global(.entry-art) {
			opacity: 1;
			scale: 1;
		}
		.entry:hover .entry-title {
			transform: translateX(0.5rem);
			color: var(--accent-large, var(--accent-text));
		}
	}
	/* Touch screens: no hover, so the photograph is a thumbnail at the row's end. */
	@media (hover: none), (max-width: 760px) {
		.entry {
			grid-template-columns: 2.5rem minmax(0, 1fr) auto;
			gap: 0.4rem 1rem;
		}
		.entry-body {
			grid-column: 2;
		}
		.entry :global(.entry-art) {
			position: static;
			grid-column: 3;
			grid-row: 1 / span 2;
			width: 4.5rem;
			opacity: 1;
			translate: none;
			scale: none;
			rotate: none;
			box-shadow: none;
			align-self: center;
		}
	}
	@media (max-width: 760px) {
		.entry-title {
			font-size: var(--step-3);
		}
	}
</style>
