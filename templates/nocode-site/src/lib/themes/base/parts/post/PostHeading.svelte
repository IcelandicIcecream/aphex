<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { BlockComponentProps } from '@portabletext/svelte';

	/** A post's h2 or h3 with the id its contents list links to (posts.ts, postHeadings). */
	let { portableText, children }: { portableText: BlockComponentProps; children?: Snippet } =
		$props();
	const ids = $derived(
		(portableText.global.context as { headingIds?: Map<string, string> }).headingIds
	);
	const id = $derived(ids?.get(portableText.value._key ?? ''));
	const tag = $derived(portableText.value.style === 'h3' ? 'h3' : 'h2');
</script>

<svelte:element this={tag} {id}>{@render children?.()}</svelte:element>
