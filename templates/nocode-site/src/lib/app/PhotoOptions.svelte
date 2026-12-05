<script lang="ts">
	import {
		isFieldVisible,
		type Field,
		type FieldComponentProps,
		type ListOption
	} from '@aphexcms/cms-core';
	import { Slider } from '@aphexcms/ui/shadcn/slider';
	import { ChevronRight, RotateCcw, Undo2 } from '@lucide/svelte';
	import { changedOptions } from '$lib/site/framing';

	/**
	 * A photo's options (`input: 'photo-options'`, schemaTypes/fields/framing.ts),
	 * folded to one line saying what's set, with a Reset that puts every option back
	 * to the design's, and an Undo for a few seconds after.
	 *
	 * Drawn from the object's own fields, so the schema stays the one description
	 * (the API, the AI and the generated types read it): a choice is a row of
	 * buttons (its icons when it has them), a number with a slider is a slider.
	 */
	let { field, value, onUpdate, readonly = false, documentData }: FieldComponentProps = $props();

	type Options = Record<string, unknown>;
	const options = $derived((value ?? {}) as Options);
	const fields = $derived(
		((field as { fields?: Field[] }).fields ?? []).filter((sub) =>
			isFieldVisible(sub, options, documentData)
		)
	);
	const changed = $derived(changedOptions(fields, options));

	let open = $state(false);
	let undo = $state<{ before: Options; timer: ReturnType<typeof setTimeout> } | null>(null);

	const start = (sub: Field) => (sub as { initialValue?: unknown }).initialValue;
	const current = (sub: Field) => options[sub.name] ?? start(sub);
	const listOf = (sub: Field) =>
		((sub as { list?: Array<string | ListOption> }).list ?? []).map((item) =>
			typeof item === 'string' ? { value: item, title: item } : item
		);
	const isSlider = (sub: Field) =>
		sub.type === 'number' &&
		(sub as { options?: { layout?: string } }).options?.layout === 'slider';
	const titleOf = (sub: Field, v: unknown) =>
		isSlider(sub)
			? `${v}${(sub as { options?: { unit?: string } }).options?.unit ?? ''}`
			: (listOf(sub).find((item) => item.value === v)?.title ?? String(v));

	/** The closed line: what differs from the design, or that nothing does. */
	const summary = $derived(
		changed.length ? changed.map((sub) => titleOf(sub, current(sub))).join(' · ') : 'As the design'
	);

	function set(name: string, next: unknown) {
		onUpdate({ ...options, [name]: next });
	}

	function reset() {
		const before = options;
		onUpdate(undefined);
		if (undo) clearTimeout(undo.timer);
		undo = { before, timer: setTimeout(() => (undo = null), 6000) };
	}

	function takeBack() {
		if (!undo) return;
		clearTimeout(undo.timer);
		onUpdate(undo.before);
		undo = null;
	}
</script>

<div class="border-border rounded-md border">
	<div class="flex items-center gap-2 px-3 py-2">
		<button
			type="button"
			class="hover:text-foreground flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm"
			aria-expanded={open}
			onclick={() => (open = !open)}
		>
			<ChevronRight
				class="text-muted-foreground size-4 shrink-0 transition-transform {open ? 'rotate-90' : ''}"
			/>
			<span class="summary" class:set={changed.length > 0}>{summary}</span>
		</button>
		{#if undo}
			<button type="button" class="act undo" onclick={takeBack}>
				<Undo2 class="size-3" /> Undo
			</button>
		{:else if changed.length && !readonly}
			<button type="button" class="act" onclick={reset}>
				<RotateCcw class="size-3" /> Reset
			</button>
		{/if}
	</div>

	{#if open}
		<div class="border-border space-y-4 border-t px-3 py-3">
			{#each fields as sub (sub.name)}
				{@const now = current(sub)}
				<div class="space-y-1.5">
					<div class="flex items-baseline justify-between gap-2">
						<span class="text-sm font-medium">{sub.title ?? sub.name}</span>
						{#if isSlider(sub)}<span class="text-muted-foreground text-xs tabular-nums"
								>{titleOf(sub, now)}</span
							>{/if}
					</div>
					{#if isSlider(sub)}
						{@const n = sub as { min?: number; max?: number; step?: number }}
						<Slider
							type="single"
							value={Number(now ?? n.min ?? 0)}
							onValueChange={(v: number) => set(sub.name, v)}
							min={n.min ?? 0}
							max={n.max ?? 100}
							step={n.step ?? 1}
							disabled={readonly}
						/>
					{:else}
						<div class="flex flex-wrap gap-1" role="radiogroup" aria-label={sub.title ?? sub.name}>
							{#each listOf(sub) as item (item.value)}
								{@const Icon = item.icon}
								{@const on = now === item.value}
								<button
									type="button"
									role="radio"
									aria-checked={on}
									title={item.title}
									disabled={readonly}
									class="choice"
									class:icon={Boolean(Icon)}
									class:on
									onclick={() => set(sub.name, item.value)}
								>
									{#if Icon}<Icon class="size-4" /><span class="sr-only">{item.title}</span
										>{:else}{item.title}{/if}
								</button>
							{/each}
						</div>
					{/if}
					{#if sub.description}<p class="text-muted-foreground text-xs">{sub.description}</p>{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.summary {
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
		color: var(--muted-foreground);
	}
	/* Something's set: said in the brand's orange, like a chosen option. */
	.summary.set {
		color: var(--primary);
		font-weight: 500;
	}
	.act {
		display: inline-flex;
		flex-shrink: 0;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.75rem;
		color: var(--muted-foreground);
	}
	.act:hover {
		color: var(--primary);
	}
	.act.undo {
		color: var(--primary);
		font-weight: 500;
	}
	/* The same chosen look as the icon picker's: an orange edge on an orange tint. */
	.choice {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.375rem;
		height: 2rem;
		padding: 0 0.625rem;
		border: 1px solid var(--border);
		border-radius: 0.375rem;
		font-size: 0.75rem;
		color: var(--muted-foreground);
		transition:
			color 120ms,
			border-color 120ms,
			background 120ms;
	}
	.choice.icon {
		width: 2rem;
		padding: 0;
	}
	.choice:hover:not(:disabled) {
		color: var(--foreground);
		border-color: color-mix(in oklch, var(--primary) 45%, var(--border));
	}
	.choice.on {
		border-color: var(--primary);
		color: var(--primary);
		background: color-mix(in oklch, var(--primary) 12%, transparent);
		font-weight: 500;
	}
</style>
