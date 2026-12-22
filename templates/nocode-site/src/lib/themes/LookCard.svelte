<script lang="ts">
	import { fontStylesheet, lookFaces, stack } from './fonts';
	import { lookStyle, type Look } from './look';

	/**
	 * A small page in a look: header, heading, text, a button, its second ground.
	 * Drawn with the same tokens and CSS variables as a real site, so what a picker
	 * shows is what the site gets. Plain CSS, so it works in the admin too.
	 */
	let {
		look,
		name,
		title = 'Your site',
		selected = false
	}: { look: Look; name?: string; title?: string; selected?: boolean } = $props();

	const faces = $derived(lookFaces(look));
	const heading = $derived(stack(faces.heading));
	const fonts = $derived(fontStylesheet(look));
</script>

<svelte:head>
	{#if fonts}<link rel="stylesheet" href={fonts} />{/if}
</svelte:head>

<div
	class="look"
	class:selected
	style={lookStyle(look, { heading, body: stack(faces.body) })}
	data-pattern={look.pattern}
	data-buttons={look.buttons}
>
	<div class="bar">
		<span class="logo" style:font-family={heading}>{title}</span>
		<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
	</div>
	<div class="body">
		<p
			class="h"
			style:font-family={heading}
			style:font-weight={look.headingWeight}
			class:upper={look.headings === 'uppercase' || look.headings === 'wide'}
			class:tight={look.headings === 'tight'}
		>
			Open today
		</p>
		<p class="line"></p>
		<p class="line short"></p>
		<span class="btn">Book a table</span>
	</div>
	<div class="band"></div>
	{#if name}<span class="name">{name}</span>{/if}
</div>

<style>
	.look {
		position: relative;
		display: grid;
		grid-template-rows: auto 1fr auto;
		aspect-ratio: 4 / 3;
		overflow: hidden;
		border-radius: 12px;
		background: var(--bg);
		color: var(--ink);
		font-family: var(--font-body);
		box-shadow: 0 0 0 1px color-mix(in srgb, var(--ink) 14%, transparent);
		transition: box-shadow 150ms ease;
	}
	.look.selected {
		box-shadow: 0 0 0 2px var(--ink);
	}
	.look[data-pattern='dots'] {
		background-image: radial-gradient(
			color-mix(in srgb, var(--ink) 18%, transparent) 1px,
			transparent 1.4px
		);
		background-size: 10px 10px;
	}
	.look[data-pattern='grid'] {
		background-image:
			linear-gradient(color-mix(in srgb, var(--ink) 9%, transparent) 1px, transparent 1px),
			linear-gradient(90deg, color-mix(in srgb, var(--ink) 9%, transparent) 1px, transparent 1px);
		background-size: 12px 12px;
	}
	.bar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 7% 8% 0;
		font-size: 10px;
	}
	.logo {
		font-weight: 500;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		max-width: 70%;
	}
	.dots {
		display: flex;
		gap: 3px;
	}
	.dots i {
		width: 10px;
		height: 3px;
		border-radius: 2px;
		background: currentColor;
		opacity: 0.35;
	}
	.body {
		display: grid;
		align-content: center;
		gap: 6px;
		padding: 0 8%;
	}
	.h {
		margin: 0;
		font-size: clamp(15px, 2.2vw, 22px);
		font-weight: 500;
		line-height: 1;
		letter-spacing: -0.02em;
	}
	.h.tight {
		letter-spacing: -0.045em;
	}
	.h.upper {
		text-transform: uppercase;
		letter-spacing: 0;
	}
	.line {
		margin: 0;
		height: 5px;
		width: 85%;
		border-radius: 3px;
		background: color-mix(in srgb, var(--ink) 22%, transparent);
	}
	.line.short {
		width: 55%;
	}
	.btn {
		justify-self: start;
		margin-top: 4px;
		padding: 4px 9px;
		border-radius: var(--radius-button);
		background: var(--accent);
		color: var(--on-accent);
		font-size: 9px;
		font-weight: 500;
	}
	[data-buttons='tonal'] .btn {
		background: color-mix(in srgb, var(--accent) 16%, var(--bg));
		color: color-mix(in srgb, var(--accent) 75%, var(--ink));
	}
	[data-buttons='block'] .btn {
		border-radius: 2px;
		padding: 5px 11px;
	}
	.band {
		height: 18%;
		background: var(--surface);
	}
	.name {
		position: absolute;
		left: 6px;
		bottom: 6px;
		padding: 2px 7px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--ink) 85%, transparent);
		color: var(--bg);
		font:
			500 10px/1.5 system-ui,
			sans-serif;
	}
</style>
