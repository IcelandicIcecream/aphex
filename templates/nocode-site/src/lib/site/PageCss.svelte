<script lang="ts">
	/** A page's or post's own CSS (schemaTypes/fields/page-css.ts), on that page only. */
	let { css }: { css?: unknown } = $props();
	// `<` is the only way out of a <style> element; validation refuses it, and this is the renderer's half.
	const text = $derived(typeof css === 'string' ? css.replace(/</g, '') : '');
	const tag = $derived(text ? `<style data-page-css>${text}</${'style'}>` : '');
</script>

<svelte:head>
	{#if tag}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- `<` removed above -->
		{@html tag}
	{/if}
</svelte:head>
