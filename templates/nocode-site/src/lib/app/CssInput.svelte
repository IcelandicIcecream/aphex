<script lang="ts">
	import type { FieldComponentProps } from '@aphexcms/cms-core';
	import { Textarea } from '@aphexcms/ui/shadcn/textarea';
	import { ChevronRight } from '@lucide/svelte';
	import {
		BLOCK_HOOKS,
		BLOG_HOOKS,
		CSS_VARIABLES,
		CUSTOM_HOOKS,
		PART_HOOKS,
		SCOPED_HOOKS,
		SCREEN_SIZES,
		type CssHook
	} from '$lib/site/css-reference';

	/**
	 * A custom CSS field with the selectors it may use beside it, so nobody has to
	 * open the page's source to find a class. A selector, clicked, starts a rule for
	 * it at the end of the CSS. The list is the one we promise to keep
	 * (site/css-reference.ts); everything else in the markup can change.
	 */
	let {
		field,
		value,
		onUpdate,
		readonly = false,
		validationClasses
	}: FieldComponentProps = $props();

	const css = $derived(typeof value === 'string' ? value : '');
	const rows = $derived('rows' in field && typeof field.rows === 'number' ? field.rows : 8);
	// One element's CSS reaches only inside itself, so it lists only what's in there.
	const groups = $derived(
		field.input === 'element-css'
			? [{ title: 'Parts inside this', hooks: SCOPED_HOOKS }]
			: [
					{ title: 'Sections', hooks: BLOCK_HOOKS },
					{ title: 'Parts', hooks: PART_HOOKS },
					{ title: 'Blog', hooks: BLOG_HOOKS },
					{ title: 'Custom sections', hooks: CUSTOM_HOOKS }
				]
	);
	let textarea = $state<HTMLTextAreaElement | null>(null);

	/** `.s-btn, .s-primary` → its first selector, the one a rule starts from. */
	const first = (hook: CssHook) => hook.selector.split(',')[0].trim();

	function start(hook: CssHook) {
		if (readonly) return;
		const before = css.trimEnd();
		const rule = `${first(hook)} {\n\t\n}`;
		const next = before ? `${before}\n\n${rule}\n` : `${rule}\n`;
		onUpdate(next);
		// Put the caret inside the new rule's braces.
		requestAnimationFrame(() => {
			if (!textarea) return;
			const caret = next.length - 3;
			textarea.focus();
			textarea.setSelectionRange(caret, caret);
		});
	}
</script>

<div class="space-y-2">
	<Textarea
		bind:ref={textarea}
		id={field.name}
		value={css}
		{rows}
		spellcheck={false}
		oninput={(event) => onUpdate(event.currentTarget.value)}
		class="field-sizing-fixed font-mono text-xs {validationClasses ?? ''}"
		disabled={readonly}
	/>
	<details class="group rounded-md border">
		<summary
			class="hover:bg-muted/50 flex cursor-pointer list-none items-center gap-1.5 rounded-md px-3 py-2 text-sm select-none [&::-webkit-details-marker]:hidden"
		>
			<ChevronRight
				class="text-muted-foreground size-4 transition-transform group-open:rotate-90"
			/>
			Selectors you can use
		</summary>
		<div class="space-y-3 px-3 pt-1 pb-3 text-sm">
			{#each groups as group (group.title)}
				<div>
					<p class="text-muted-foreground mb-1 text-xs font-medium">{group.title}</p>
					<ul class="space-y-1.5">
						{#each group.hooks as hook (hook.selector)}
							<li>
								<button
									type="button"
									class="hover:bg-muted rounded px-1 font-mono text-xs disabled:cursor-default"
									title={readonly ? undefined : `Start a rule for ${first(hook)}`}
									disabled={readonly}
									onclick={() => start(hook)}>{hook.selector}</button
								>
								<span class="text-muted-foreground block px-1 text-xs">{hook.what}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
			<p class="text-muted-foreground text-xs">
				Colours and corners that follow each section’s background:
				<span class="font-mono">{CSS_VARIABLES.map((name) => `var(${name})`).join(', ')}</span>.
				Other class names can change without notice.
			</p>
			<p class="text-muted-foreground text-xs">
				Phones and tablets, where the site's own layouts change:
				<span class="font-mono">{SCREEN_SIZES.phone}</span> and
				<span class="font-mono">{SCREEN_SIZES.tablet}</span>.
			</p>
		</div>
	</details>
</div>
