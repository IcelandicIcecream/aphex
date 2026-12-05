<script lang="ts">
	import type { Snippet } from 'svelte';
	import { useLive } from './live';
	import { setSettingsId } from './edit';
	import { mergeLive, resolveLinks, type PageIndex } from './resolve';
	import SiteShell from './SiteShell.svelte';
	import type { NavPost, PreviewPage, SiteFrame } from './types';
	import { resolveLook } from '$lib/themes/catalog';
	import type { Look } from '$lib/themes/look';
	import { page } from '$app/state';
	import PreviewPages from './PreviewPages.svelte';
	import EditThisPage from './EditThisPage.svelte';
	import Shot from './Shot.svelte';
	import { SHOT_PARAM } from './shot';
	import { editHref, editTarget } from './edit-link';

	/**
	 * A site's frame, drawn from the editor's unsaved settings while they're open
	 * in the admin's preview, otherwise from the last load. Inside the layout's
	 * `<AphexVisualOverlay>`, whose context it reads.
	 */
	let {
		data,
		children
	}: {
		data: {
			settings: unknown;
			settingsId: string;
			look: Look;
			pages: PageIndex;
			preview: boolean;
			origin: string;
			/** Someone is signed in: the owner bar shows on the live site. */
			signedIn: boolean;
			previewPages: PreviewPage[];
			latestPosts?: NavPost[];
		};
		children: Snippet;
	} = $props();

	const live = useLive();
	setSettingsId(() => data.settingsId);

	const settings = $derived<SiteFrame>(
		live.settings
			? resolveLinks(mergeLive(data.settings, live.settings) as SiteFrame, data.pages)
			: (data.settings as SiteFrame)
	);
	const look = $derived(live.settings ? resolveLook(settings) : data.look);

	// The draft strip only when the preview is a page of its own (View site). Inside
	// the editor or a card on Home, what's around it already says it's the draft.
	let ownPage = $state(false);
	$effect(() => {
		try {
			ownPage = window.self === window.top;
		} catch {
			ownPage = false;
		}
	});
	// Being photographed for the owner's AI: the page itself, and nothing of ours on it.
	const shot = $derived(data.preview && page.url.searchParams.has(SHOT_PARAM));
	// Straight to this page in the editor.
	const editThis = $derived(editHref(editTarget(page.data)));
</script>

{#if shot}
	<Shot />
{:else if data.preview && ownPage}
	<div class="draft-strip" role="status">
		<p><strong>Draft preview.</strong> Only you can see this. Visitors see your live site.</p>
		<a href={editThis}>Edit this page <span aria-hidden="true">→</span></a>
	</div>
{:else if !data.preview && ownPage && data.signedIn}
	<EditThisPage />
{/if}

{#if data.preview && live.settings && data.previewPages.length > 1}
	<PreviewPages pages={data.previewPages} />
{/if}

<SiteShell
	{settings}
	{look}
	pages={data.pages}
	preview={data.preview}
	origin={data.origin}
	latestPosts={data.latestPosts ?? []}
>
	{@render children()}
</SiteShell>

<style>
	/* Ours, not the theme's: plain and flat, in the page's flow so it covers
	   nothing, and never a floating pill that reads as a button. */
	.draft-strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 0.25rem 1rem;
		padding: 0.5rem 1rem;
		background: #16140f;
		color: #fbfaf7;
		font:
			400 0.8125rem/1.4 system-ui,
			sans-serif;
		text-align: center;
	}
	.draft-strip p {
		margin: 0;
	}
	.draft-strip strong {
		font-weight: 600;
	}
	.draft-strip a {
		color: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}
</style>
