<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { stegaClean } from '@aphexcms/visual-editing';
	import { useSite } from '$lib/site/context';

	/** Code between a post's paragraphs: as written, scrolling sideways when long, with a Copy button. */
	let {
		portableText
	}: {
		portableText: CustomBlockComponentProps<{
			_type: 'postCode';
			code?: string;
			language?: string;
		}>;
	} = $props();
	const site = useSite();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
	const value = $derived(portableText.value);
	const code = $derived(stegaClean(value.code ?? '').replace(/\s+$/, ''));
	let copied = $state(false);

	async function copy() {
		await navigator.clipboard?.writeText(code).catch(() => {});
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}
</script>

{#if code}
	<figure class="post-code" {...target}>
		<div class="post-code-bar">
			{#if value.language}<span>{value.language}</span>{/if}
			<button type="button" class="post-code-copy" onclick={copy} aria-live="polite"
				>{copied ? site.t('codeCopied') : site.t('copyCode')}</button
			>
		</div>
		<pre><code>{code}</code></pre>
	</figure>
{/if}
