<script lang="ts">
	import type { FieldComponentProps } from '@aphexcms/cms-core';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import { Textarea } from '@aphexcms/ui/shadcn/textarea';
	import { Globe, LoaderCircle, RefreshCw } from '@lucide/svelte';
	import { onMount } from 'svelte';

	/**
	 * A post's link card (`input: 'link-preview'`, postBookmark in schemaTypes/post.ts):
	 * paste a link and it reads the page's title, summary and picture
	 * (/api/site/link-preview), shows the card as the post will, and leaves the title
	 * and summary to change. A card written without them (by the AI, say) reads them
	 * the first time it's opened here.
	 */
	let { value, onUpdate, readonly = false }: FieldComponentProps = $props();

	type Preview = {
		url?: string;
		title?: string;
		description?: string;
		publisher?: string;
		thumbnail?: string;
		icon?: string;
	};
	const card = $derived((value ?? {}) as Preview);

	let draft = $state('');
	let loading = $state(false);
	let problem = $state('');
	let read = '';

	$effect(() => {
		draft = card.url ?? '';
	});

	async function look(address: string) {
		const url = address.trim();
		if (!url || readonly) return;
		read = url;
		loading = true;
		problem = '';
		try {
			const res = await fetch(`/api/site/link-preview?url=${encodeURIComponent(url)}`);
			const body = await res.json().catch(() => null);
			if (!res.ok) {
				problem = body?.message ?? 'We couldn’t open that page.';
				// The link still works without a preview: keep it, and the title can be typed.
				onUpdate({ ...card, url });
				return;
			}
			onUpdate(body as Preview);
		} catch {
			problem = 'We couldn’t open that page.';
		} finally {
			loading = false;
		}
	}

	function commit() {
		if (draft.trim() && draft.trim() !== read && draft.trim() !== card.url) look(draft);
	}

	function set(name: keyof Preview, next: string) {
		onUpdate({ ...card, [name]: next || undefined });
	}

	onMount(() => {
		if (card.url && !card.title) look(card.url);
		else read = card.url ?? '';
	});

	const host = $derived.by(() => {
		try {
			return card.url ? new URL(card.url).hostname.replace(/^www\./, '') : '';
		} catch {
			return '';
		}
	});
</script>

<div class="space-y-3">
	<div class="flex items-center gap-2">
		<Input
			type="url"
			placeholder="Paste a link"
			bind:value={draft}
			disabled={readonly}
			onblur={commit}
			onpaste={(event: ClipboardEvent) => {
				const pasted = event.clipboardData?.getData('text') ?? '';
				if (pasted.trim()) setTimeout(() => look(pasted), 0);
			}}
			onkeydown={(event: KeyboardEvent) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					commit();
				}
			}}
		/>
		{#if card.url && !readonly}
			<button
				type="button"
				class="text-muted-foreground hover:text-foreground hover:bg-muted rounded-md p-2"
				title="Read the page again"
				aria-label="Read the page again"
				disabled={loading}
				onclick={() => look(card.url ?? '')}
			>
				{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw
						class="size-4"
					/>{/if}
			</button>
		{/if}
	</div>

	{#if problem}
		<p class="text-muted-foreground text-sm">
			{problem} The link still works: give it a title below.
		</p>
	{/if}

	{#if card.url}
		<div class="border-border flex overflow-hidden rounded-md border" class:opacity-60={loading}>
			<div class="min-w-0 flex-1 space-y-1 p-3">
				<div class="line-clamp-2 text-sm font-medium">{card.title || host}</div>
				{#if card.description}
					<div class="text-muted-foreground line-clamp-2 text-xs">{card.description}</div>
				{/if}
				<div class="text-muted-foreground flex items-center gap-1.5 pt-1 text-xs">
					{#if card.icon}
						<img src={card.icon} alt="" class="size-3.5 rounded-sm" />
					{:else}
						<Globe class="size-3.5" />
					{/if}
					<span class="truncate">{card.publisher || host}</span>
				</div>
			</div>
			{#if card.thumbnail}
				<img src={card.thumbnail} alt="" class="bg-muted w-28 shrink-0 object-cover" />
			{/if}
		</div>

		<div class="space-y-1.5">
			<label class="text-sm font-medium" for="link-preview-title">Title</label>
			<Input
				id="link-preview-title"
				value={card.title ?? ''}
				disabled={readonly}
				oninput={(e: Event) => set('title', (e.currentTarget as HTMLInputElement).value)}
			/>
		</div>
		<div class="space-y-1.5">
			<label class="text-sm font-medium" for="link-preview-description">Summary</label>
			<Textarea
				id="link-preview-description"
				rows={2}
				value={card.description ?? ''}
				disabled={readonly}
				oninput={(e: Event) => set('description', (e.currentTarget as HTMLTextAreaElement).value)}
			/>
		</div>
	{/if}
</div>
