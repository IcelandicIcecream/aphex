<script lang="ts">
	/**
	 * God Mode's header and tabs, around core's tabs (GodModeView) and the app's own
	 * pages under `/admin/god-mode/`, whose tabs come from `godMode.tabs` in
	 * `aphex.client.ts`.
	 */
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';

	let { tabs = [], children }: { tabs?: { label: string; href: string }[]; children: Snippet } =
		$props();

	const allTabs = $derived([
		{ label: 'General', href: '/admin/god-mode' },
		{ label: 'Organizations', href: '/admin/god-mode/organizations' },
		{ label: 'Users', href: '/admin/god-mode/users' },
		...tabs
	]);

	// General is God Mode's own address; every other tab owns the pages under its own.
	function isActive(href: string): boolean {
		const path = page.url.pathname.replace(/\/+$/, '');
		return href === '/admin/god-mode'
			? path === href
			: path === href || path.startsWith(`${href}/`);
	}
</script>

<svelte:head>
	<title>God Mode</title>
</svelte:head>

<div class="flex-1 overflow-auto p-4 md:p-8">
	<div class="mx-auto w-full max-w-6xl space-y-6">
		<div>
			<h1 class="text-3xl font-semibold">God Mode</h1>
			<p class="text-muted-foreground">Instance administration</p>
		</div>

		<nav class="border-b">
			<div class="flex gap-4 overflow-x-auto">
				{#each allTabs as tab (tab.href)}
					<a
						href={tab.href}
						class="shrink-0 border-b-2 px-1 pb-2 text-sm font-medium transition-colors {isActive(
							tab.href
						)
							? 'border-primary text-primary'
							: 'text-muted-foreground hover:text-foreground border-transparent'}"
					>
						{tab.label}
					</a>
				{/each}
			</div>
		</nav>

		{@render children()}
	</div>
</div>
