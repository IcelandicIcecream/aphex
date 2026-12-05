<script lang="ts">
	import { AphexStudio } from '@aphexcms/cms-core/client';
	import { aphexClient } from '$lib/aphex.client';

	let { data, children } = $props();
</script>

<AphexStudio {data} config={aphexClient}>{@render children()}</AphexStudio>
