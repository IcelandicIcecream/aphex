<script lang="ts">
	import { useEdit } from '$lib/site/edit';
	import type { Link } from '$lib/site/types';

	/**
	 * The phone action bar: one to three buttons (Call, Order online, Book a table)
	 * kept at the bottom of the screen on phones, from site settings' `actionBar`.
	 * Research for local businesses (docs/CONCEPTS.md): most visits are on phones,
	 * and the action has to be reachable from every scroll position. Hidden on
	 * wider screens, where the header's buttons do the job; a spacer under the
	 * footer keeps the last lines of the page clear of it.
	 */
	let { links }: { links: Link[] | null | undefined } = $props();
	const edit = useEdit();
	const shown = $derived(
		(links ?? [])
			.map((link, at) => ({ link, at }))
			.filter(({ link }) => link._href && link._label)
			.slice(0, 3)
	);
</script>

{#if shown.length}
	<div class="spacer" aria-hidden="true"></div>
	<nav class="bar" aria-label="Quick actions" style:--n={shown.length}>
		{#each shown as { link, at }, i (link._key ?? at)}
			<a
				class="s-btn {i === 0 ? 's-primary' : 's-secondary'}"
				href={link._href}
				target={link.newTab ? '_blank' : undefined}
				rel={link.newTab ? 'noopener noreferrer' : undefined}
				{...edit.settings('actionBar', `[${at}]`)}>{link._label}</a
			>
		{/each}
	</nav>
{/if}

<style>
	.bar,
	.spacer {
		display: none;
	}
	@media (max-width: 720px) {
		.spacer {
			display: block;
			height: calc(4.75rem + env(safe-area-inset-bottom));
		}
		.bar {
			position: fixed;
			inset-inline: 0;
			bottom: 0;
			z-index: 90;
			display: grid;
			grid-template-columns: repeat(var(--n), minmax(0, 1fr));
			gap: 0.5rem;
			padding: 0.65rem var(--gutter, 1rem) calc(0.65rem + env(safe-area-inset-bottom));
			background: var(--brand-bg, var(--bg));
			border-top: 1px solid var(--line);
			box-shadow: 0 -6px 20px rgb(0 0 0 / 0.08);
		}
		.bar .s-btn {
			justify-content: center;
			min-height: 3rem;
			padding-inline: 0.5rem;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}
	}
	@media print {
		.bar,
		.spacer {
			display: none;
		}
	}
</style>
