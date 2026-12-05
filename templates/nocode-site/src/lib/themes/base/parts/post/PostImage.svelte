<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import type { ImageValue } from '@aphexcms/cms-core/image';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { hasImage } from '$lib/site/images';
	import { RATIOS, type FramingValue } from '$lib/site/framing';
	import Art from '../Art.svelte';

	/** A photo between a post's paragraphs: as wide as the text, or wider. */
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{
			_type: 'postImage';
			image?: ImageValue;
			alt?: string;
			caption?: string;
			size?: string;
			framing?: FramingValue;
		}>;
	} = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const value = $derived(portableText.value);
	const wide = $derived(stegaClean(value.size) === 'wide');
	// The photo's own shape, unless the owner picked a frame for it.
	const ratio = $derived.by(() => {
		const picked = stegaClean(value.framing?.ratio ?? '');
		return (RATIOS as readonly string[]).includes(picked) ? picked : 'auto';
	});
</script>

{#if hasImage(value.image)}
	<figure class="post-figure" class:post-wide={wide} {...target}>
		<Art
			image={value.image}
			{ratio}
			shape="square"
			alt={stegaClean(value.alt ?? '')}
			sizes={wide ? '(max-width: 768px) 100vw, 64rem' : '(max-width: 768px) 100vw, 42rem'}
			framing={value.framing}
		/>
		{#if value.caption}<figcaption>{value.caption}</figcaption>{/if}
	</figure>
{/if}
