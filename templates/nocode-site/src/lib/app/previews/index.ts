/**
 * How a post's items look in the editor (core's `blockPreviews`, aphex.client.ts):
 * each drawn as it reads, not as a grey card with its type's name, so a post
 * being written looks like the post. A click opens its fields as before.
 * Embeds keep core's card: a player inside the editor would take the clicks.
 */
import type { Component } from 'svelte';
import type { BlockPreviewProps } from '@aphexcms/cms-core/client';
import BookmarkPreview from './BookmarkPreview.svelte';
import ButtonPreview from './ButtonPreview.svelte';
import CalloutPreview from './CalloutPreview.svelte';
import CodePreview from './CodePreview.svelte';
import DividerPreview from './DividerPreview.svelte';
import GalleryPreview from './GalleryPreview.svelte';
import ImagePreview from './ImagePreview.svelte';

export const blockPreviews: Record<string, Component<BlockPreviewProps>> = {
	postImage: ImagePreview,
	postGallery: GalleryPreview,
	postBookmark: BookmarkPreview,
	postButton: ButtonPreview,
	postCallout: CalloutPreview,
	postCode: CodePreview,
	postDivider: DividerPreview
};
