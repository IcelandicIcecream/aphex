<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import type { ImageValue } from '@aphexcms/cms-core/image';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { hasImage } from '$lib/site/images';
	import type { FramingValue } from '$lib/site/framing';
	import PhotoSet, { PHOTO_SET_LAYOUTS, type PhotoSetLayout } from '../PhotoSet.svelte';

	type Photo = { _key?: string; image?: ImageValue; alt?: string; framing?: FramingValue | null };

	/**
	 * Photos together between a post's paragraphs, in the page Gallery's own
	 * layouts (PhotoSet): rows, a grid, masonry or a slideshow. A grid is two
	 * across for two or four photos, else three; rows are whole lines of up to three.
	 */
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{
			_type: 'postGallery';
			images?: Photo[];
			layout?: string;
			size?: string;
			caption?: string;
		}>;
	} = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const value = $derived(portableText.value);
	const photos = $derived((value.images ?? []).filter((photo) => hasImage(photo.image)));
	const wide = $derived(stegaClean(value.size) === 'wide');
	const layout = $derived.by((): PhotoSetLayout => {
		const picked = stegaClean(value.layout ?? '');
		return (PHOTO_SET_LAYOUTS as readonly string[]).includes(picked)
			? (picked as PhotoSetLayout)
			: 'rows';
	});
</script>

{#if photos.length > 0}
	<figure class="post-figure post-gallery" class:post-wide={wide} {...target}>
		<PhotoSet
			{layout}
			columns={photos.length === 2 || photos.length === 4 ? 2 : 3}
			perLine={3}
			label={value.caption || undefined}
			sizes={wide ? '(max-width: 768px) 50vw, 22rem' : '(max-width: 768px) 50vw, 15rem'}
			items={photos.map((photo, i) => ({
				key: photo._key ?? String(i),
				image: photo.image,
				alt: stegaClean(photo.alt ?? ''),
				framing: photo.framing
			}))}
		/>
		{#if value.caption}<figcaption>{value.caption}</figcaption>{/if}
	</figure>
{/if}
