<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import { useSite } from '$lib/site/context';
	import type { HeroBlock } from '$lib/site/types';
	import { formFor } from '$lib/site/forms';
	import {
		heroHasPicture,
		heroLayout,
		isVideoHero,
		layoutHasPicture,
		movingPhotos,
		type MovingPhoto
	} from '$lib/site/hero-media';
	import Links from '../parts/Links.svelte';
	import Art from '../parts/Art.svelte';
	import Rating from '../parts/Rating.svelte';
	import Marked from '../parts/Marked.svelte';
	import SiteForm from '../parts/SiteForm.svelte';
	import { highlight } from '$lib/site/highlight';
	import { hangOf } from '$lib/site/hang';
	import { hasImage } from '$lib/site/images';
	import Drift from '../parts/Drift.svelte';

	/**
	 * The opening section. A layout that needs a photograph falls back to centred
	 * text without one. Full-bleed puts the photograph across the page and the
	 * words on the ground below it; overlay puts the words on the photograph, over
	 * a fixed dark scrim so they're always readable; poster sets the heading as
	 * wide as the page; wordmark fits it to the page's width exactly, on one line
	 * (an agency's name, the way Instrument and Pentagram open), with the
	 * photograph, when there is one, full width under it; columns sets it like the
	 * top of a working document (Cargo's studio templates): the heading in the
	 * left column at a modest size, the words and links in the right. The first hero on a page enters once on load (site.css,
	 * `data-enter`).
	 */
	let { block, index }: { block: HeroBlock; index: number } = $props();
	// `subheading` is the old name, still on pages made before every section said `intro` (scripts/tidy-sections.mjs).
	const intro = $derived(block.intro || block.subheading);
	const edit = useEdit();
	const form = $derived(formFor(block));
	const first = $derived(index === 0);
	// An image hero draws its image; a video hero its video over its still. Each
	// reads only the fields the owner can see for that choice (site/hero-media.ts).
	const photo = $derived(layoutHasPicture(block) && heroHasPicture(block));
	const site = useSite();
	/**
	 * Where the photograph goes: the photo itself, or in preview the empty slot
	 * that says "Add a photo here", so choosing a photo layout shows it before
	 * there's a photo. The live site drops what's missing (the fallbacks below).
	 */
	const pictured = $derived(photo || (site.preview && layoutHasPicture(block)));
	const video = $derived(isVideoHero(block));
	const art = $derived(
		video
			? {
					image: block.poster,
					video: block.video?.asset?.url,
					edit: edit.block(`[${index}].video`)
				}
			: { image: block.image, video: undefined, edit: edit.block(`[${index}].image`) }
	);
	/**
	 * Moving photos: `stream` drifts them in three columns beside the words, up
	 * and down by turns; `parade` drifts them as staggered cards under centred
	 * words; on `overlay` they're chips along the photograph's foot. Each needs
	 * three with a photo; fewer, and stream and parade fall back to centred words.
	 */
	// A Dishes from a menu entry brings every dish on it with a photo (site/hero-media.ts).
	const moving = $derived(
		movingPhotos(block.photos, hasImage).map((p, n) => ({
			p: p as MovingPhoto & { image: HeroBlock['image'] },
			i: p.i,
			n
		}))
	);
	const columnsOf = $derived([0, 1, 2].map((c) => moving.filter((_, n) => n % 3 === c)));
	const BANDS = ['accent', 'inverse', 'highlight'] as const;
	const variant = $derived.by(() => {
		const chosen = heroLayout(block);
		// Centred with no photo is words only, set larger (it was a layout of its own, Text only).
		if (chosen === 'centered' && !pictured) return 'minimal';
		if ((chosen === 'stream' || chosen === 'parade') && moving.length < 3) return 'centered';
		if (
			(chosen === 'split' ||
				chosen === 'fullBleed' ||
				chosen === 'overlay' ||
				chosen === 'scatter') &&
			!pictured
		)
			return 'centered';
		return chosen;
	});
	const centred = $derived(variant === 'centered' || variant === 'minimal' || variant === 'parade');
	/** The photograph reaches into the next section: only where it ends the section (site.css, [data-hang]). */
	const hang = $derived(
		photo && (variant === 'centered' || variant === 'wordmark' || variant === 'split')
			? hangOf(block.hang)
			: undefined
	);
	const hangs = $derived(hang ? ' s-hang' : '');
	const heading = $derived(
		variant === 'poster'
			? 's-h1 poster-h'
			: variant === 'scatter'
				? 's-h1 scatter-h'
				: variant === 'wordmark'
					? 's-h1 mark-h'
					: variant === 'columns'
						? 's-h1 cols-h'
						: 's-h1'
	);

	/**
	 * Wordmark: the heading's size in container units, so it scales with the
	 * page. A guess from its length to begin with, then measured once the fonts
	 * are in: type grows in proportion, so one measurement fits it at any width.
	 */
	const plain = $derived((block.heading ?? '').replace(/\*/g, ''));
	let fit = $state<number | null>(null);
	const guess = $derived(Math.min(40, 100 / Math.max(1, plain.length * 0.6)));
	let markEl = $state<HTMLElement>();
	$effect(() => {
		if (variant !== 'wordmark' || !markEl) return;
		const el = markEl;
		void plain;
		let cancelled = false;
		const measure = () => {
			if (cancelled) return;
			const box = el.parentElement?.clientWidth ?? 0;
			const now = parseFloat(getComputedStyle(el).fontSize);
			if (!box || !now || !el.scrollWidth) return;
			const size = (now * box) / el.scrollWidth;
			fit = Math.min(40, (size / box) * 100 * 0.995);
		};
		fit = null;
		requestAnimationFrame(measure);
		document.fonts?.ready.then(() => requestAnimationFrame(measure));
		return () => (cancelled = true);
	});
	// The space between scattered words, so the line can wrap there. A name, because
	// lint refuses a bare string in braces and Prettier drops an entity there.
	const space = ' ';
	/**
	 * Scatter (shown as “Big words over the photograph”): the heading set huge and
	 * lowercase across the photograph, left-aligned and wrapping as words do, with
	 * one word on a block of colour: the `*marked*` ones when the owner marked any,
	 * else the last (usually the place). It once zigzagged every word across the
	 * frame on alternating blocks; owners found that messy, so it reads as one line now.
	 */
	const scattered = $derived.by(() => {
		const words = highlight(block.heading).flatMap((segment) =>
			segment.text
				.split(/\s+/)
				.filter(Boolean)
				.map((text) => ({ text, mark: segment.mark }))
		);
		const marked = words.some((word) => word.mark);
		return words.map((word, i) => ({
			text: word.text,
			block: marked ? word.mark : i === words.length - 1 && words.length > 1
		}));
	});
</script>

<section
	id={block.anchor || undefined}
	class="s-section hero hero--{variant}"
	data-block={index}
	data-hang={hang}
	data-enter={first ? '' : undefined}
>
	{#if variant === 'fullBleed'}
		<Art
			image={art.image}
			video={art.video}
			ratio="auto"
			sizes="100vw"
			priority={first}
			class="bleed"
			edit={art.edit}
			framing={block.framing}
		/>
	{:else if variant === 'overlay' || variant === 'scatter'}
		<Art
			image={art.image}
			video={art.video}
			ratio="auto"
			sizes="100vw"
			priority={first}
			class="cover"
			edit={art.edit}
			framing={block.framing}
		/>
		<div class="scrim" aria-hidden="true"></div>
	{/if}
	<div class="s-container inner">
		<div class="copy">
			{#if block.eyebrow}<p class="s-eyebrow" data-enter-step>{block.eyebrow}</p>{/if}
			{#if variant === 'scatter'}
				<svelte:element
					this={first ? 'h1' : 'h2'}
					class={heading}
					aria-label={block.heading?.replace(/\*/g, '')}
				>
					{#each scattered as word, w (w)}<span
							class="word"
							class:word--block={word.block}
							aria-hidden="true">{word.text}</span
						>{space}{/each}
				</svelte:element>
			{:else if variant === 'wordmark'}
				<svelte:element
					this={first ? 'h1' : 'h2'}
					class={heading}
					bind:this={markEl}
					style:--fit={fit ?? guess}><Marked text={block.heading} /></svelte:element
				>
			{:else}
				<svelte:element this={first ? 'h1' : 'h2'} class={heading}
					><Marked text={block.heading} /></svelte:element
				>
			{/if}
			{#if intro}<p class="s-lede sub" data-enter-step style="--step: 1">{intro}</p>{/if}
			{#if block.rating}<div data-enter-step style="--step: 2" {...edit.block(`[${index}].rating`)}>
					<Rating rating={block.rating} />
				</div>{/if}
			{#if form}
				<div class="inline-form" data-enter-step style="--step: 2"><SiteForm {form} compact /></div>
			{/if}
			<div data-enter-step style="--step: 3">
				<Links
					links={block.links}
					center={centred}
					edit={(l) => edit.block(`[${index}].links[${l}]`)}
				/>
			</div>
			{#if block.trustPoints?.length}
				<ul
					class="s-chips"
					data-enter-step
					style="--step: 4"
					style:justify-content={centred ? 'center' : undefined}
				>
					{#each block.trustPoints as point, i (i)}<li>{point}</li>{/each}
				</ul>
			{/if}
		</div>
		{#if variant === 'stream'}
			{#snippet streamPhoto({ p, i }: (typeof moving)[number])}
				<div class="stream-photo" {...edit.block(`[${index}].photos[${i}]`)}>
					<Art
						image={p.image}
						ratio="4 / 5"
						sizes="16rem"
						alt={p.label ?? ''}
						framing={p.framing}
					/>
				</div>
			{/snippet}
			<div class="stream" aria-hidden="true">
				{#each columnsOf as column, c (c)}
					<Drift
						items={column}
						item={streamPhoto}
						axis="y"
						seconds={9}
						gap="0.75rem"
						reverse={c % 2 === 1}
					/>
				{/each}
			</div>
		{:else if variant === 'split'}
			<Art
				image={art.image}
				video={art.video}
				ratio="4 / 5"
				priority={first}
				class={hangs.trim() || undefined}
				edit={art.edit}
				framing={block.framing}
			/>
		{:else if variant === 'wordmark' && pictured}
			<Art
				image={art.image}
				video={art.video}
				ratio="16 / 7"
				sizes="100vw"
				priority={first}
				class="wide mark-art{hangs}"
				edit={art.edit}
				framing={block.framing}
			/>
		{:else if variant === 'centered' && pictured}
			<Art
				image={art.image}
				video={art.video}
				ratio="16 / 9"
				sizes="(max-width: 1200px) 100vw, 74rem"
				priority={first}
				class="wide{hangs}"
				edit={art.edit}
				framing={block.framing}
			/>
		{/if}
	</div>
	{#if variant === 'parade'}
		{#snippet paradeCard({ p, i, n }: (typeof moving)[number])}
			<div class="parade-card" class:low={n % 2 === 1} {...edit.block(`[${index}].photos[${i}]`)}>
				<Art image={p.image} ratio="5 / 6" sizes="20rem" alt="" framing={p.framing} />
				{#if p.label || p.note}
					<div class="parade-band s-tone" data-tone={BANDS[n % BANDS.length]}>
						{#if p.note}<p class="parade-note">{p.note}</p>{/if}
						{#if p.label}<p class="parade-label">{p.label}</p>{/if}
					</div>
				{/if}
			</div>
		{/snippet}
		<div class="parade" data-enter-step style="--step: 4">
			<Drift
				items={moving}
				item={paradeCard}
				seconds={7}
				gap="0.75rem"
				fade={false}
				class="parade-drift"
			/>
		</div>
	{:else if variant === 'overlay' && moving.length}
		{#snippet chip({ p, i }: (typeof moving)[number])}
			<span class="hero-chip" {...edit.block(`[${index}].photos[${i}]`)}>
				<span class="hero-chip-pic"
					><Art image={p.image} ratio="1 / 1" sizes="5rem" alt="" framing={p.framing} /></span
				>
				{#if p.label}<span>{p.label}</span>{/if}
			</span>
		{/snippet}
		<div class="chips-ribbon" data-enter-step style="--step: 4">
			<Drift items={moving} item={chip} seconds={6} gap="0.75rem" />
		</div>
	{/if}
</section>

<style>
	/* Words beside moving photos: three columns drifting up and down by turns, the hero's full height. */
	.hero--stream {
		padding-block: 0;
	}
	.hero--stream .inner {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
		min-height: min(52rem, 88svh);
	}
	.hero--stream .copy {
		padding-block: var(--section-top, var(--section-y)) var(--section-bottom, var(--section-y));
	}
	.stream {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.75rem;
		height: min(52rem, 88svh);
		align-self: stretch;
	}
	.stream-photo :global(.s-media) {
		border-radius: min(var(--radius, 0.5rem), 0.75rem);
	}
	@media (max-width: 860px) {
		.hero--stream .inner {
			grid-template-columns: minmax(0, 1fr);
			min-height: 0;
		}
		.hero--stream .copy {
			padding-block: var(--section-top, var(--section-y)) 0;
		}
		.stream {
			height: 26rem;
			margin-bottom: var(--section-bottom, var(--section-y));
		}
	}

	/* Moving cards: under the centred words, across the page, every other card set lower. */
	.parade {
		margin-top: calc(3.5rem * var(--space));
	}
	/* Room inside the drift for the lowered cards. */
	.parade :global(.parade-drift) {
		padding-bottom: 3.5rem;
	}
	.chips-ribbon,
	.parade {
		min-width: 0;
	}
	.parade-card {
		width: clamp(14rem, 21vw, 19rem);
		border-radius: var(--radius);
		overflow: hidden;
	}
	.parade-card.low {
		translate: 0 3.25rem;
	}
	.parade-card :global(.s-media) {
		border-radius: 0;
	}
	.parade-band {
		display: grid;
		gap: 0.25rem;
		padding: 1.1rem 1.25rem 1.3rem;
		background: var(--bg);
		color: var(--ink);
	}
	.parade-note {
		margin: 0;
		font-size: var(--step--2);
		letter-spacing: 0.12em;
		text-transform: uppercase;
		opacity: 0.75;
	}
	.parade-label {
		margin: 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-2);
		line-height: 1.1;
	}

	/* Chips along the foot of a photograph hero. */
	.chips-ribbon {
		position: relative;
		z-index: 1;
		margin-top: calc(3rem * var(--space));
	}
	.hero-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.85rem;
		padding: 0.4rem 1.1rem 0.4rem 0.4rem;
		border-radius: 0.6rem;
		background: rgb(255 255 255 / 0.88);
		color: #111;
		font-weight: 500;
		white-space: nowrap;
		backdrop-filter: blur(8px);
	}
	.hero-chip-pic {
		display: block;
		width: 3.75rem;
	}
	.hero-chip-pic :global(.s-media) {
		border-radius: 0.4rem;
	}

	.hero {
		padding-block: calc(var(--section-top, var(--section-y)) * 1.1)
			calc(var(--section-bottom, var(--section-y)) * 1.1);
	}
	.inner {
		display: grid;
		gap: calc(3.5rem * var(--space));
	}
	/*
	 * The words measure themselves: the column is a size container, so it keeps
	 * to its grid track whatever is inside it, and the heading is capped by the
	 * column's width as well as the viewport's. Without it a big, capitalised
	 * heading with one long word ("ELECTRICIANS") sets wider than a split hero's
	 * half, runs under the photograph and drags the paragraph with it.
	 */
	.copy {
		display: grid;
		gap: 1.5rem;
		justify-items: start;
		container-type: inline-size;
		width: 100%;
	}
	.copy > .s-h1:not(.poster-h, .mark-h, .cols-h) {
		font-size: min(var(--step-6), 15cqi);
	}
	:global(.aphex-site:is([data-headings='uppercase'], [data-headings='wide']))
		.copy
		> .s-h1:not(.poster-h, .mark-h, .cols-h) {
		font-size: min(var(--step-6), 11.5cqi);
	}
	.hero--centered .copy,
	.hero--minimal .copy,
	.hero--parade .copy {
		justify-items: center;
		text-align: center;
		max-width: 52rem;
		margin-inline: auto;
	}
	.hero--centered .sub,
	.hero--minimal .sub,
	.hero--parade .sub {
		margin-inline: auto;
	}
	.hero--minimal .s-h1 {
		font-size: var(--step-7);
	}
	@media (max-width: 640px) {
		.poster-h {
			font-size: var(--step-8);
		}
	}
	.inline-form {
		width: min(100%, 30rem);
	}
	.hero--split .inner {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: center;
	}
	@media (max-width: 860px) {
		.hero--split .inner {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.hero--fullBleed {
		padding-top: 0;
	}
	.hero :global(.bleed) {
		height: min(62vh, 38rem);
		border-radius: 0;
		margin-bottom: calc(3rem * var(--space));
	}
	.hero--fullBleed .copy {
		max-width: 50rem;
	}

	/* Words on the photograph: the scrim is fixed, not the brand's, so white text always reads. */
	.hero--overlay {
		position: relative;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: end;
		min-height: min(88svh, 52rem);
		isolation: isolate;
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.84);
		--accent-text: #ffffff;
		--accent2-text: #ffffff;
		--line: rgb(255 255 255 / 0.3);
		color: #ffffff;
	}
	.hero--overlay :global(.cover) {
		position: absolute;
		inset: 0;
		z-index: -2;
		border-radius: 0;
	}
	.scrim {
		position: absolute;
		inset: 0;
		z-index: -1;
		background: linear-gradient(
			to top,
			rgb(0 0 0 / 0.72),
			rgb(0 0 0 / 0.25) 65%,
			rgb(0 0 0 / 0.12)
		);
	}
	.hero--overlay .copy {
		max-width: 48rem;
	}

	/* Scatter: big words stepping across the photograph, every other one on a block of colour. */
	.hero--scatter {
		position: relative;
		display: grid;
		align-items: center;
		min-height: min(92svh, 56rem);
		isolation: isolate;
		--ink: #ffffff;
		--muted: rgb(255 255 255 / 0.88);
		--line: rgb(255 255 255 / 0.3);
		color: #ffffff;
	}
	.hero--scatter :global(.cover) {
		position: absolute;
		inset: 0;
		z-index: -2;
		border-radius: 0;
	}
	.hero--scatter .scrim {
		background: linear-gradient(
			to top,
			rgb(0 0 0 / 0.62),
			rgb(0 0 0 / 0.18) 55%,
			rgb(0 0 0 / 0.28)
		);
	}
	.hero--scatter .copy {
		justify-items: stretch;
	}
	.hero--scatter {
		align-items: end;
	}
	.hero--scatter .copy > .scatter-h {
		max-width: 14ch;
		font-size: min(var(--step-8), 16cqi);
		line-height: 0.95;
		text-transform: lowercase;
		text-wrap: balance;
		text-shadow: 0 2px 30px rgb(0 0 0 / 0.3);
	}
	:global(.aphex-site:is([data-headings='uppercase'], [data-headings='wide']))
		.hero--scatter
		.copy
		> .scatter-h {
		text-transform: uppercase;
		font-size: var(--step-7);
	}
	.word--block {
		display: inline-block;
		background: var(--brand-accent);
		color: var(--brand-on-accent);
		padding: 0 0.14em 0.06em;
		text-shadow: none;
		border-radius: calc(var(--radius) * 0.5);
		box-decoration-break: clone;
	}
	.hero--scatter .copy > :not(.scatter-h) {
		justify-self: start;
	}
	.hero--scatter .sub {
		max-width: 34rem;
	}

	/* Poster: one line of type as wide as the page; the rest in a row under it. */
	.poster-h {
		/* off-scale: one line as wide as the page, past the largest step */
		font-size: clamp(3.25rem, calc(12.5vw * var(--type-scale-2, 1)), 15rem);
		line-height: 0.9;
		max-width: none;
	}
	/* Columns: a document's top row, the heading left, the rest right, a rule under. */
	.hero--columns {
		padding-block: calc(var(--section-top, var(--section-y)) * 0.6)
			calc(var(--section-bottom, var(--section-y)) * 0.6);
	}
	.hero--columns .copy {
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		column-gap: calc(3rem * var(--space));
		row-gap: 1rem;
		align-items: start;
	}
	.hero--columns .copy > :global(*) {
		grid-column: 2;
	}
	.hero--columns .copy > .s-eyebrow {
		grid-column: 1 / -1;
	}
	.hero--columns .copy > .cols-h {
		grid-column: 1;
		grid-row: span 3;
		font-size: var(--step-4);
		line-height: 1.08;
		max-width: 18ch;
	}
	@media (max-width: 760px) {
		.hero--columns .copy {
			grid-template-columns: minmax(0, 1fr);
		}
		.hero--columns .copy > :global(*),
		.hero--columns .copy > .cols-h {
			grid-column: 1;
			grid-row: auto;
		}
	}

	/* Wordmark: the heading on one line, fitted to the column's width; the rest in a row under it. */
	.mark-h {
		font-size: calc(var(--fit) * 1cqi);
		line-height: 0.85;
		white-space: nowrap;
		max-width: none;
		width: max-content;
		letter-spacing: min(var(--heading-tracking, 0em), -0.02em);
	}
	.hero--wordmark .copy {
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		column-gap: 3rem;
	}
	.hero--wordmark .copy > :global(*) {
		grid-column: 1 / -1;
	}
	.hero--wordmark .copy > .sub {
		grid-column: 1;
		max-width: 36rem;
	}
	.hero--wordmark .copy > .sub + :global(div) {
		grid-column: 2;
	}
	@media (max-width: 760px) {
		.hero--wordmark .copy > .sub,
		.hero--wordmark .copy > .sub + :global(div) {
			grid-column: 1 / -1;
		}
		/* A 16:7 strip is a sliver on a phone. */
		.hero--wordmark :global(.mark-art) {
			aspect-ratio: 4 / 3 !important;
		}
	}
	.hero--poster .copy {
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: end;
		column-gap: 3rem;
	}
	.hero--poster .copy > :global(*) {
		grid-column: 1 / -1;
	}
	.hero--poster .copy > .sub {
		grid-column: 1;
	}
	.hero--poster .copy > .sub + :global(div) {
		grid-column: 2;
	}
	@media (max-width: 760px) {
		.hero--poster .copy > .sub,
		.hero--poster .copy > .sub + :global(div) {
			grid-column: 1 / -1;
		}
	}
</style>
