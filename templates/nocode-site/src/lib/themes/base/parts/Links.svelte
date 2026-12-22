<script lang="ts">
	import type { EditAttrs } from '$lib/site/edit';
	import type { LinkExtras } from '$lib/site/types';

	/** A row of buttons and text links. Links with nowhere to go are left out. */
	type LinkLike = LinkExtras & {
		appearance?: string | null;
		newTab?: boolean | null;
		_key?: string;
	};

	let {
		links,
		small = false,
		center = false,
		class: className = '',
		edit
	}: {
		links: LinkLike[] | null | undefined;
		small?: boolean;
		center?: boolean;
		class?: string;
		/** Click-to-edit target of the link at this index of `links` (site/edit.ts). */
		edit?: (index: number) => EditAttrs;
	} = $props();

	// Each with its index in `links`, which is where it's stored.
	const shown = $derived(
		(links ?? []).map((link, at) => ({ link, at })).filter(({ link }) => link._href && link._label)
	);
</script>

{#if shown.length > 0}
	<div class="s-links {className}" style:justify-content={center ? 'center' : undefined}>
		{#each shown as { link, at }, index (link._key ?? index)}
			<a
				{...edit?.(at)}
				href={link._href}
				class={link.appearance === 'link'
					? 's-textlink'
					: `s-btn ${link.appearance === 'secondary' ? 's-secondary' : 's-primary'} ${small ? 's-small-btn' : ''}`}
				target={link.newTab ? '_blank' : undefined}
				rel={link.newTab ? 'noopener noreferrer' : undefined}
			>
				{link._label}
				{#if link.appearance === 'link'}<span aria-hidden="true">→</span>{/if}
			</a>
		{/each}
	</div>
{/if}
