<script lang="ts">
	// Design, as Shopify's theme library: the theme you're on with its live draft, then every theme
	// with a real preview, its styles, and "Use this theme". A switch only changes
	// the draft; "Use it on my site" publishes it. Data: /api/site/themes.
	import type { AdminToolProps } from '@aphexcms/cms-core';
	import { toast } from '@aphexcms/cms-core/client';
	import { Badge } from '@aphexcms/ui/shadcn/badge';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import * as Card from '@aphexcms/ui/shadcn/card';
	import { Check, Paintbrush } from '@lucide/svelte';
	import type { ThemesState } from '../../routes/api/site/themes/+server';
	import ThemePreview from './ThemePreview.svelte';
	import LookCard from '$lib/themes/LookCard.svelte';

	let { tool }: { tool: AdminToolProps } = $props();

	let data = $state<ThemesState | null>(null);
	let error = $state('');
	let busy = $state<string | null>(null);
	/** The style each card shows, before it's used. */
	let picked = $state<Record<string, string>>({});
	/** Bumped on a switch, so the draft preview reloads. */
	let version = $state(0);
	let switched = $state(false);

	async function load() {
		const response = await fetch('/api/site/themes').catch(() => null);
		if (!response?.ok) {
			error = 'Designs couldn’t load. Reload the page to try again.';
			return;
		}
		data = await response.json();
	}

	$effect(() => {
		load();
	});

	const current = $derived(data?.themes.find((theme) => theme.id === data!.current.theme) ?? null);
	const currentStyle = $derived(current?.styles.find((style) => style.id === data!.current.style));
	const others = $derived(data?.themes.filter((theme) => theme.id !== data!.current.theme) ?? []);
	const styleOf = (themeId: string, fallback: string) => picked[themeId] ?? fallback;

	async function use(themeId: string, style: string) {
		busy = themeId;
		try {
			const response = await fetch('/api/site/themes', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ theme: themeId, style })
			});
			if (!response.ok) throw new Error();
			data = await response.json();
			version += 1;
			switched = true;
			const name = data!.themes.find((theme) => theme.id === themeId)?.name;
			toast.success(`${name} is on your draft. Have a look, then use it on your site.`);
			window.scrollTo({ top: 0, behavior: 'smooth' });
		} catch {
			toast.error('That didn’t switch. Try again in a moment.');
		} finally {
			busy = null;
		}
	}

	let publishing = $state(false);
	async function publishTheme() {
		if (!data) return;
		publishing = true;
		try {
			const response = await fetch(`/api/documents/${data.settingsId}/publish`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: '{}'
			});
			if (!response.ok) throw new Error();
			switched = false;
			toast.success(`${current?.name ?? 'The theme'} is live on your site.`);
		} catch {
			toast.error('The design didn’t go live. Open Settings to see why.');
		} finally {
			publishing = false;
		}
	}
</script>

<div class="mx-auto grid w-full max-w-7xl gap-8 px-4 pt-6 pb-16 sm:px-6">
	<header class="grid gap-1">
		<h1 class="text-2xl font-semibold tracking-tight">Design</h1>
		<p class="text-muted-foreground text-sm">
			How your site looks: its design, colours, fonts and logo. Your words and photos stay put
			whichever design you pick.
		</p>
	</header>

	{#if error}
		<p role="alert" class="border-destructive/40 text-destructive rounded-md border p-3 text-sm">
			{error}
		</p>
	{:else if !data || !current}
		<p class="text-muted-foreground text-sm">Loading…</p>
	{:else}
		<!-- The theme they're on. -->
		<section class="grid gap-3" aria-labelledby="current-theme">
			<h2 id="current-theme" class="text-sm font-semibold">Your design</h2>
			<Card.Root data-tour="design:current" class="gap-0 overflow-hidden py-0">
				{#key version}
					<ThemePreview
						src={`/?aphex-preview&v=${version}`}
						title="Your site with this design"
						height={288}
					/>
				{/key}
				<div class="flex flex-wrap items-center gap-3 p-4">
					<div class="grid min-w-0 flex-1 gap-0.5">
						<p class="flex items-center gap-2 font-semibold">
							{current.name}
							<Badge variant="secondary">{switched ? 'On your draft' : 'Current'}</Badge>
						</p>
						<p class="text-muted-foreground text-sm">
							{currentStyle?.name ?? ''} style{data.customised
								? ', with your own colour and font changes on top'
								: ''}
						</p>
					</div>
					{#if switched}
						<!-- Only the design: it lives in Site settings. Pages are published
						     from their own editor. -->
						<Button size="sm" onclick={publishTheme} disabled={publishing}>
							{publishing ? 'Publishing…' : 'Use it on my site'}
						</Button>
					{/if}
					<Button
						size="sm"
						variant="outline"
						data-tour="design:colours"
						onclick={() => tool.openDocument('siteSettings', data!.settingsId, { tab: 'theme' })}
					>
						<Paintbrush />
						Colours, fonts and logo
					</Button>
				</div>
			</Card.Root>
		</section>

		<!-- Every other theme. -->
		<section class="grid gap-3" aria-labelledby="theme-library" data-tour="design:library">
			<div class="grid gap-0.5">
				<h2 id="theme-library" class="text-sm font-semibold">Other designs</h2>
				<p class="text-muted-foreground text-sm">
					Each has its own layout and fonts. Trying one changes your draft only, never your words or
					photos.
				</p>
			</div>
			<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{#each others as theme (theme.id)}
					{@const style = styleOf(theme.id, theme.styles[0].id)}
					{@const look = (theme.styles.find((option) => option.id === style) ?? theme.styles[0])
						.look}
					<Card.Root class="gap-0 overflow-hidden py-0">
						<!-- The theme's look, drawn with the site's own tokens; "Try this design"
						     shows it on your pages, in the draft. -->
						<div class="p-3"><LookCard {look} name={theme.name} title={data.siteName} /></div>
						<div class="grid gap-3 p-4">
							<div class="flex items-start justify-between gap-3">
								<div class="grid gap-0.5">
									<p class="font-semibold">{theme.name}</p>
									<p class="text-muted-foreground text-sm">{theme.for}</p>
								</div>
								<div class="flex gap-1.5" role="radiogroup" aria-label="{theme.name} styles">
									{#each theme.styles as option (option.id)}
										<button
											type="button"
											role="radio"
											aria-checked={style === option.id}
											title={option.name}
											class="swatch"
											style:background={option.swatch.background}
											onclick={() => (picked = { ...picked, [theme.id]: option.id })}
										>
											<span style:background={option.swatch.accent}></span>
											<span class="sr-only">{option.name}</span>
										</button>
									{/each}
								</div>
							</div>
							<p class="text-sm">{theme.description}</p>
							<div class="flex flex-wrap gap-2">
								<Button size="sm" disabled={busy !== null} onclick={() => use(theme.id, style)}>
									{#if busy === theme.id}Switching…{:else}<Check />Try this design{/if}
								</Button>
							</div>
						</div>
					</Card.Root>
				{/each}
			</div>
		</section>
	{/if}
</div>

<style>
	.swatch {
		/* Holds its screen-reader name (.sr-only, absolute): without it the name is
		   placed against the window, past the admin's scrolling panel, and the whole
		   window scrolls on below the page. */
		position: relative;
		display: grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 9999px;
		box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.15);
		cursor: pointer;
	}
	.swatch span:first-child {
		width: 0.6rem;
		height: 0.6rem;
		border-radius: 9999px;
	}
	.swatch[aria-checked='true'] {
		outline: 2px solid var(--foreground);
		outline-offset: 2px;
	}
	.swatch:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
	}
</style>
