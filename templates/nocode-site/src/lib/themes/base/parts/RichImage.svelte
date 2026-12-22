<script lang="ts">
	import type { CustomBlockComponentProps } from '@portabletext/svelte';
	import { Image, type ImageValue } from '@aphexcms/cms-core/image';

	let {
		portableText
	}: { portableText: CustomBlockComponentProps<ImageValue & { _type: 'image' }> } = $props();
</script>

<figure>
	<Image value={portableText.value} sizes="(max-width: 768px) 100vw, 44rem" />
</figure>
