<script lang="ts">
	import type { FieldComponentProps } from '@aphexcms/cms-core';
	import { toast } from '@aphexcms/cms-core/client';
	import * as AlertDialog from '@aphexcms/ui/shadcn/alert-dialog';
	import { Button } from '@aphexcms/ui/shadcn/button';
	import LookCard from '$lib/themes/LookCard.svelte';
	import { SHUFFLE, handSetLook, shuffleLook, styleLook, themeInfo } from '$lib/themes/catalog';

	/**
	 * The Style field as cards, each a small page drawn in that style. A style only
	 * fills the Fine-tune settings left empty, so switching while some are set by
	 * hand asks first, with three answers: start fresh (switch and clear them, with
	 * an Undo), keep them (switch, with them on top), or cancel (nothing changes).
	 * Two buttons couldn't say it: "keep" as cancel made the styles unpressable, and
	 * "keep" as switch looked like the switch happened against your wishes.
	 */
	let {
		field,
		value,
		onUpdate,
		readonly = false,
		documentData,
		setDocumentFields
	}: FieldComponentProps = $props();

	const theme = $derived(themeInfo(field.inputOptions?.theme ?? documentData?.theme));
	const chosen = $derived(typeof value === 'string' && value ? value : theme.presets[0].id);
	const seed = $derived(
		typeof documentData?.shuffleSeed === 'number' ? documentData.shuffleSeed : 1
	);
	// The named styles. A random look isn't one of them: it's rolled with the button
	// below and shown as its own card while it's the one in use.
	const choices = $derived(
		theme.presets.map((preset) => ({
			id: preset.id,
			name: preset.name,
			look: styleLook(theme, preset.id)
		}))
	);
	const randomLook = $derived(
		chosen === SHUFFLE ? { ...theme.defaults, ...shuffleLook(seed) } : null
	);
	const siteName = $derived(
		typeof documentData?.name === 'string' && documentData.name ? documentData.name : 'Your site'
	);

	/** Fine-tune settings set by hand: what would sit on top of a new style. */
	const handSet = $derived(Object.keys(handSetLook(documentData)).length);

	/** The switch waiting on an answer, while the dialog is open. */
	let asking = $state<{ id: string; name: string; extra: Record<string, unknown> } | null>(null);

	/**
	 * Use a style. `extra` is set with it (a random look's number). Hand-set
	 * Fine-tune settings would hide most of it, so with any set, ask first.
	 */
	function pick(id: string, name: string, extra: Record<string, unknown> = {}) {
		if (readonly || (id === chosen && id !== SHUFFLE)) return;
		if (handSet === 0 || !setDocumentFields) {
			if (setDocumentFields) setDocumentFields({ [field.name]: id, ...extra });
			else onUpdate(id);
			return;
		}
		asking = { id, name, extra };
	}

	function answer(choice: 'fresh' | 'keep') {
		const switching = asking;
		asking = null;
		if (!switching || !setDocumentFields) return;
		const { id, name, extra } = switching;
		if (choice === 'keep') return setDocumentFields({ [field.name]: id, ...extra });
		const before = {
			[field.name]: value,
			look: documentData?.look,
			headerLook: documentData?.headerLook,
			footerLook: documentData?.footerLook,
			shuffleSeed: documentData?.shuffleSeed
		};
		setDocumentFields({ [field.name]: id, ...extra, look: {}, headerLook: {}, footerLook: {} });
		toast(`Switched to ${name}, without your changes`, {
			action: { label: 'Undo', onClick: () => setDocumentFields(before) }
		});
	}

	/** A new random look: a fresh number, never the one showing. */
	function roll() {
		let next = seed;
		while (next === seed) next = 1 + Math.floor(Math.random() * 9999);
		// Already on a random look: just roll, no need to ask again.
		if (chosen === SHUFFLE && setDocumentFields) return setDocumentFields({ shuffleSeed: next });
		void pick(SHUFFLE, 'a random look', { shuffleSeed: next });
	}
</script>

<div class="styles" role="radiogroup" aria-label={field.title ?? 'Style'}>
	{#each choices as choice (choice.id)}
		<button
			type="button"
			role="radio"
			aria-checked={choice.id === chosen}
			class="style"
			disabled={readonly}
			onclick={() => pick(choice.id, choice.name)}
		>
			<LookCard look={choice.look} title={siteName} selected={choice.id === chosen} />
			<span class="name">{choice.name}</span>
		</button>
	{/each}
	{#if randomLook}
		<div class="style" role="radio" aria-checked="true" aria-label="Random look">
			<LookCard look={randomLook} title={siteName} selected />
			<span class="name">Random look</span>
		</div>
	{/if}
</div>
<button type="button" class="roll" disabled={readonly} onclick={roll}>
	🎲 {randomLook ? 'Roll again' : 'Try a random look'}
</button>
{#if handSet > 0}
	<p class="note">
		{handSet}
		{handSet === 1 ? 'setting is' : 'settings are'} changed under Fine-tune and stay{handSet === 1
			? 's'
			: ''} on top of the style.
	</p>
{/if}

<!-- Esc, a click outside and Cancel all leave everything as it was. -->
<AlertDialog.Root open={asking !== null} onOpenChange={(open) => !open && (asking = null)}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Switch to {asking?.name}?</AlertDialog.Title>
			<AlertDialog.Description>
				You’ve changed {handSet}
				{handSet === 1 ? 'setting' : 'settings'} under Fine-tune. They stay on top of any style, so with
				them kept, most of {asking?.name} won’t show. Start fresh to see all of it.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<Button variant="outline" onclick={() => answer('keep')}>Switch, keep my changes</Button>
			<AlertDialog.Action onclick={() => answer('fresh')}>Start fresh</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<style>
	.styles {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
		gap: 0.75rem;
	}
	.style {
		display: grid;
		gap: 0.375rem;
		padding: 0;
		border: 0;
		background: none;
		text-align: left;
		cursor: pointer;
		font: inherit;
		color: inherit;
	}
	.style:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.style:focus-visible {
		outline: 2px solid var(--ring, currentColor);
		outline-offset: 3px;
		border-radius: 0.5rem;
	}
	.name {
		font-size: 0.8125rem;
		font-weight: 500;
	}
	.roll {
		margin-top: 0.75rem;
		padding: 0.375rem 0.75rem;
		border: 1px solid var(--border, #e4e4e7);
		border-radius: 0.375rem;
		background: none;
		font: inherit;
		font-size: 0.8125rem;
		color: inherit;
		cursor: pointer;
	}
	.roll:hover {
		background: var(--muted, #f4f4f5);
	}
	.roll:disabled {
		cursor: default;
		opacity: 0.6;
	}
	.note {
		margin-top: 0.5rem;
		font-size: 0.8125rem;
		color: var(--muted-foreground, #71717a);
	}
</style>
