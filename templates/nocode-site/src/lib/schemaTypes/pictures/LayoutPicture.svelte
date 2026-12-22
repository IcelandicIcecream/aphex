<script lang="ts">
	// One layout's drawing (./layouts.ts), inline so it takes the admin's colour.
	import { W, H } from './layouts';

	let { body, class: className = '' }: { body: string; class?: string } = $props();
</script>

<svg class={className} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"
	>{@html body}</svg
>
