<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { PreviewPage } from './types';

	/**
	 * Which page the admin's preview shows while Site settings is open: a setting for
	 * every project's page changes nothing on Home. Navigating in the page rather than
	 * loading another keeps the editor's unsaved settings on screen; the address keeps
	 * its preview token.
	 */
	let { pages }: { pages: PreviewPage[] } = $props();

	const path = $derived(decodeURI(page.url.pathname));

	function show(event: Event & { currentTarget: HTMLSelectElement }) {
		void goto(event.currentTarget.value + page.url.search);
	}
</script>

<div class="preview-pages">
	<label>
		<span>Previewing</span>
		<select value={path} onchange={show}>
			{#each pages as option (option.path)}
				<option value={option.path}>{option.title}</option>
			{/each}
		</select>
	</label>
</div>

<style>
	/* The draft strip's look (SiteRoot.svelte): ours, plain, in the page's flow. */
	.preview-pages {
		display: flex;
		justify-content: center;
		padding: 0.5rem 1rem;
		background: #16140f;
		color: #fbfaf7;
		font:
			400 0.8125rem/1.4 system-ui,
			sans-serif;
	}
	label {
		display: flex;
		align-items: center;
		gap: 0.625rem;
		min-width: 0;
	}
	select {
		min-width: 0;
		padding: 0.25rem 0.5rem;
		border: 1px solid #57534a;
		border-radius: 6px;
		background: #2a2721;
		color: inherit;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
	select:focus-visible {
		outline: 2px solid #fbfaf7;
		outline-offset: 2px;
	}
</style>
