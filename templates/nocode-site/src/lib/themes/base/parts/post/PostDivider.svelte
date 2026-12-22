<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { stegaClean } from '@aphexcms/visual-editing';

	/** A break between parts of a post: a short line, three dots, or only space. */
	let {
		portableText
	}: { portableText: CustomBlockComponentProps<{ _type: 'postDivider'; style?: string }> } =
		$props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const style = $derived(stegaClean(portableText.value.style ?? 'line'));
</script>

<div
	class="post-divider"
	data-style={style === 'dots' || style === 'space' ? style : 'line'}
	role="separator"
	{...target}
>
	{#if style === 'dots'}<span aria-hidden="true">•</span><span aria-hidden="true">•</span><span
			aria-hidden="true">•</span
		>{/if}
</div>
