<script lang="ts">
	import Icon from '../parts/Icon.svelte';
	import type { FormBlock } from '$lib/site/types';
	import { formFor } from '$lib/site/forms';
	import SiteForm from '../parts/SiteForm.svelte';
	import SectionHead from '../parts/SectionHead.svelte';
	import { ONE_COLUMN } from '$lib/site/head';

	let { block, index }: { block: FormBlock; index: number } = $props();
	const form = $derived(formFor(block));
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-narrow">
		<div class="s-card box">
			<div class="head">
				<Icon
					symbol={block.symbol}
					emoji={block.icon}
					image={block.iconImage}
					size="3.5rem"
					class="big"
				/>
				<SectionHead
					eyebrow={block.eyebrow}
					heading={block.heading}
					intro={block.intro}
					head={block.head}
					fallback="left"
					allow={ONE_COLUMN}
					inline
				/>
			</div>
			<SiteForm {form} />
		</div>
	</div>
</section>

<style>
	.box {
		display: grid;
		gap: 2rem;
		padding: calc(clamp(1.75rem, 5vw, 3rem) * var(--space));
		box-shadow: var(--shadow);
	}
	.head {
		display: grid;
		gap: 0.75rem;
	}
	.box :global(.big) {
		font-size: var(--step-3);
	}
</style>
