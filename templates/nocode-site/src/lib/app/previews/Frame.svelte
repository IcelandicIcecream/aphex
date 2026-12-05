<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Pencil, Trash2 } from '@lucide/svelte';

	/**
	 * What every post item's preview sits in: a click opens its fields, the
	 * pencil and bin show on hover, and a ring marks it when it's selected, as
	 * core's own cards do.
	 */
	let {
		label,
		selected = false,
		onEdit,
		onDelete,
		children
	}: {
		label: string;
		selected?: boolean;
		onEdit: () => void;
		onDelete: () => void;
		children: Snippet;
	} = $props();
</script>

<div
	class="group relative my-2 rounded-md"
	class:ring-2={selected}
	class:ring-primary={selected}
	class:ring-offset-2={selected}
>
	<!-- A div, not a button: the previews hold figures and paragraphs, which a button can't. -->
	<div
		role="button"
		tabindex="0"
		class="block w-full cursor-pointer text-left"
		onclick={onEdit}
		onkeydown={(event) => {
			if (event.key === 'Enter' || event.key === ' ') {
				event.preventDefault();
				onEdit();
			}
		}}
		aria-label="Edit {label}"
	>
		{@render children()}
	</div>
	<div
		class="bg-background/90 absolute top-2 right-2 flex gap-0.5 rounded-md border p-0.5 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100"
	>
		<button
			type="button"
			class="text-muted-foreground hover:text-foreground rounded p-1"
			onclick={onEdit}
			title="Edit {label}"
			aria-label="Edit {label}"
		>
			<Pencil class="size-3.5" />
		</button>
		<button
			type="button"
			class="text-muted-foreground hover:text-destructive rounded p-1"
			onclick={(event) => {
				event.stopPropagation();
				onDelete();
			}}
			title="Remove"
			aria-label="Remove {label}"
		>
			<Trash2 class="size-3.5" />
		</button>
	</div>
</div>
