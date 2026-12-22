<script lang="ts">
	// The live site's owner bar, for whoever is signed in: the same strip as the draft
	// preview's, saying this is the live site, with "Edit this page →". × hides it
	// for this browser tab's visit.
	import { page } from '$app/state';
	import { editHref, editTarget } from './edit-link';

	let hidden = $state(false);
	const href = $derived(editHref(editTarget(page.data)));

	function hide() {
		hidden = true;
	}
</script>

{#if !hidden}
	<div class="owner-strip" role="region" aria-label="Your site">
		<p><strong>Your live site.</strong> This is what visitors see.</p>
		<a {href}>Edit this page <span aria-hidden="true">→</span></a>
		<button type="button" onclick={hide} title="Hide this bar" aria-label="Hide this bar">×</button>
	</div>
{/if}

<style>
	/* The draft strip's look (SiteRoot.svelte): ours, plain, in the page's flow. */
	.owner-strip {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 1rem;
		padding: 0.5rem 2.75rem;
		background: #16140f;
		color: #fbfaf7;
		font:
			400 0.8125rem/1.4 system-ui,
			sans-serif;
		text-align: center;
	}
	.owner-strip p {
		margin: 0;
	}
	.owner-strip strong {
		font-weight: 600;
	}
	.owner-strip a {
		color: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
	.owner-strip button {
		all: unset;
		position: absolute;
		right: 0.75rem;
		top: 50%;
		translate: 0 -50%;
		cursor: pointer;
		padding: 0.25rem 0.5rem;
		font-size: 1.1rem;
		line-height: 1;
		opacity: 0.6;
	}
	.owner-strip button:hover {
		opacity: 1;
	}
	.owner-strip a:focus-visible,
	.owner-strip button:focus-visible {
		outline: 2px solid #ff8a3d;
		outline-offset: 2px;
		border-radius: 4px;
	}
	@media print {
		.owner-strip {
			display: none;
		}
	}
</style>
