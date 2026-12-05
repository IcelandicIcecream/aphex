<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Image } from '@aphexcms/cms-core/image';

	/**
	 * Tabs: a list of items, the chosen one's panel beside it or under it. The
	 * chosen item can show its summary and a few links under its title (a feature
	 * picker: "Invoice faster" → Invoices ›, Estimates ›). Real tabs for assistive
	 * technology: a tablist, arrow keys, and each panel labelled by its tab.
	 */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type Item = Record<string, any>;

	let {
		items,
		placement,
		look,
		panel
	}: { items: Item[]; placement: 'top' | 'side'; look: string; panel: Snippet<[Item]> } = $props();

	let chosen = $state(0);
	const id = `t${Math.random().toString(36).slice(2, 8)}`;
	const active = $derived(items[Math.min(chosen, Math.max(0, items.length - 1))]);
	let buttons: HTMLButtonElement[] = $state([]);

	function keys(event: KeyboardEvent) {
		const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
		if (!step) return;
		event.preventDefault();
		chosen = (chosen + step + items.length) % items.length;
		buttons[chosen]?.focus();
	}
</script>

{#if items.length > 0}
	<div class="tabs tabs--{placement} look--{look}">
		<div
			class="list"
			role="tablist"
			aria-orientation={placement === 'side' ? 'vertical' : 'horizontal'}
			tabindex="-1"
			onkeydown={keys}
		>
			{#each items as item, i (item._key ?? i)}
				{@const on = i === chosen}
				<div class="item" class:on>
					<button
						bind:this={buttons[i]}
						type="button"
						role="tab"
						id="{id}-tab-{i}"
						aria-selected={on}
						aria-controls="{id}-panel"
						tabindex={on ? 0 : -1}
						onclick={() => (chosen = i)}
					>
						{#if item.icon?.asset?.url}<span class="icon"
								><Image value={item.icon} alt="" sizes="3rem" /></span
							>{/if}
						<span class="title">{item.title}</span>
					</button>
					{#if placement === 'side' && (item.summary || (on && item.links?.length))}
						<div class="more">
							{#if item.summary}<p class="s-muted">{item.summary}</p>{/if}
							{#if on && item.links?.length}
								<ul class="sub">
									{#each item.links as link, l (link._key ?? l)}
										{#if link._href}<li>
												<a href={link._href}>{link._label} <span aria-hidden="true">›</span></a>
											</li>{/if}
									{/each}
								</ul>
							{/if}
						</div>
					{/if}
				</div>
			{/each}
		</div>
		<div class="panel" role="tabpanel" id="{id}-panel" aria-labelledby="{id}-tab-{chosen}">
			{#key chosen}
				<div class="panel-inner">{@render panel(active)}</div>
			{/key}
		</div>
	</div>
{/if}

<style>
	.tabs {
		display: grid;
		gap: calc(2rem * var(--space));
	}
	.tabs--side {
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.25fr);
		align-items: start;
	}
	@media (max-width: 860px) {
		.tabs--side {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}
	.tabs--top .list {
		flex-direction: row;
		flex-wrap: wrap;
	}
	.item {
		border-radius: var(--radius);
		transition:
			background-color 150ms var(--ease),
			border-color 150ms var(--ease);
	}
	button {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		padding: 0.85rem 1rem;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		text-align: start;
		cursor: pointer;
	}
	.tabs--top button {
		width: auto;
	}
	.title {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		text-transform: var(--heading-transform);
		letter-spacing: max(-0.02em, var(--heading-tracking));
		font-size: var(--step-1);
		line-height: 1.2;
	}
	.item:not(.on) .title {
		opacity: 0.72;
	}
	.icon {
		flex: none;
		width: 2.6rem;
		height: 2.6rem;
		display: grid;
		place-items: center;
	}
	.icon :global(img) {
		max-width: 100%;
		max-height: 100%;
		object-fit: contain;
	}
	.more {
		display: grid;
		gap: 0.6rem;
		padding: 0 1rem 1rem;
	}
	.sub {
		display: grid;
		gap: 0.6rem;
		padding-inline-start: 3.35rem;
	}
	.tabs:not(:has(.icon)) .sub {
		padding-inline-start: 0;
	}
	.sub a {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		text-transform: var(--heading-transform);
		text-decoration: none;
		font-size: var(--step-0);
	}
	.sub a:hover {
		color: var(--accent-text);
	}

	/* The chosen item, as the brand chooses things. */
	.look--pill .item.on {
		background: var(--ink);
		color: var(--bg);
	}
	.look--outline .item {
		border: var(--border-width, 1px) var(--border-style, solid) transparent;
	}
	.look--outline .item.on {
		border-color: var(--accent);
	}
	.look--outline .item.on .title {
		color: var(--accent-text);
	}
	.look--underline .item {
		border-radius: 0;
		border-bottom: 2px solid transparent;
	}
	.look--underline .item.on {
		border-color: var(--accent);
	}
	.look--bar .item {
		border-radius: 0;
		border-inline-start: 3px solid var(--line);
	}
	.look--bar .item.on {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 6%, transparent);
	}
	.panel-inner {
		display: grid;
		gap: 1.1rem;
		justify-items: center;
		text-align: center;
	}
	.tabs--top .panel-inner {
		justify-items: stretch;
		text-align: start;
	}
	@media (prefers-reduced-motion: no-preference) {
		.panel-inner {
			animation: in 260ms var(--ease-enter) both;
		}
	}
	@keyframes in {
		from {
			opacity: 0;
			transform: translateY(6px);
		}
	}
</style>
