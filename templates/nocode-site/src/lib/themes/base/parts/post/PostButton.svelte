<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import type { LinkExtras } from '$lib/site/types';
	import Links from '../Links.svelte';

	/** A button between a post's paragraphs: “Book a table”. Nothing when it goes nowhere. */
	type ButtonValue = LinkExtras & {
		_type: 'postButton';
		_key?: string;
		appearance?: string;
		newTab?: boolean;
	};
	let { portableText }: { portableText: CustomBlockComponentProps<ButtonValue> } = $props();
	// Click-to-edit in preview: opens this item in the post's body (PostBody's `edit`).
	const target = $derived(
		(
			portableText.global.context as { edit?: (key: string | undefined) => Record<string, string> }
		).edit?.((portableText.value as { _key?: string })._key) ?? {}
	);
</script>

<div class="post-button" {...target}><Links links={[portableText.value]} /></div>
