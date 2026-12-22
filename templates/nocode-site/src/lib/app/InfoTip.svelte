<script lang="ts">
	// A small "i" beside a figure that says how it's counted, on hover or focus.
	import { Info } from '@lucide/svelte';
	import * as Tooltip from '@aphexcms/ui/shadcn/tooltip';

	let { text, label = 'How this is counted' }: { text: string; label?: string } = $props();
</script>

<Tooltip.Provider delayDuration={150}>
	<Tooltip.Root>
		<Tooltip.Trigger
			class="text-muted-foreground/70 hover:text-foreground focus-visible:text-foreground inline-flex size-4 flex-none items-center justify-center rounded-full align-middle transition-colors outline-none"
			aria-label={label}
		>
			<Info class="size-3.5" />
		</Tooltip.Trigger>
		<Tooltip.Content class="max-w-64 text-xs leading-relaxed">{text}</Tooltip.Content>
	</Tooltip.Root>
</Tooltip.Provider>
