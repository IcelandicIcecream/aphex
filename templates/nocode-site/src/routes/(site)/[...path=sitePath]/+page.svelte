<script lang="ts">
	// The blog, a post or a page: which one, the load decides (./+page.server.ts).
	import BlogView from './BlogView.svelte';
	import PageView from './PageView.svelte';
	import PostView from './PostView.svelte';

	let { data } = $props();
</script>

{#if data.kind === 'blog'}
	<BlogView {data} />
{:else if data.kind === 'post'}
	<PostView {data} />
{:else}
	<PageView {data} />
{/if}
