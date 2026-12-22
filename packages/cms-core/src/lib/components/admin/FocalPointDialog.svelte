<script lang="ts">
	/**
	 * Sets an image's focal point: the part of the photo that matters (a face, the
	 * dish), kept in view wherever a site crops it. Laid out like Payload's image
	 * editor: the photo with a point to drag, the point as percentages beside it,
	 * and nothing saved until Apply. Three cropped previews show the result first.
	 *
	 * Opened from the image field and the media library. The caller saves.
	 */
	import * as Dialog from '@aphexcms/ui/shadcn/dialog';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import { Input } from '@aphexcms/ui/shadcn/input';
	import { Plus, RotateCcw } from '@lucide/svelte';
	import type { FocalPoint } from '../../types/asset';

	interface Props {
		open: boolean;
		/** The image to show: a URL the browser can load. */
		src: string;
		filename?: string;
		/** The point already saved, or `null` for none (the centre). */
		value: FocalPoint | null;
		/** Saves the point (`null` clears it). The dialog closes when it resolves. */
		onApply: (point: FocalPoint | null) => Promise<void> | void;
	}

	let { open = $bindable(), src, filename, value, onApply }: Props = $props();

	const CENTRE: FocalPoint = { x: 0.5, y: 0.5 };

	// What's being edited; `null` means the centre, saved as no point at all.
	let draft = $state<FocalPoint | null>(null);
	let saving = $state(false);
	let dragging = $state(false);
	let canvas = $state<HTMLDivElement | null>(null);

	// Start from what's saved each time the dialog opens.
	$effect(() => {
		if (open) draft = value ? { ...value } : null;
	});

	const shown = $derived(draft ?? CENTRE);
	const position = $derived(`${shown.x * 100}% ${shown.y * 100}%`);
	const changed = $derived(
		(draft === null) !== (value === null) ||
			(draft !== null && value !== null && (draft.x !== value.x || draft.y !== value.y))
	);

	function round(n: number): number {
		return Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
	}

	function pointAt(event: PointerEvent): FocalPoint | null {
		const rect = canvas?.getBoundingClientRect();
		if (!rect || rect.width === 0 || rect.height === 0) return null;
		return {
			x: round((event.clientX - rect.left) / rect.width),
			y: round((event.clientY - rect.top) / rect.height)
		};
	}

	function startDrag(event: PointerEvent & { currentTarget: HTMLDivElement }) {
		if (event.button !== 0) return;
		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		dragging = true;
		draft = pointAt(event) ?? draft;
	}

	function drag(event: PointerEvent) {
		if (dragging) draft = pointAt(event) ?? draft;
	}

	function endDrag() {
		dragging = false;
	}

	function nudge(event: KeyboardEvent) {
		const step = event.shiftKey ? 0.1 : 0.01;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [-step, 0],
			ArrowRight: [step, 0],
			ArrowUp: [0, -step],
			ArrowDown: [0, step]
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		draft = { x: round(shown.x + move[0]), y: round(shown.y + move[1]) };
	}

	function setPercent(axis: 'x' | 'y', input: string) {
		const percent = Number(input);
		if (input.trim() === '' || !Number.isFinite(percent)) return;
		draft = { ...shown, [axis]: round(percent / 100) };
	}

	async function apply() {
		saving = true;
		try {
			await onApply(draft);
			open = false;
		} catch {
			// The caller says what went wrong; the dialog stays open to try again.
		} finally {
			saving = false;
		}
	}

	const previews = [
		{ label: 'Wide', ratio: '16 / 9' },
		{ label: 'Square', ratio: '1 / 1' },
		{ label: 'Tall', ratio: '4 / 5' }
	];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90vh] gap-0 overflow-hidden p-0 sm:max-w-5xl">
		<Dialog.Header class="border-border border-b px-5 py-4">
			<Dialog.Title class="truncate">Editing {filename ?? 'image'}</Dialog.Title>
		</Dialog.Header>

		<div class="flex min-h-0 flex-col md:flex-row">
			<!-- The photo at its own proportions, with the point to drag. -->
			<div class="bg-muted/40 flex min-w-0 flex-1 items-center justify-center p-5">
				<div
					bind:this={canvas}
					role="presentation"
					class="relative max-w-full touch-none select-none {dragging
						? 'cursor-grabbing'
						: 'cursor-crosshair'}"
					onpointerdown={startDrag}
					onpointermove={drag}
					onpointerup={endDrag}
					onpointercancel={endDrag}
				>
					<img
						{src}
						alt=""
						draggable="false"
						class="block max-h-[60vh] max-w-full object-contain"
					/>
					<button
						type="button"
						class="focus-visible:ring-ring absolute flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_2px_8px_rgba(0,0,0,0.35)] focus-visible:ring-2 focus-visible:outline-none {draft
							? ''
							: 'opacity-70'}"
						style="left: {shown.x * 100}%; top: {shown.y * 100}%;"
						aria-label="Focal point, {Math.round(shown.x * 100)}% across and {Math.round(
							shown.y * 100
						)}% down. Use the arrow keys to move it."
						onkeydown={nudge}
					>
						<Plus class="h-4 w-4" />
					</button>
				</div>
			</div>

			<!-- The point as numbers, and what crops of it look like. -->
			<div
				class="border-border w-full shrink-0 space-y-5 overflow-y-auto border-t p-5 md:w-64 md:border-t-0 md:border-l"
			>
				<section class="space-y-3">
					<div class="flex items-center justify-between">
						<h3 class="text-sm font-medium">Focal point</h3>
						<Button
							variant="ghost"
							size="icon"
							class="h-7 w-7"
							aria-label="Reset the focal point to the centre"
							title="Reset to the centre"
							disabled={draft === null}
							onclick={() => (draft = null)}
						>
							<RotateCcw class="h-3.5 w-3.5" />
						</Button>
					</div>
					<p class="text-muted-foreground text-xs">
						Drag the point to the part that matters most, such as a face. It stays in view wherever
						the photo is cropped, on every page that uses it.
					</p>
					<div class="grid grid-cols-2 gap-2">
						{#each ['x', 'y'] as const as axis (axis)}
							<label class="relative block">
								<span
									class="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs font-medium uppercase"
									>{axis}</span
								>
								<Input
									type="number"
									min="0"
									max="100"
									step="1"
									class="h-8 pr-6 pl-7 text-sm"
									aria-label="Focal point {axis === 'x' ? 'across' : 'down'}, in percent"
									value={Math.round(shown[axis] * 100)}
									oninput={(e) => setPercent(axis, e.currentTarget.value)}
								/>
								<span
									class="text-muted-foreground pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs"
									>%</span
								>
							</label>
						{/each}
					</div>
				</section>

				<section class="space-y-2">
					<h3 class="text-sm font-medium">How it crops</h3>
					<div class="flex items-end gap-2">
						{#each previews as preview (preview.label)}
							<figure class="min-w-0 flex-1 space-y-1">
								<div
									class="bg-muted overflow-hidden rounded"
									style="aspect-ratio: {preview.ratio};"
								>
									<img
										{src}
										alt=""
										class="h-full w-full object-cover"
										style="object-position: {position};"
									/>
								</div>
								<figcaption class="text-muted-foreground text-center text-[11px]">
									{preview.label}
								</figcaption>
							</figure>
						{/each}
					</div>
				</section>
			</div>
		</div>

		<Dialog.Footer class="border-border border-t px-5 py-3">
			<Button variant="outline" onclick={() => (open = false)} disabled={saving}>Cancel</Button>
			<Button onclick={apply} disabled={!changed || saving}>
				{saving ? 'Saving…' : 'Apply changes'}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
