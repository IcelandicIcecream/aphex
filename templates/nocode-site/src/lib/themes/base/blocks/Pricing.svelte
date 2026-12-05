<script lang="ts">
	import { ONE_COLUMN } from '$lib/site/head';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { useEdit } from '$lib/site/edit';
	import type { PricingBlock } from '$lib/site/types';
	import { useSite } from '$lib/site/context';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import Drift from '../parts/Drift.svelte';
	import { Image } from '@aphexcms/cms-core/image';
	import { hasImage } from '$lib/site/images';

	let { block, index }: { block: PricingBlock; index: number } = $props();
	const edit = useEdit();
	const site = useSite();
	const plans = $derived(block.plans ?? []);
	const hasYearly = $derived(
		block.billingToggle === true && plans.some((plan) => plan.yearlyPrice)
	);
	let yearly = $state(false);
	const rows = $derived(block.comparison ?? []);
	/**
	 * One plan, with a pitch: two cards side by side. The pitch (the section's
	 * heading and intro, the price, and its tags drifting in up to three rows)
	 * and the plan (its name, what's included ruled with ticks, its button), on
	 * the accent. The plan is the highlighted one, or the first.
	 */
	const single = $derived(stegaClean(block.variant) === 'single' && plans.length > 0);
	const one = $derived(plans.find((plan) => plan.highlighted) ?? plans[0]);
	const tags = $derived((block.tags ?? []).map((tag, i) => ({ tag, i })));
	const tagRows = $derived.by(() => {
		const count = tags.length >= 9 ? 3 : tags.length >= 5 ? 2 : 1;
		return Array.from({ length: count }, (_, r) => tags.filter(({ i }) => i % count === r));
	});

	/**
	 * On a tablet or phone, plans side by side don't fit (three made two columns and
	 * an orphan), so they become cards to swipe: the highlighted one first in the
	 * middle, the others peeking at the edges, with the plans' names above as tabs
	 * and dots below. Plain CSS scroll snapping; this only keeps the tabs in step.
	 */
	let track = $state<HTMLElement>();
	let shown = $state(0);
	const swipes = $derived(plans.length > 1);
	const start = $derived(
		Math.max(
			0,
			plans.findIndex((plan) => plan.highlighted)
		)
	);

	function cardsOf(el: HTMLElement) {
		return [...el.children] as HTMLElement[];
	}
	function show(i: number, behavior: ScrollBehavior = 'smooth') {
		const card = track && cardsOf(track)[i];
		if (!track || !card) return;
		track.scrollTo({
			left: card.offsetLeft - (track.clientWidth - card.offsetWidth) / 2,
			behavior
		});
		shown = i;
	}
	function follow() {
		if (!track) return;
		const middle = track.scrollLeft + track.clientWidth / 2;
		let nearest = 0;
		let best = Infinity;
		cardsOf(track).forEach((card, i) => {
			const off = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
			if (off < best) [best, nearest] = [off, i];
		});
		shown = nearest;
	}
	$effect(() => {
		if (!track || !swipes) return;
		// Only when it's a carousel: side by side, there's nothing to scroll.
		if (track.scrollWidth > track.clientWidth + 1) show(start, 'instant');
		else shown = start;
	});
</script>

{#if single && one}
	{@const p = plans.indexOf(one)}
	<section id={block.anchor || undefined} class="s-section" data-block={index}>
		<div class="s-container single">
			<div class="pitch s-tone" data-tone="surface">
				<SectionHead
					eyebrow={block.eyebrow}
					heading={block.heading}
					intro={block.intro}
					head={block.head}
					fallback="left"
					allow={ONE_COLUMN}
					inline
				/>
				{#if one.price}
					<p class="price pitch-price">
						{#if one.originalPrice}<s class="was" title={site.t('was')}>{one.originalPrice}</s>{/if}
						<strong>{one.price}</strong>
						{#if one.period && /\d/.test(one.price)}<span class="s-muted per">{one.period}</span
							>{/if}
					</p>
				{/if}
				{#if tags.length}
					{#snippet chip({ tag, i }: { tag: (typeof block.tags & {})[number]; i: number })}
						<span class="chip" data-n={i % 4} {...edit.block(`[${index}].tags[${i}]`)}>
							{#if hasImage(tag.image)}<span class="chip-pic"
									><Image value={tag.image} alt="" sizes="4rem" /></span
								>{/if}
							{tag.label}
						</span>
					{/snippet}
					<div class="chips">
						{#each tagRows as row, r (r)}
							<Drift items={row} item={chip} seconds={5} gap="0.5rem" reverse={r % 2 === 1} />
						{/each}
					</div>
				{/if}
			</div>
			<article
				class="plan-card s-tone"
				data-tone="accent"
				{...edit.block(`[${index}].plans[${p}]`)}
			>
				<h3 class="plan-card-name">{one.name}</h3>
				{#if one.description}<p class="plan-card-about">{one.description}</p>{/if}
				{#if one.features?.length}
					<ul class="checks">
						{#each one.features as feature, f (f)}<li>{feature}</li>{/each}
					</ul>
				{/if}
				{#if one.link?._href}
					<Links
						links={[{ ...one.link, appearance: 'primary' }]}
						class="full"
						edit={() => edit.block(`[${index}].plans[${p}].link`)}
					/>
				{/if}
			</article>
		</div>
		{#if block.footnote}<div class="s-container">
				<p class="s-muted s-small foot">{block.footnote}</p>
			</div>{/if}
	</section>
{:else}
	<section id={block.anchor || undefined} class="s-section" data-block={index}>
		<div class="s-container">
			<SectionHead
				eyebrow={block.eyebrow}
				heading={block.heading}
				intro={block.intro}
				head={block.head}
			/>

			{#if hasYearly}
				<div class="toggle" role="radiogroup">
					<button
						type="button"
						role="radio"
						aria-checked={!yearly}
						class:on={!yearly}
						onclick={() => (yearly = false)}>{site.t('monthly')}</button
					>
					<button
						type="button"
						role="radio"
						aria-checked={yearly}
						class:on={yearly}
						onclick={() => (yearly = true)}
					>
						{site.t('yearly')}
						{#if block.yearlyNote}<span class="s-tag">{block.yearlyNote}</span>{/if}
					</button>
				</div>
			{/if}

			{#if swipes}
				<div class="tabs" role="tablist" aria-label={site.t('plans')}>
					{#each plans as plan, i (plan._key ?? i)}
						<button
							type="button"
							role="tab"
							aria-selected={shown === i}
							class:on={shown === i}
							onclick={() => show(i)}>{plan.name}</button
						>
					{/each}
				</div>
			{/if}

			<div
				class="s-grid plans"
				class:swipes
				bind:this={track}
				onscroll={follow}
				style:--cols={Math.min(4, Math.max(1, plans.length))}
			>
				{#each plans as plan, i (plan._key ?? i)}
					{@const price = yearly && plan.yearlyPrice ? plan.yearlyPrice : plan.price}
					<article
						class="s-card plan"
						class:hot={plan.highlighted}
						{...edit.block(`[${index}].plans[${i}]`)}
					>
						<header>
							<div class="name-row">
								<h3 class="s-h3">{plan.name}</h3>
								{#if plan.badge}<span class="badge">{plan.badge}</span>{/if}
							</div>
							{#if plan.description}<p class="s-muted s-small">{plan.description}</p>{/if}
						</header>
						<p class="price">
							{#if plan.originalPrice}<s class="was" title={site.t('was')}>{plan.originalPrice}</s
								>{/if}
							<strong>{price}</strong>
							{#if plan.period && price && /\d/.test(price)}<span class="s-muted per"
									>{plan.period}</span
								>{/if}
						</p>
						{#if plan.link?._href}
							<Links
								links={[
									{
										...plan.link,
										appearance: plan.highlighted
											? 'primary'
											: plan.link.appearance === 'link'
												? 'link'
												: 'secondary'
									}
								]}
								class="full"
								edit={() => edit.block(`[${index}].plans[${i}].link`)}
							/>
						{/if}
						{#if plan.featuresIntro}<p class="included-intro">{plan.featuresIntro}</p>{/if}
						{#if plan.features?.length}
							<ul class="included">
								{#each plan.features as feature, f (f)}<li>{feature}</li>{/each}
							</ul>
						{/if}
					</article>
				{/each}
			</div>

			{#if swipes}
				<div class="dots">
					{#each plans as plan, i (plan._key ?? i)}
						<button
							type="button"
							class:on={shown === i}
							aria-label={plan.name}
							onclick={() => show(i)}
						></button>
					{/each}
				</div>
			{/if}

			{#if rows.length > 0 && plans.length > 0}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th scope="col"><span class="sr">{site.t('feature')}</span></th>
								{#each plans as plan, i (plan._key ?? i)}<th scope="col">{plan.name}</th>{/each}
							</tr>
						</thead>
						<tbody>
							{#each rows as row, r (row._key ?? r)}
								<tr>
									<th scope="row">{row.label}</th>
									{#each plans as plan, p (plan._key ?? p)}
										{@const value = row.values?.[p] ?? ''}
										{@const mark = stegaClean(value)}
										<td class:yes={mark === '✓'} class:no={mark === '—' || mark === '-'}>{value}</td
										>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}

			{#if block.footnote}<p class="s-muted s-small foot">{block.footnote}</p>{/if}
		</div>
	</section>
{/if}

<style>
	/* One plan, with a pitch */
	.single {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 1rem;
		align-items: stretch;
	}
	.pitch,
	.plan-card {
		display: grid;
		align-content: start;
		gap: 1.25rem;
		padding: clamp(1.75rem, 3.5vw, 2.75rem);
		border-radius: var(--radius);
		background: var(--bg);
		color: var(--ink);
		overflow: hidden;
	}
	.pitch {
		grid-template-rows: auto auto 1fr;
	}
	.pitch :global(.s-head) {
		margin-bottom: 0;
	}
	.pitch-price {
		margin: 0;
	}
	.chips {
		align-self: end;
		display: grid;
		gap: 0.5rem;
		margin-inline: calc(clamp(1.75rem, 3.5vw, 2.75rem) * -1);
		padding-top: 1rem;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 0.6rem;
		height: 2.75rem;
		padding: 0 1rem 0 0.9rem;
		border-radius: 0.6rem;
		font-weight: 500;
		white-space: nowrap;
		background: color-mix(in srgb, var(--accent) 30%, var(--bg));
	}
	.chip:has(.chip-pic) {
		padding-left: 0.25rem;
	}
	.chip[data-n='1'] {
		background: color-mix(in srgb, var(--accent2, var(--accent)) 22%, var(--bg));
	}
	.chip[data-n='2'] {
		background: var(--ink);
		color: var(--bg);
	}
	.chip[data-n='3'] {
		background: color-mix(in srgb, var(--ink) 8%, var(--bg));
	}
	.chip-pic {
		display: block;
		width: 3.2rem;
		height: 2.25rem;
		border-radius: 0.4rem;
		overflow: hidden;
	}
	.chip-pic :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.plan-card-name {
		margin: 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-3);
		line-height: 1.1;
	}
	.plan-card-about {
		margin: 0;
		opacity: 0.85;
	}
	.checks {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.checks li {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.7rem 0;
		border-bottom: 1px solid color-mix(in srgb, currentColor 22%, transparent);
		font-size: var(--step--1);
	}
	.checks li::after {
		content: '✓';
		flex: none;
	}
	@media (max-width: 860px) {
		.single {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.toggle {
		display: flex;
		width: fit-content;
		margin: -1rem auto 2.5rem;
		padding: 0.3rem;
		gap: 0.25rem;
		border-radius: var(--radius-button);
		background: var(--surface);
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.toggle button {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		padding: 0.55rem 1.1rem;
		border: 0;
		border-radius: var(--radius-button);
		background: transparent;
		font-weight: 650;
		cursor: var(--cursor, pointer);
	}
	.toggle .on {
		background: var(--raised);
		box-shadow: var(--shadow);
	}
	.plans {
		align-items: stretch;
	}
	.plan {
		display: flex;
		flex-direction: column;
		gap: 1.4rem;
	}
	.plan.hot {
		border: 2px solid var(--accent);
		box-shadow: var(--shadow);
		position: relative;
	}
	.name-row {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
		align-items: center;
		margin-bottom: 0.3rem;
	}
	.badge {
		padding: 0.2rem 0.65rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-size: var(--step--2);
		font-weight: 750;
		white-space: nowrap;
	}
	.price {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.4rem;
	}
	.price strong {
		font-family: var(--font-heading);
		font-size: var(--step-4);
		line-height: 1;
		letter-spacing: var(--heading-tracking);
	}
	.was {
		color: var(--faint);
	}
	.per {
		font-size: var(--step--1);
	}
	.plan :global(.full .s-btn) {
		width: 100%;
	}
	.included {
		display: grid;
		gap: 0.6rem;
		font-size: var(--step--1);
	}
	.included-intro {
		margin-bottom: -0.6rem;
		font-size: var(--step--1);
		font-weight: 650;
	}
	.included li {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.6rem;
	}
	.included li::before {
		content: '✓';
		color: var(--accent);
		font-weight: 800;
	}
	.table-wrap {
		overflow-x: auto;
		margin-top: 3.5rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: var(--step--1);
	}
	th,
	td {
		padding: 0.85rem 1rem;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
		text-align: center;
	}
	th[scope='row'] {
		text-align: start;
		font-weight: 550;
	}
	thead th {
		font-family: var(--font-heading);
		font-size: var(--step-0);
	}
	.yes {
		color: var(--accent);
		font-weight: 800;
	}
	.no {
		color: var(--faint);
	}
	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
	.foot {
		text-align: center;
		margin-top: 2rem;
	}

	/* Tablets and phones: swipe through the plans (see `show`). */
	.tabs,
	.dots {
		display: none;
	}
	@media (max-width: 960px) {
		.plans.swipes {
			--card: min(80vw, 24rem);
			display: flex;
			gap: 1rem;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			overscroll-behavior-x: contain;
			scrollbar-width: none;
			/* Out to the screen's edges, so the next card peeks in from there. */
			margin-inline: calc(50% - 50vw);
			padding: 0.75rem calc((100vw - var(--card)) / 2) 1rem;
		}
		.plans.swipes::-webkit-scrollbar {
			display: none;
		}
		.plans.swipes > .plan {
			flex: 0 0 var(--card);
			scroll-snap-align: center;
		}
		/* Lighter than the monthly / yearly switch above, so the two don't read as one. */
		.tabs {
			display: flex;
			justify-content: center;
			max-width: 100%;
			margin: 0 auto 0.75rem;
			gap: 1.5rem;
			overflow-x: auto;
			scrollbar-width: none;
		}
		.tabs button {
			flex: none;
			padding: 0.4rem 0.1rem;
			border: 0;
			border-bottom: 2px solid transparent;
			background: transparent;
			color: var(--muted, inherit);
			font-weight: 600;
			white-space: nowrap;
			cursor: var(--cursor, pointer);
		}
		.tabs .on {
			color: var(--ink);
			border-bottom-color: var(--accent);
		}
		.dots {
			display: flex;
			justify-content: center;
			gap: 0.5rem;
		}
		.dots button {
			width: 0.5rem;
			height: 0.5rem;
			padding: 0;
			border: 0;
			border-radius: 999px;
			background: color-mix(in srgb, var(--ink) 25%, transparent);
			cursor: var(--cursor, pointer);
			transition: width 0.2s;
		}
		.dots .on {
			width: 1.25rem;
			background: var(--accent);
		}
		/* With tabs above, the toggle sits closer to the head. */
		.toggle {
			margin-bottom: 1rem;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.dots button {
			transition: none;
		}
	}
</style>
