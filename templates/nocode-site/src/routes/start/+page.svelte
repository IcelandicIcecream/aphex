<script lang="ts">
	import '@aphexcms/cms-core/admin.css';
	import { enhance } from '$app/forms';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import { Label } from '@aphexcms/ui/shadcn/label';
	import LookCard from '$lib/themes/LookCard.svelte';

	let { data, form } = $props();

	let name = $state(form?.name ?? '');
	let starter = $state<string>(data.starters[0].id);
	let theme = $state<string>(
		data.themes.find((entry) => entry.id === 'plain')?.id ?? data.themes[0].id
	);
	let busy = $state(false);
</script>

<svelte:head>
	<title>Start your site</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main class="bg-background text-foreground min-h-screen">
	<form
		method="POST"
		class="mx-auto grid w-full max-w-5xl gap-10 px-4 py-12 sm:px-6 sm:py-16"
		use:enhance={() => {
			busy = true;
			return async ({ update }) => {
				await update({ reset: false });
				busy = false;
			};
		}}
	>
		<header class="grid gap-2">
			<p class="text-muted-foreground text-sm font-medium">Welcome</p>
			<h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Start your site</h1>
			<p class="text-muted-foreground max-w-prose">
				Three choices and you’re in the editor. Everything here can be changed later.
			</p>
		</header>

		<section class="grid max-w-md gap-2">
			<Label for="name" class="text-base font-semibold">1. What’s it called?</Label>
			<Input
				id="name"
				name="name"
				bind:value={name}
				placeholder="Your business or your name"
				maxlength={80}
				required
				autocomplete="organization"
			/>
		</section>

		<fieldset class="grid gap-3">
			<legend class="mb-3 text-base font-semibold">2. Start from</legend>
			<div class="grid gap-3 sm:grid-cols-2">
				{#each data.starters as option (option.id)}
					<label class="choice" class:selected={starter === option.id}>
						<input
							type="radio"
							name="starter"
							value={option.id}
							bind:group={starter}
							class="sr-only"
						/>
						<span class="font-semibold">{option.title}</span>
						<span class="text-muted-foreground text-sm">{option.description}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<fieldset class="grid gap-3">
			<legend class="mb-1 text-base font-semibold">3. A design</legend>
			<p class="text-muted-foreground mb-2 text-sm">
				Its layout, fonts and colours. Switch any time under Design.
			</p>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each data.themes as option (option.id)}
					<label class="choice design" class:selected={theme === option.id}>
						<input type="radio" name="theme" value={option.id} bind:group={theme} class="sr-only" />
						<LookCard
							look={option.look}
							title={name.trim() || 'Your site'}
							selected={theme === option.id}
						/>
						<span class="font-semibold">{option.name}</span>
						<span class="text-muted-foreground text-sm">{option.for}</span>
					</label>
				{/each}
			</div>
		</fieldset>

		<div class="flex flex-wrap items-center gap-4">
			<Button type="submit" size="lg" disabled={busy || !name.trim()}>
				{busy ? 'Making your site…' : 'Make my site'}
			</Button>
			{#if form?.error}<p role="alert" class="text-destructive text-sm">{form.error}</p>{/if}
		</div>
	</form>
</main>

<style>
	.choice {
		display: grid;
		gap: 0.35rem;
		align-content: start;
		padding: 1rem;
		border: 1px solid var(--border);
		border-radius: calc(var(--radius) + 2px);
		background: var(--card);
		cursor: pointer;
		transition:
			border-color 120ms,
			box-shadow 120ms;
	}
	.choice:hover {
		border-color: color-mix(in oklab, var(--primary) 40%, var(--border));
	}
	.choice.selected {
		border-color: var(--primary);
		box-shadow: 0 0 0 1px var(--primary);
	}
	.choice:has(:focus-visible) {
		outline: 2px solid var(--ring);
		outline-offset: 2px;
	}
	.design {
		padding: 0.75rem;
	}
</style>
