<script lang="ts">
	import { page } from '$app/state';
	import { useSite } from '$lib/site/context';

	// Inside the site's layout, so a missing page still wears the site's theme.
	const site = useSite();
	const notFound = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{notFound ? site.t('notFoundTitle') : site.t('errorTitle')} · {site.settings.name}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="s-section">
	<div class="s-narrow box">
		<p class="code" aria-hidden="true">{page.status}</p>
		<h1 class="s-h2">{notFound ? site.t('notFoundTitle') : site.t('errorTitle')}</h1>
		{#if notFound}<p class="s-lede">{site.t('notFoundBody')}</p>{/if}
		<div class="s-links" style:justify-content="center">
			<a class="s-btn" href="/">{site.t('backHome')}</a>
		</div>
	</div>
</section>

<style>
	.box {
		display: grid;
		gap: 1.25rem;
		justify-items: center;
		text-align: center;
		padding-block: 4rem;
	}
	.code {
		font-family: var(--font-heading);
		font-size: clamp(5rem, 18vw, 10rem);
		line-height: 1;
		font-weight: var(--heading-weight);
		letter-spacing: var(--heading-tracking);
		color: var(--accent);
	}
</style>
