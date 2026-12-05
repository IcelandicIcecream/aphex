<script lang="ts">
	import { PortableText, type InputValue } from '@portabletext/svelte';
	import RichImage from './RichImage.svelte';
	import RichLink from './RichLink.svelte';

	/** Portable Text, in the theme's prose styles. Images inline; links made safe. */
	let { value, class: className = '' }: { value: unknown; class?: string } = $props();
	const blocks = $derived(Array.isArray(value) ? (value as InputValue) : []);
</script>

{#if Array.isArray(value) && value.length > 0}
	<div class="s-prose {className}">
		<PortableText
			value={blocks}
			components={{ types: { image: RichImage }, marks: { link: RichLink } }}
			onMissingComponent={false}
		/>
	</div>
{/if}
