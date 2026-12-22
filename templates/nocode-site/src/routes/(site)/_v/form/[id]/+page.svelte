<script lang="ts">
	import { stegaClean, usePreview } from '@aphexcms/visual-editing';
	import { liveForm } from '$lib/site/forms';
	import SiteForm from '$lib/themes/base/parts/SiteForm.svelte';

	let { data } = $props();
	const ve = usePreview();
	// The heading follows the title as it's typed; the fields do the same inside SiteForm.
	const title = $derived(
		liveForm(
			data.form,
			ve.live<Record<string, unknown> | null>(null, { type: 'form', id: data.form.id })
		).title
	);
</script>

<svelte:head>
	<title>{stegaClean(title || 'Form')}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="s-section">
	<div class="s-narrow">
		<div class="s-card box">
			{#if title}<h1 class="s-h2" {...ve.edit({ id: data.form.id, type: 'form', field: 'title' })}>
					{title}
				</h1>{/if}
			<SiteForm form={data.form} />
		</div>
		<!-- What a visitor sees once it's sent, so the message can be read and edited beside the form. -->
		<p class="after s-muted s-small">After sending</p>
		<SiteForm form={data.form} sent />
	</div>
</section>

<style>
	.after {
		margin: calc(2.5rem * var(--space)) 0 0.75rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}
	.box {
		display: grid;
		gap: 2rem;
		padding: calc(clamp(1.75rem, 5vw, 3rem) * var(--space));
		box-shadow: var(--shadow);
	}
</style>
