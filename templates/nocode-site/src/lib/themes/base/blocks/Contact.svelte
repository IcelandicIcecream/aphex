<script lang="ts">
	import type { ContactBlock } from '$lib/site/types';
	import { useSite } from '$lib/site/context';
	import { formFor } from '$lib/site/forms';
	import SectionHead from '../parts/SectionHead.svelte';
	import Hours from '../parts/Hours.svelte';
	import SiteForm from '../parts/SiteForm.svelte';

	/**
	 * Address, hours, phone and email from the site settings (one place, every page),
	 * beside the contact form when there is one. No map loads with the page:
	 * “Get directions” opens a map search for the address, so nothing third-party
	 * runs until a visitor asks for it.
	 */
	let { block, index }: { block: ContactBlock; index: number } = $props();
	const site = useSite();
	const settings = $derived(site.settings);
	const form = $derived(formFor(block));
	const address = $derived(settings.address?.trim() ?? '');
	const mapHref = $derived(
		`https://www.openstreetmap.org/search?query=${encodeURIComponent(address.replace(/\n+/g, ', '))}`
	);
	const phoneHref = $derived(
		settings.phone ? `tel:${settings.phone.replace(/[^\d+]/g, '')}` : null
	);
	const showHours = $derived(block.showHours !== false && (settings.openingHours?.length ?? 0) > 0);
</script>

<section id={block.anchor || undefined} class="s-section" data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		<div class="layout" class:with-form={Boolean(form)}>
			<div class="details">
				<dl>
					{#if address}
						<div>
							<dt>{site.t('address')}</dt>
							<dd>
								<address>{address}</address>
								{#if block.showMap !== false}
									<a class="s-textlink" href={mapHref} target="_blank" rel="noopener noreferrer"
										>{site.t('directions')} <span aria-hidden="true">→</span></a
									>
								{/if}
							</dd>
						</div>
					{/if}
					{#if settings.phone && phoneHref}
						<div>
							<dt>{site.t('phone')}</dt>
							<dd><a class="s-textlink" href={phoneHref}>{settings.phone}</a></dd>
						</div>
					{/if}
					{#if settings.email}
						<div>
							<dt>{site.t('email')}</dt>
							<dd><a class="s-textlink" href="mailto:{settings.email}">{settings.email}</a></dd>
						</div>
					{/if}
				</dl>
				{#if showHours}<Hours />{/if}
			</div>
			{#if form}
				<div class="s-card"><SiteForm {form} /></div>
			{/if}
		</div>
	</div>
</section>

<style>
	.layout {
		display: grid;
		gap: calc(3rem * var(--space));
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: start;
	}
	.layout:not(.with-form) .details {
		grid-column: 1 / -1;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	@media (max-width: 860px) {
		.layout,
		.layout:not(.with-form) .details {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.details {
		display: grid;
		gap: 2.5rem;
		align-content: start;
	}
	dl {
		display: grid;
		gap: 1.5rem;
		margin: 0;
	}
	dt {
		font-size: var(--step--1);
		font-weight: 500;
		color: var(--muted);
		margin-bottom: 0.3rem;
	}
	dd {
		margin: 0;
		font-size: var(--step-1);
		display: grid;
		gap: 0.5rem;
		justify-items: start;
	}
	address {
		font-style: normal;
		white-space: pre-line;
	}
</style>
