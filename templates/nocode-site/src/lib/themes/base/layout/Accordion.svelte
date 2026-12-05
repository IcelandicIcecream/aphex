<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Image } from '@aphexcms/cms-core/image';

	/**
	 * Items that open one at a time: native <details> sharing a `name`, so the
	 * browser keeps only one open, keyboard and screen readers included, with no
	 * script. The open item draws its border as the brand draws lines.
	 */
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	type Item = Record<string, any>;

	let {
		items,
		firstOpen,
		name,
		panel
	}: { items: Item[]; firstOpen: boolean; name: string; panel: Snippet<[Item]> } = $props();
</script>

<div class="accordion">
	{#each items as item, i (item._key ?? i)}
		<details {name} open={firstOpen && i === 0}>
			<summary>
				{#if item.icon?.asset?.url}<span class="icon"
						><Image value={item.icon} alt="" sizes="3rem" /></span
					>{/if}
				<span class="title">{item.title}</span>
				<span class="mark" aria-hidden="true"></span>
			</summary>
			<div class="body">
				{#if item.summary}<p class="s-muted">{item.summary}</p>{/if}
				{#if item.links?.length}
					<ul class="sub">
						{#each item.links as link, l (link._key ?? l)}
							{#if link._href}<li>
									<a href={link._href}>{link._label} <span aria-hidden="true">›</span></a>
								</li>{/if}
						{/each}
					</ul>
				{/if}
				{@render panel(item)}
			</div>
		</details>
	{/each}
</div>

<style>
	.accordion {
		display: grid;
		gap: 0.5rem;
	}
	details {
		border: var(--border-width, 1px) var(--border-style, solid) transparent;
		border-bottom-color: var(--line);
		border-radius: var(--radius);
		transition: border-color 150ms var(--ease);
	}
	details[open] {
		border-color: var(--accent);
	}
	summary {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 1rem 1.1rem;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.title {
		flex: 1;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		text-transform: var(--heading-transform);
		letter-spacing: max(-0.02em, var(--heading-tracking));
		font-size: var(--step-1);
		line-height: 1.25;
	}
	details[open] .title {
		color: var(--accent-text);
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
	.mark {
		position: relative;
		flex: none;
		width: 0.85rem;
		height: 0.85rem;
	}
	.mark::before,
	.mark::after {
		content: '';
		position: absolute;
		inset: 50% 0 auto;
		height: 2px;
		background: currentColor;
		translate: 0 -50%;
		transition: rotate 200ms var(--ease);
	}
	.mark::after {
		rotate: 90deg;
	}
	details[open] .mark::after {
		rotate: 0deg;
	}
	.body {
		display: grid;
		gap: 0.9rem;
		padding: 0 1.1rem 1.25rem;
	}
	.sub {
		display: grid;
		gap: 0.6rem;
	}
	.sub a {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		text-transform: var(--heading-transform);
		text-decoration: none;
	}
	.sub a:hover {
		color: var(--accent-text);
	}
</style>
