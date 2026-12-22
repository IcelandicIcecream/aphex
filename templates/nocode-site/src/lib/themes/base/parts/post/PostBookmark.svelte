<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { stegaClean } from '@aphexcms/visual-editing';

	/**
	 * A link as a card between a post's paragraphs: the page's title, summary, site
	 * and picture, as read when it was added. A card without them still shows its
	 * site's name. Nothing when the link isn't a web address.
	 */
	type Card = {
		url?: string;
		title?: string;
		description?: string;
		publisher?: string;
		thumbnail?: string;
		icon?: string;
	};
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{ _type: 'postBookmark'; _key?: string; link?: Card }>;
	} = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.(portableText.value._key) ?? {}
	);
	const card = $derived(portableText.value.link ?? {});
	const web = (value: string | undefined) => {
		const text = stegaClean(value ?? '').trim();
		return /^https?:\/\//i.test(text) ? text : undefined;
	};
	const href = $derived(web(card.url));
	const host = $derived(href ? new URL(href).hostname.replace(/^www\./, '') : '');
	const thumbnail = $derived(web(card.thumbnail));
	const icon = $derived(web(card.icon));
	let thumbnailFailed = $state(false);
	let iconFailed = $state(false);
</script>

{#if href}
	<a class="post-bookmark" {href} target="_blank" rel="noopener" {...target}>
		<span class="post-bookmark-text">
			<span class="post-bookmark-title">{card.title || host}</span>
			{#if card.description}<span class="post-bookmark-summary">{card.description}</span>{/if}
			<span class="post-bookmark-site">
				{#if icon && !iconFailed}<img
						src={icon}
						alt=""
						width="16"
						height="16"
						loading="lazy"
						onerror={() => (iconFailed = true)}
					/>{/if}
				<span>{card.publisher || host}</span>
			</span>
		</span>
		{#if thumbnail && !thumbnailFailed}
			<img
				class="post-bookmark-picture"
				src={thumbnail}
				alt=""
				loading="lazy"
				onerror={() => (thumbnailFailed = true)}
			/>
		{/if}
	</a>
{/if}
