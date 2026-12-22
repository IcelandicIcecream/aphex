<script lang="ts">
	// The last error page, for what the site's own (routes/(site)/+error.svelte, in its
	// theme) can't draw: the site before it's been started ("coming soon"), the admin,
	// or a site whose settings couldn't load. Plain, so it works with nothing else.
	import { page } from '$app/state';

	const soon = $derived(page.status === 503);
	const notFound = $derived(page.status === 404);
	const title = $derived(
		soon ? 'Coming soon' : notFound ? 'This page isn’t here' : 'Something went wrong'
	);
	const body = $derived(
		soon
			? 'This website is on its way. Check back shortly.'
			: notFound
				? 'The address may be mistyped, or the page has moved.'
				: 'Try again in a minute.'
	);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	{#if !soon}<p class="code">Error {page.status}</p>{/if}
	<h1>{title}</h1>
	<p>{body}</p>
	{#if !soon}<a href="/">Home</a>{/if}
</main>

<style>
	:global(body) {
		margin: 0;
		background: #fafaf9;
		color: #1c1917;
	}
	main {
		box-sizing: border-box;
		display: grid;
		align-content: center;
		justify-items: start;
		gap: 0.75rem;
		min-height: 100vh;
		max-width: 34rem;
		margin: 0 auto;
		padding: 2rem 1.5rem;
		font:
			16px/1.5 system-ui,
			-apple-system,
			'Segoe UI',
			sans-serif;
	}
	h1 {
		margin: 0;
		font-size: clamp(2rem, 6vw, 3rem);
		line-height: 1.05;
		letter-spacing: -0.03em;
	}
	p {
		margin: 0;
		color: #57534e;
	}
	.code {
		font:
			500 0.75rem/1 ui-monospace,
			Menlo,
			monospace;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	a {
		margin-top: 0.75rem;
		color: inherit;
		font-weight: 600;
	}
	@media (prefers-color-scheme: dark) {
		:global(body) {
			background: #1c1917;
			color: #fafaf9;
		}
		p {
			color: #a8a29e;
		}
	}
</style>
