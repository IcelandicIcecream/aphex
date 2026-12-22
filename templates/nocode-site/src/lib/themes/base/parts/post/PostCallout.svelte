<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { stegaClean } from '@aphexcms/visual-editing';
	import PhosphorIcon from '@aphexcms/plugin-phosphor-icons/icon';
	import { isDrawableIcon } from '@aphexcms/plugin-phosphor-icons/value';

	/** A note set apart from a post's text: tinted in the accent, or outlined. */
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{
			_type: 'postCallout';
			symbol?: unknown;
			title?: string;
			text?: string;
			tone?: string;
		}>;
	} = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const value = $derived(portableText.value);
</script>

{#if value.text || value.title}
	<aside
		class="post-callout"
		data-tone={stegaClean(value.tone) === 'line' ? 'line' : 'tint'}
		{...target}
	>
		{#if isDrawableIcon(value.symbol)}<PhosphorIcon
				value={value.symbol}
				class="post-callout-icon"
			/>{/if}
		<div class="post-callout-text">
			{#if value.title}<p class="post-callout-title">{value.title}</p>{/if}
			{#if value.text}<p>{value.text}</p>{/if}
		</div>
	</aside>
{/if}
