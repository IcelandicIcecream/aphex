<script lang="ts">
	import { page } from '$app/state';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
	// A site sets its own icon (src/routes/(site)/+layout.svelte).
	const isSite = $derived(page.route.id?.startsWith('/(site)') ?? false);
</script>

<svelte:head>
	{#if !isSite}<link rel="icon" href={favicon} />{/if}
</svelte:head>

{@render children()}
