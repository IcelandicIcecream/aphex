<script lang="ts">
	import PhosphorIcon from '@aphexcms/plugin-phosphor-icons/icon';
	import { isDrawableIcon } from '@aphexcms/plugin-phosphor-icons/value';
	import { useEdit } from '$lib/site/edit';
	import type { StepsBlock } from '$lib/site/types';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import { hasImage } from '$lib/site/images';
	import { Image } from '@aphexcms/cms-core/image';

	let { block, index }: { block: StepsBlock; index: number } = $props();
	const edit = useEdit();
	const items = $derived(block.items ?? []);
	const timeline = $derived(block.variant === 'timeline');
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		<ol
			class={timeline ? 'timeline' : 's-grid'}
			style:--cols={Math.min(4, Math.max(2, items.length))}
		>
			{#each items as item, i (item._key ?? i)}
				<li class="step" {...edit.block(`[${index}].items[${i}]`)}>
					{#if hasImage(item.iconImage)}
						<span class="num own" aria-hidden="true"
							><Image value={item.iconImage} alt="" sizes="6rem" /></span
						>
					{:else if isDrawableIcon(item.symbol)}
						<span class="num symbol" aria-hidden="true"><PhosphorIcon value={item.symbol} /></span>
					{:else}
						<span class="num" aria-hidden="true">{item.icon || i + 1}</span>
					{/if}
					<div>
						<h3 class="s-h3">{item.title}</h3>
						{#if item.body}<p class="s-muted">{item.body}</p>{/if}
					</div>
				</li>
			{/each}
		</ol>
		{#if block.links?.length}<Links
				links={block.links}
				class="s-after"
				edit={(l) => edit.block(`[${index}].links[${l}]`)}
			/>{/if}
	</div>
</section>

<style>
	.step {
		display: grid;
		gap: 1rem;
		align-content: start;
	}
	.step h3 {
		margin-bottom: 0.35rem;
	}
	.num {
		display: grid;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-family: var(--font-heading);
		font-weight: 800;
		font-size: var(--step-1);
	}
	/* The owner's own icon, drawn as it is in the number's place. */
	.num.symbol {
		font-size: var(--step-1);
	}
	.num.own {
		background: none;
		border-radius: 0;
	}
	.num.own :global(img) {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.timeline .num.own {
		background: var(--bg);
	}
	.timeline {
		display: grid;
		gap: 2rem;
		max-width: 42rem;
		margin-inline: auto;
		position: relative;
	}
	.timeline::before {
		content: '';
		position: absolute;
		inset-block: 1.5rem;
		inset-inline-start: 1.5rem;
		width: 2px;
		background: var(--line);
	}
	.timeline .step {
		grid-template-columns: auto minmax(0, 1fr);
		gap: 1.25rem;
		position: relative;
	}
</style>
