<script lang="ts">
	import { AphexVisualOverlay } from '@aphexcms/visual-editing';
	import SiteRoot from '$lib/site/SiteRoot.svelte';

	let { data, children }: import('./$types').LayoutProps = $props();
</script>

<!--
	The overlay takes the editor's unsaved document and makes the page click-to-edit.
	Only in a draft preview, which needs the token the app's preview route signs: it
	draws what the page framing it sends, so with the `?aphex-preview` marker alone
	anyone could frame a site and put their own words on it.
-->
{#if data.preview}
	<AphexVisualOverlay>
		<SiteRoot {data}>{@render children()}</SiteRoot>
	</AphexVisualOverlay>
{:else}
	<SiteRoot {data}>{@render children()}</SiteRoot>
{/if}
