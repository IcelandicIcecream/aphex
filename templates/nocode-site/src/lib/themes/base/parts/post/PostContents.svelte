<script lang="ts">
	import { useSite } from '$lib/site/context';
	import type { PostHeading } from '$lib/site/posts';

	/**
	 * A long post's contents: its headings, linked, with the one being read marked
	 * as the reader scrolls. Beside the text on a wide screen (PostView), folded
	 * above it on a narrow one.
	 */
	let { headings }: { headings: PostHeading[] } = $props();
	const site = useSite();
	let current = $state('');

	$effect(() => {
		const targets = headings
			.map((h) => document.getElementById(h.id))
			.filter((el): el is HTMLElement => !!el);
		if (!targets.length) return;
		// The heading most recently scrolled past the top third of the screen.
		const update = () => {
			const line = innerHeight * 0.3;
			let at = targets[0].id;
			for (const el of targets) if (el.getBoundingClientRect().top <= line) at = el.id;
			current = at;
		};
		update();
		addEventListener('scroll', update, { passive: true });
		addEventListener('resize', update);
		return () => {
			removeEventListener('scroll', update);
			removeEventListener('resize', update);
		};
	});
</script>

{#snippet list()}
	<ol>
		{#each headings as heading (heading.id)}
			<li class="level-{heading.level}">
				<a href="#{heading.id}" aria-current={current === heading.id ? 'location' : undefined}
					>{heading.text}</a
				>
			</li>
		{/each}
	</ol>
{/snippet}

<nav class="contents" aria-label={site.t('contents')}>
	<p class="label s-eyebrow">{site.t('contents')}</p>
	{@render list()}
</nav>
<details class="contents-folded">
	<summary class="s-eyebrow">{site.t('contents')}</summary>
	{@render list()}
</details>

<style>
	.contents {
		position: sticky;
		top: calc(var(--header-height, 5rem) + 1.5rem);
		display: grid;
		gap: 0.9rem;
		max-height: calc(100vh - var(--header-height, 5rem) - 3rem);
		overflow-y: auto;
	}
	.label {
		margin: 0;
	}
	ol {
		display: grid;
		gap: 0.15rem;
		margin: 0;
		padding: 0;
		list-style: none;
		border-left: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	a {
		display: block;
		margin-left: -1px;
		padding: 0.35rem 0 0.35rem 0.9rem;
		border-left: 2px solid transparent;
		color: var(--muted);
		font-size: var(--step--1);
		line-height: 1.35;
		text-decoration: none;
		transition:
			color 150ms var(--ease),
			border-color 150ms var(--ease);
	}
	.level-3 a {
		padding-left: 1.7rem;
	}
	a:hover {
		color: var(--ink);
	}
	a[aria-current] {
		border-left-color: var(--accent);
		color: var(--ink);
		font-weight: 600;
	}
	.contents-folded {
		display: none;
		padding: 0.9rem 1.1rem;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: var(--radius);
	}
	.contents-folded summary {
		margin: 0;
		cursor: pointer;
	}
	.contents-folded ol {
		margin-top: 0.75rem;
	}
	@media (max-width: 1180px) {
		.contents {
			display: none;
		}
		.contents-folded {
			display: block;
		}
	}
</style>
