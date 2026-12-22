<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import { useSite } from '$lib/site/context';
	import type { LocationsBlock } from '$lib/site/types';
	import { hasImage } from '$lib/site/images';
	import SectionHead from '../parts/SectionHead.svelte';
	import Links from '../parts/Links.svelte';
	import Art from '../parts/Art.svelte';

	/**
	 * Each shop or branch with its own address, hours and links. No map loads with
	 * the page: “Get directions” opens a map search for the address, as the Contact
	 * block's does. A place still to open shows “Opening soon” instead of hours and
	 * no directions.
	 */
	let { block, index }: { block: LocationsBlock; index: number } = $props();
	const edit = useEdit();
	const site = useSite();
	const items = $derived(block.items ?? []);
	const rows = $derived(block.variant === 'rows');
	const withPhotos = $derived(items.some((item) => hasImage(item.image)));
	const mapHref = (address: string) =>
		`https://www.openstreetmap.org/search?query=${encodeURIComponent(address.replace(/\n+/g, ', '))}`;
</script>

<section id={block.anchor || undefined} class="s-section locations" class:rows data-block={index}>
	<div class="s-container">
		<SectionHead
			eyebrow={block.eyebrow}
			heading={block.heading}
			intro={block.intro}
			head={block.head}
		/>
		<ul
			class="list"
			class:list--cards={!rows}
			style:--cols={Math.min(3, Math.max(1, items.length))}
		>
			{#each items as item, i (item._key ?? i)}
				{@const soon = item.status === 'soon'}
				<li class="place" class:s-card={!rows} class:soon {...edit.block(`[${index}].items[${i}]`)}>
					{#if withPhotos && !rows}
						<Art
							image={item.image}
							ratio="4 / 3"
							sizes="(max-width: 768px) 100vw, 33vw"
							class="photo"
							edit={edit.block(`[${index}].items[${i}].image`)}
							framing={item.framing}
						/>
					{/if}
					<div class="body">
						<header class="top">
							<h3 class="name">{item.name}</h3>
							{#if soon}<span class="s-tag badge">{site.t('comingSoon')}</span>{/if}
						</header>
						{#if item.address}<p class="address">{item.address}</p>{/if}
						{#if item.note}<p class="s-muted s-small">{item.note}</p>{/if}
						{#if !soon && item.hours?.length}
							<ul class="hours s-small">
								{#each item.hours as line, h (h)}<li>{line}</li>{/each}
							</ul>
						{/if}
						<div class="actions">
							{#if !soon && item.address && block.showDirections !== false}
								<a
									class="s-textlink"
									href={mapHref(item.address)}
									target="_blank"
									rel="noopener noreferrer"
									>{site.t('directions')} <span aria-hidden="true">→</span></a
								>
							{/if}
							<Links
								links={item.links}
								small
								edit={(l) => edit.block(`[${index}].items[${i}].links[${l}]`)}
							/>
						</div>
					</div>
				</li>
			{/each}
		</ul>
	</div>
</section>

<style>
	.list {
		display: grid;
		gap: calc(1.5rem * var(--space));
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.list--cards {
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
	}
	@media (max-width: 860px) {
		.list--cards {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	.place {
		display: grid;
		align-content: start;
		gap: 1.1rem;
	}
	.list--cards .place {
		padding: 0;
		overflow: hidden;
	}
	.list--cards .body {
		padding: calc(1.5rem * var(--space));
		padding-top: 0;
	}
	.list--cards .place:not(:has(:global(.photo))) .body {
		padding-top: calc(1.5rem * var(--space));
	}
	.place :global(.photo) {
		border-radius: 0;
	}
	.body {
		display: grid;
		gap: 0.6rem;
		align-content: start;
	}
	.top {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}
	.name {
		font-size: var(--step-2);
	}
	.badge {
		background: var(--accent);
		color: var(--on-accent);
		border-color: transparent;
	}
	.address {
		white-space: pre-line;
		font-weight: 550;
	}
	.hours {
		display: grid;
		gap: 0.2rem;
		list-style: none;
		margin: 0;
		padding: 0;
		font-variant-numeric: tabular-nums;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem 1.25rem;
		margin-top: 0.4rem;
	}
	.soon .name {
		opacity: 0.75;
	}

	/* Rows: one line per place, ruled, name left and the rest beside it. */
	.rows .place {
		grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
		padding-block: 1.5rem;
		border-top: 1px solid var(--line);
	}
	.rows .place:last-child {
		border-bottom: 1px solid var(--line);
	}
	.rows .body {
		display: contents;
	}
	.rows .top {
		grid-column: 1;
		grid-row: 1 / span 5;
		align-self: start;
		flex-direction: column;
		align-items: start;
	}
	.rows .body > :not(.top) {
		grid-column: 2;
	}
	@media (max-width: 760px) {
		.rows .place {
			grid-template-columns: minmax(0, 1fr);
		}
		.rows .top,
		.rows .body > :not(.top) {
			grid-column: 1;
			grid-row: auto;
		}
	}
</style>
