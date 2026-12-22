<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { embedSrc } from '$lib/schemaTypes/fields/embed';

	/** A video, a playlist or a map between a post's paragraphs. Only allowed hosts become an iframe. */
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{ _type: 'postEmbed'; url?: string; caption?: string }>;
	} = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const value = $derived(portableText.value);
	const src = $derived(embedSrc(stegaClean(value.url ?? '')));
	const audio = $derived(/spotify|soundcloud/.test(src ?? ''));
</script>

{#if src}
	<figure class="post-figure" {...target}>
		<div class="post-frame" class:post-frame--audio={audio}>
			<iframe
				{src}
				title={stegaClean(value.caption || 'Embedded video')}
				loading="lazy"
				allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
				referrerpolicy="strict-origin-when-cross-origin"
				sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-presentation"
			></iframe>
		</div>
		{#if value.caption}<figcaption>{value.caption}</figcaption>{/if}
	</figure>
{/if}
