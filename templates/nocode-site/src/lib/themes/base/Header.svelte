<script lang="ts">
	import { Image } from '@aphexcms/cms-core/image';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import { useSite } from '$lib/site/context';
	import Links from './parts/Links.svelte';
	import { useEdit } from '$lib/site/edit';
	import { hasImage } from '$lib/site/images';
	import { BLOG_KEY } from '$lib/site/resolve';
	import type { NavPost } from '$lib/site/types';
	import { stegaClean } from '@aphexcms/visual-editing';

	/** `false` when a theme draws the announcement itself (Party's ticker). */
	let { announcement = true }: { announcement?: boolean } = $props();
	const site = useSite();
	const settings = $derived(site.settings);
	// A link whose page has gone (deleted, or its feature switched off) leaves the
	// menu; a dropdown stays while it has links of its own.
	const nav = $derived(
		(settings.navItems ?? [])
			.map((item) => ({
				...item,
				children: item.children?.filter((child) =>
					child._type === 'navHeading'
						? !!child.label?.trim()
						: child._label && (child._href || child.linkType !== 'page')
				)
			}))
			.filter(
				(item) =>
					item._label &&
					(item._href ||
						item.linkType !== 'page' ||
						item.children?.some((child) => child._type !== 'navHeading'))
			)
	);
	let open = $state(false);

	/**
	 * When you scroll (look.headerScroll, data-header-scroll on the site's root):
	 * stays on top (sticky), scrolls away with the page (static), or comes back:
	 * tucked up while reading down, back on any scroll up. It never tucks while
	 * its menu or a dropdown is open or it holds the keyboard's focus. The mode is
	 * read on each scroll, so the editor's preview follows a change at once.
	 */
	let header = $state<HTMLElement>();
	let tucked = $state(false);
	$effect(() => {
		const node = header;
		if (!node) return;
		const root = node.closest<HTMLElement>('.aphex-site');
		let last = window.scrollY;
		const onScroll = () => {
			const y = window.scrollY;
			const busy = open || node.matches(':focus-within') || !!node.querySelector('details[open]');
			if (root?.dataset.headerScroll !== 'hide' || busy || y < node.offsetHeight) tucked = false;
			else if (y > last + 6) tucked = true;
			else if (y < last - 6) tucked = false;
			last = y;
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	});
	// The header is the site settings': in a page's preview, a click opens them there.
	const edit = useEdit();
	const stored = (item: (typeof nav)[number]) => (settings.navItems ?? []).indexOf(item);
	// The brand's header: on the inverse colour (a tone, like a section's), or
	// with the logo centred above the menu (site.css's data-header on the root).
	const inverse = $derived(site.look.header === 'inverse');
	const logo = $derived(
		inverse && settings.logoInverse?.asset?.url ? settings.logoInverse : settings.logo
	);

	/**
	 * How the menu opens (look.menu): `bar`, links across the header and a panel
	 * under it on phones; `fullscreen`, the same but phones get the full-screen
	 * menu; `button`, a Menu button at every size and the full-screen menu.
	 */
	const menu = $derived(site.look.menu ?? 'bar');
	const sheetTone = $derived(site.look.menuColour ?? 'page');
	const sheetLogo = $derived(
		sheetTone === 'inverse' && settings.logoInverse?.asset?.url
			? settings.logoInverse
			: settings.logo
	);
	const hasMenu = $derived(nav.length > 0 || (settings.headerButtons?.length ?? 0) > 0);
	// The header's last button stays in the bar beside the Menu button, as a call to action.
	const lead = $derived(
		menu === 'button'
			? (settings.headerButtons ?? []).filter((l) => l.appearance !== 'link').slice(-1)
			: []
	);

	/**
	 * The page a menu link leads to is marked as the one you're on (look.navHover
	 * draws it as it draws the pointer). Home isn't: the logo is its link. In
	 * preview the address has a prefix, so the end of it is matched.
	 */
	function current(href: string | undefined): boolean {
		if (!href || href === '/' || !href.startsWith('/') || href.includes('#')) return false;
		const path = page.url.pathname.replace(/\/$/, '');
		const target = href.replace(/\/$/, '');
		return path === target || path.endsWith(target) || path.includes(`${target}/`);
	}

	/**
	 * A dropdown in the bar: opens when a mouse rests on it or on a click, closes
	 * when the mouse leaves, on Escape, on a click elsewhere, when another opens
	 * and when one of its links is followed (the mouse is still on it then).
	 * Still a <details>, so it opens without script too.
	 */
	function dropdown(node: HTMLDetailsElement) {
		const mouse = matchMedia('(hover: hover) and (pointer: fine)');
		let timer: ReturnType<typeof setTimeout> | undefined;
		const set = (open: boolean) => {
			clearTimeout(timer);
			timer = setTimeout(() => (node.open = open), open ? 60 : 180);
		};
		const enter = () => mouse.matches && !node.closest('.big') && set(true);
		const leave = () => mouse.matches && !node.closest('.big') && set(false);
		const outside = (event: PointerEvent) => {
			if (node.open && !node.closest('.big') && !node.contains(event.target as Node))
				node.open = false;
		};
		const key = (event: KeyboardEvent) => {
			if (event.key === 'Escape' && node.open) {
				node.open = false;
				node.querySelector('summary')?.focus();
			}
		};
		const follow = (event: MouseEvent) => {
			if (node.closest('.big') || !(event.target as Element).closest('.menu a')) return;
			clearTimeout(timer);
			node.open = false;
		};
		const toggle = () => {
			if (!node.open || node.closest('.big')) return;
			for (const other of document.querySelectorAll<HTMLDetailsElement>('.nav details.drop[open]'))
				if (other !== node) other.open = false;
		};
		node.addEventListener('pointerenter', enter);
		node.addEventListener('pointerleave', leave);
		node.addEventListener('toggle', toggle);
		node.addEventListener('click', follow);
		document.addEventListener('pointerdown', outside);
		document.addEventListener('keydown', key);
		return {
			destroy() {
				clearTimeout(timer);
				node.removeEventListener('pointerenter', enter);
				node.removeEventListener('pointerleave', leave);
				node.removeEventListener('toggle', toggle);
				node.removeEventListener('click', follow);
				document.removeEventListener('pointerdown', outside);
				document.removeEventListener('keydown', key);
			}
		};
	}

	/**
	 * A dropdown in the bar, as look.dropdown has it: a small card, or a panel
	 * across the page in big words or in photo cards. Photos with no photo to
	 * show are big words instead: an empty frame reads as unfinished.
	 */
	const dropdownLook = $derived(site.look.dropdown ?? 'panel');
	function dropStyle(children: { image?: unknown }[]): 'panel' | 'mega' | 'cards' {
		if (dropdownLook === 'cards')
			return children.some((child) => hasImage(child.image as never)) ? 'cards' : 'mega';
		return dropdownLook === 'mega' ? 'mega' : 'panel';
	}

	type DropRow = NonNullable<NonNullable<(typeof nav)[number]['children']>[number]>;
	type DropChild = Exclude<DropRow, { _type: 'navHeading' }>;
	/** What a dropdown link draws: one of its own, or a post beside them. */
	type DropLinkData = Pick<DropChild, '_href' | '_label' | 'newTab' | 'description' | 'image'>;

	const isHeading = (row: DropRow): row is Extract<DropRow, { _type: 'navHeading' }> =>
		row._type === 'navHeading';

	/**
	 * A dropdown's links in columns: each column heading starts one, and links before
	 * the first heading are a column of their own. `at` is the heading's row, for
	 * click-to-edit (-1 for the first, headless one). A heading with no links under it
	 * is left out: an empty column reads as unfinished.
	 */
	/** A dropdown's links, with their rows (for click-to-edit), headings left out. */
	function linksOf(rows: DropRow[]): { child: DropChild; c: number }[] {
		return rows.flatMap((row, c) => (!isHeading(row) && row._href ? [{ child: row, c }] : []));
	}

	function columnsOf(rows: DropRow[]) {
		type Column = { heading?: string; at: number; links: { child: DropChild; c: number }[] };
		const columns: Column[] = [];
		let column: Column = { at: -1, links: [] };
		rows.forEach((row, c) => {
			if (isHeading(row)) {
				if (column.links.length) columns.push(column);
				column = { heading: row.label ?? undefined, at: c, links: [] };
			} else if (row._href) {
				column.links.push({ child: row, c });
			}
		});
		if (column.links.length) columns.push(column);
		return columns;
	}

	// The newest posts, for a dropdown set to show them beside its links (`beside`).
	const latestPosts = $derived(site.latestPosts ?? []);
	const showsPosts = (item: (typeof nav)[number]) => stegaClean(item.beside ?? 'none') === 'posts';
	const blogTitle = $derived(site.pages[BLOG_KEY]?.title ?? 'Blog');
	const postLink = (post: NavPost): DropLinkData => ({
		_href: post.href,
		_label: post.title,
		image: (post.image ?? undefined) as DropLinkData['image']
	});

	let burger = $state<HTMLButtonElement>();
	let close = $state<HTMLButtonElement>();

	// Close the menu on navigation (including #anchor jumps).
	$effect(() => {
		void page.url.href;
		open = false;
	});

	// The full-screen menu holds the page still and takes focus; closing hands it back.
	$effect(() => {
		if (menu === 'bar' || !open) return;
		const root = document.documentElement;
		const before = root.style.overflow;
		root.style.overflow = 'hidden';
		void tick().then(() => close?.focus());
		const onKey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				open = false;
				burger?.focus();
			}
		};
		window.addEventListener('keydown', onKey);
		return () => {
			root.style.overflow = before;
			window.removeEventListener('keydown', onKey);
		};
	});
</script>

{#snippet brand(image: typeof logo, priority: boolean)}
	<a
		href="/"
		class="brand"
		{...edit.settings(
			image?.asset?.url ? (image === settings.logo ? 'logo' : 'logoInverse') : 'name'
		)}
	>
		{#if image?.asset?.url}
			<Image value={image} alt={settings.name ?? ''} sizes="16rem" {priority} />
		{:else}
			<span class="wordmark">{settings.name}</span>
		{/if}
	</a>
{/snippet}

{#snippet dropLink(child: DropLinkData, photo: boolean, arrow = false, thumb = false)}
	<a
		href={child._href}
		target={child.newTab ? '_blank' : undefined}
		aria-current={current(child._href) ? 'page' : undefined}
		class:thumbed={thumb && hasImage(child.image)}
	>
		{#if photo}<span class="menu-photo"
				><Image value={child.image} alt="" sizes="(max-width: 1200px) 30vw, 24rem" /></span
			>{/if}
		{#if thumb && hasImage(child.image)}<span class="menu-thumb"
				><Image value={child.image} alt="" sizes="8rem" /></span
			>{/if}
		<strong>{child._label}</strong>
		{#if child.description}<span class="s-muted s-small">{child.description}</span>{/if}
		{#if arrow}<span class="go" aria-hidden="true">→</span>{/if}
	</a>
{/snippet}

{#snippet items(big: boolean, bar = false)}
	<ul>
		{#each nav as item, i (item._key ?? i)}
			<li class="nav-item" {...edit.settings('navItems', `[${stored(item)}]`)}>
				{#if item.children?.length}
					{@const links = linksOf(item.children).map(({ child }) => child)}
					{@const here = links.some((child) => current(child._href))}
					{@const posts = showsPosts(item) ? latestPosts : []}
					{@const columns = columnsOf(item.children)}
					{@const style = bar ? (posts.length ? 'cards' : dropStyle(links)) : 'panel'}
					<details class="drop" use:dropdown>
						<summary class:here>
							<span class="label">{item._label}</span>
							{#if big}<span aria-hidden="true" class="plus"></span>{:else}<span
									aria-hidden="true"
									class="caret"
								></span>{/if}
						</summary>
						<ul
							class="menu menu--{style}"
							class:rich={links.some((child) => child.description)}
							class:wide={style === 'panel' &&
								links.filter((child) => child.description).length > 3}
							class:cols={columns.length > 1 || posts.length > 0}
							style:--cols={columns.length}
						>
							{#if posts.length}
								<!-- Latest posts: the links in their columns at the side, the newest posts as cards beside them. -->
								<li class="menu-lists">
									{#each columns as column, k (column.at)}
										<div
											class="menu-list"
											{...column.at >= 0
												? edit.settings('navItems', `[${stored(item)}].children[${column.at}]`)
												: {}}
										>
											<p class="menu-head" aria-hidden="true">
												{column.heading ?? (k === 0 ? item._label : '')}
											</p>
											<ul>
												{#each column.links as { child, c } (child._key ?? c)}
													<li {...edit.settings('navItems', `[${stored(item)}].children[${c}]`)}>
														{@render dropLink(child, false)}
													</li>
												{/each}
											</ul>
										</div>
									{/each}
								</li>
								<li
									class="menu-cards menu-posts"
									{...edit.settings('navItems', `[${stored(item)}]`)}
								>
									<p class="menu-head" aria-hidden="true">{blogTitle}</p>
									<ul>
										{#each posts as post (post.id)}
											<!-- A card in the bar; on phones, a thumbnail beside the title. -->
											<li>{@render dropLink(postLink(post), bar, false, !bar)}</li>
										{/each}
									</ul>
								</li>
							{:else if columns.length > 1 && style !== 'cards'}
								<!-- Column headings: each starts a column, its links under it. -->
								{#each columns as column, k (column.at)}
									<li class="menu-col">
										{#if column.heading || (style === 'mega' && k === 0)}
											<p
												class="menu-head"
												{...column.at >= 0
													? edit.settings('navItems', `[${stored(item)}].children[${column.at}]`)
													: {}}
											>
												{column.heading ?? item._label}
											</p>
										{/if}
										<ul>
											{#each column.links as { child, c } (child._key ?? c)}
												<li {...edit.settings('navItems', `[${stored(item)}].children[${c}]`)}>
													{@render dropLink(
														child,
														false,
														style === 'mega',
														!bar && dropdownLook === 'cards'
													)}
												</li>
											{/each}
										</ul>
									</li>
								{/each}
							{:else if style === 'cards'}
								{@const plain = linksOf(item.children).filter(
									({ child }) => !hasImage(child.image)
								)}
								{@const photos = linksOf(item.children).filter(({ child }) =>
									hasImage(child.image)
								)}
								<!-- Photos: the links without a photo as a ruled list at the side, those with one as cards beside it. -->
								{#if plain.length}
									<li class="menu-list">
										<p class="menu-head" aria-hidden="true">{item._label}</p>
										<ul>
											{#each plain as { child, c } (child._key ?? c)}
												<li {...edit.settings('navItems', `[${stored(item)}].children[${c}]`)}>
													{@render dropLink(child, false)}
												</li>
											{/each}
										</ul>
									</li>
								{/if}
								<li class="menu-cards">
									{#if !plain.length}<p class="menu-head" aria-hidden="true">{item._label}</p>{/if}
									<ul>
										{#each photos as { child, c } (child._key ?? c)}
											<li {...edit.settings('navItems', `[${stored(item)}].children[${c}]`)}>
												{@render dropLink(child, true)}
											</li>
										{/each}
									</ul>
								</li>
							{:else}
								{#if style === 'mega'}<li class="menu-head" aria-hidden="true">
										{item._label}
									</li>{/if}
								{#each linksOf(item.children) as { child, c } (child._key ?? c)}
									<li {...edit.settings('navItems', `[${stored(item)}].children[${c}]`)}>
										{@render dropLink(
											child,
											false,
											style === 'mega',
											!bar && dropdownLook === 'cards'
										)}
									</li>
								{/each}
							{/if}
						</ul>
					</details>
				{:else if item._href}
					<a
						href={item._href}
						target={item.newTab ? '_blank' : undefined}
						aria-current={current(item._href) ? 'page' : undefined}
						><span class="label">{item._label}</span></a
					>
				{/if}
			</li>
		{/each}
	</ul>
{/snippet}

{#if announcement && settings.announcement?.text}
	{@const href = settings.announcement.link?._href}
	<div class="announce" {...edit.settings('announcement', 'text')}>
		<svelte:element this={href ? 'a' : 'p'} {href} class="s-container announce-inner">
			{settings.announcement.text}
			{#if href}<span aria-hidden="true">→</span>{/if}
		</svelte:element>
	</div>
{/if}

<header
	class="header"
	class:open
	class:tucked
	bind:this={header}
	data-menu={menu}
	class:s-tone={inverse}
	data-tone={inverse ? 'inverse' : undefined}
>
	<div class="s-container bar">
		{@render brand(logo, true)}

		{#if nav.length > 0 && menu !== 'button'}
			<nav class="nav" aria-label={site.t('menu')}>
				{@render items(false, true)}
			</nav>
		{/if}

		{#if menu !== 'button'}
			<div class="actions">
				<Links
					links={settings.headerButtons}
					small
					edit={(l) => edit.settings('headerButtons', `[${l}]`)}
				/>
			</div>
		{:else if lead.length}
			<div class="actions lead">
				<Links
					links={lead}
					small
					edit={() =>
						edit.settings('headerButtons', `[${(settings.headerButtons ?? []).indexOf(lead[0])}]`)}
				/>
			</div>
		{/if}

		{#if hasMenu}
			<button
				bind:this={burger}
				type="button"
				class="burger"
				aria-expanded={open}
				aria-controls={menu === 'bar' ? 'site-menu-panel' : 'site-menu-sheet'}
				aria-label={open ? site.t('close') : site.t('menu')}
				onclick={() => (open = !open)}
			>
				<span class="lines" aria-hidden="true"><span></span><span></span><span></span></span>
			</button>
		{/if}
	</div>

	{#if menu === 'bar' && hasMenu}
		<!-- Phones: the menu drops down under the bar. -->
		<div class="panel" id="site-menu-panel" hidden={!open}>
			<div class="s-container">
				{#if nav.length > 0}<nav aria-label={site.t('menu')}>{@render items(false)}</nav>{/if}
				<Links
					links={settings.headerButtons}
					edit={(l) => edit.settings('headerButtons', `[${l}]`)}
				/>
			</div>
		</div>
	{/if}
</header>

{#if menu !== 'bar' && hasMenu}
	<!-- The full-screen menu: big links between rules, as a studio site has it. -->
	<div
		class="sheet s-tone"
		data-tone={sheetTone}
		data-menu={menu}
		id="site-menu-sheet"
		class:open
		aria-hidden={!open}
		inert={!open}
	>
		<div class="s-container bar">
			{@render brand(sheetLogo, false)}
			<div class="actions lead">
				{#if lead.length}<Links links={lead} small />{/if}
			</div>
			<button
				bind:this={close}
				type="button"
				class="burger shut"
				aria-label={site.t('close')}
				onclick={() => {
					open = false;
					burger?.focus();
				}}
			>
				<span class="lines" aria-hidden="true"><span></span><span></span></span>
			</button>
		</div>
		<div class="s-container sheet-body">
			{#if nav.length > 0}<nav class="big" aria-label={site.t('menu')}>
					{@render items(true)}
				</nav>{/if}
			<Links class="sheet-links" links={settings.headerButtons} />
		</div>
	</div>
{/if}

<style>
	.announce {
		background: var(--ink);
		color: var(--bg);
		font-size: var(--step--1);
		font-weight: 600;
		text-align: center;
	}
	.announce-inner {
		display: block;
		padding: 0.6rem 0;
		text-decoration: none;
	}
	.header {
		position: sticky;
		top: 0;
		z-index: 50;
		background: color-mix(in srgb, var(--bg) 86%, transparent);
		backdrop-filter: saturate(1.6) blur(14px);
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 1.5rem;
		min-height: 4.25rem;
	}
	.brand {
		display: inline-flex;
		margin-inline-end: auto;
		align-items: center;
		min-width: 0;
		text-decoration: none;
		flex: none;
	}
	.brand :global(img) {
		/* A height, not a max-height: an SVG logo without its own size would otherwise be 0 wide. */
		height: var(--logo-height, 2.4rem);
		width: auto;
		max-width: 14rem;
		object-fit: contain;
	}
	.wordmark {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight, 600);
		/* off-scale: the name stands in for the logo, so it follows the logo size */
		font-size: calc(var(--logo-height, 2.4rem) * 0.55);
		letter-spacing: var(--heading-tracking);
		text-transform: var(--heading-transform);
	}
	.nav {
		flex: 1;
	}
	.brand:has(+ .nav) {
		margin-inline-end: 0;
	}
	.nav > ul {
		display: flex;
		align-items: center;
		gap: clamp(0.5rem, 1.6vw, 1.5rem);
		justify-content: center;
	}
	/*
	 * A menu link is its word: the mark that answers the pointer (look.navHover,
	 * data-nav-hover on the root) is drawn from the word's own box, never a padded
	 * block bigger than it. The padding keeps the hit area; the mark ignores it.
	 */
	.nav a,
	.nav summary {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.6rem 0.15rem;
		font-weight: 550;
		font-size: var(--step-0);
		line-height: 1.2;
		text-decoration: none;
		color: var(--muted);
		cursor: var(--cursor, pointer);
		list-style: none;
		transition: color 0.18s ease;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary {
		list-style: none;
	}
	.label {
		position: relative;
	}
	.nav a:hover,
	.nav summary:hover,
	.nav details[open] > summary,
	.nav [aria-current='page'],
	.nav summary.here {
		color: var(--ink);
	}

	/* A line under the word, drawn from the left. */
	.nav > ul > li > a .label::after,
	.nav summary .label::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		bottom: -0.3rem;
		height: 1.5px;
		background: currentColor;
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 0.3s var(--ease, ease);
	}
	.nav > ul > li > a:hover .label::after,
	.nav > ul > li > a[aria-current='page'] .label::after,
	.nav summary:hover .label::after,
	.nav details[open] > summary .label::after,
	.nav summary.here .label::after {
		transform: scaleX(1);
	}

	/* A pill hugging the word: lightly tinted, the page you're on in the accent. */
	:global(.aphex-site[data-nav-hover='pill']) .nav > ul > li > a,
	:global(.aphex-site[data-nav-hover='pill']) .nav summary {
		padding: 0.4rem 0.8rem;
		border-radius: 999px;
		transition:
			color 0.18s ease,
			background-color 0.18s ease;
	}
	:global(.aphex-site[data-nav-hover='pill']) .nav > ul {
		gap: 0.15rem;
	}
	:global(.aphex-site[data-nav-hover='pill']) .nav .label::after {
		display: none;
	}
	:global(.aphex-site[data-nav-hover='pill']) .nav > ul > li > a:hover,
	:global(.aphex-site[data-nav-hover='pill']) .nav summary:hover,
	:global(.aphex-site[data-nav-hover='pill']) .nav details[open] > summary {
		background: color-mix(in srgb, var(--ink) 7%, transparent);
	}
	:global(.aphex-site[data-nav-hover='pill']) .nav > ul > li > a[aria-current='page'],
	:global(.aphex-site[data-nav-hover='pill']) .nav summary.here {
		background: var(--accent);
		color: var(--on-accent);
	}

	/* A marker: the accent swept in behind the lower half of the word. */
	:global(.aphex-site[data-nav-hover='highlight']) .nav .label {
		isolation: isolate;
	}
	:global(.aphex-site[data-nav-hover='highlight']) .nav .label::after {
		left: -0.2em;
		right: -0.2em;
		bottom: 0.18em;
		height: 0.42em;
		z-index: -1;
		background: color-mix(in srgb, var(--accent) 38%, transparent);
	}

	/* A dot under the word; the page you're on keeps it. */
	:global(.aphex-site[data-nav-hover='dot']) .nav .label::after {
		left: 50%;
		right: auto;
		bottom: -0.6rem;
		width: 0.32rem;
		height: 0.32rem;
		margin-left: -0.16rem;
		border-radius: 50%;
		background: var(--accent);
		transform: scale(0);
		transform-origin: center;
	}
	:global(.aphex-site[data-nav-hover='dot']) .nav > ul > li > a:hover .label::after,
	:global(.aphex-site[data-nav-hover='dot']) .nav > ul > li > a[aria-current='page'] .label::after,
	:global(.aphex-site[data-nav-hover='dot']) .nav summary:hover .label::after,
	:global(.aphex-site[data-nav-hover='dot']) .nav details[open] > summary .label::after,
	:global(.aphex-site[data-nav-hover='dot']) .nav summary.here .label::after {
		transform: scale(1);
	}

	.drop {
		position: relative;
	}
	/* A small chevron that turns over while the dropdown is open. */
	.caret {
		width: 0.4rem;
		height: 0.4rem;
		margin-top: -0.2rem;
		border-right: 1.5px solid currentColor;
		border-bottom: 1.5px solid currentColor;
		rotate: 45deg;
		opacity: 0.7;
		transition:
			rotate 0.2s ease,
			margin 0.2s ease;
	}
	details[open] > summary .caret {
		rotate: 225deg;
		margin-top: 0.2rem;
	}
	/* The dropdown: under its link, from the link's left edge, settling into place. */
	.nav .menu {
		position: absolute;
		top: calc(100% + 0.4rem);
		left: -0.75rem;
		z-index: 2;
		min-width: 12rem;
		padding: 0.4rem;
		display: grid;
		gap: 0.1rem;
		background: var(--raised, var(--bg));
		color: var(--ink);
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: min(var(--radius, 0.75rem), 1rem);
		box-shadow: 0 18px 40px -18px rgb(0 0 0 / 0.28);
		animation: drop-in 0.18s var(--ease, ease) both;
	}
	/* The gap between the link and its dropdown still counts as over it. */
	.nav .menu::before {
		content: '';
		position: absolute;
		inset: -0.7rem 0 auto;
		height: 0.7rem;
	}
	.nav .menu.rich {
		min-width: 20rem;
		padding: 0.5rem;
	}
	.nav .menu.wide {
		grid-template-columns: repeat(2, minmax(15rem, 1fr));
		min-width: 34rem;
	}
	/* Column headings: a column each, side by side, its links under its heading. */
	.menu-col,
	.menu-col > ul {
		display: grid;
		align-content: start;
		gap: 0.1rem;
	}
	.nav .menu--panel.cols {
		grid-template-columns: repeat(var(--cols), minmax(11rem, 1fr));
		gap: 0 0.75rem;
		min-width: min(calc(var(--cols) * 13rem), 90vw);
		padding: 0.9rem 0.5rem 0.6rem;
	}
	.nav .menu--panel.cols .menu-head {
		margin: 0 0 0.35rem;
		padding-inline: 0.75rem;
	}
	.nav .menu--mega.cols {
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
	}
	.nav .menu--mega.cols .menu-col > ul {
		gap: 0;
	}
	/* Latest posts: the link columns at the side, the posts as cards beside them. */
	.nav .menu.menu--cards:has(.menu-lists) {
		grid-template-columns: auto minmax(0, 1fr);
	}
	.menu-lists {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(10rem, 13rem));
		gap: 0 calc(2rem * var(--space));
		align-content: start;
	}
	.nav .menu a {
		display: grid;
		gap: 0.15rem;
		width: 100%;
		padding: 0.55rem 0.75rem;
		border-radius: max(calc(min(var(--radius, 0.75rem), 1rem) - 0.4rem), 0.25rem);
		color: var(--ink);
		transition: background-color 0.15s ease;
	}
	.nav .menu a strong {
		font-weight: 600;
	}
	.nav .menu a .s-muted {
		line-height: 1.4;
	}
	.nav .menu a:hover,
	.nav .menu a:focus-visible,
	.nav .menu a[aria-current='page'] {
		background: color-mix(in srgb, var(--ink) 6%, transparent);
	}
	.nav .menu a[aria-current='page'] strong {
		color: var(--accent-text, var(--accent));
	}
	/*
	 * Big words and Photos (look.dropdown): the dropdown leaves its item and spans
	 * the header, under the whole bar, its contents on the page's own edges. The
	 * item's name heads it at the left, as a label.
	 */
	.nav .drop:has(> .menu--mega),
	.nav .drop:has(> .menu--cards) {
		position: static;
	}
	.nav .menu.menu--mega,
	.nav .menu.menu--cards {
		top: 100%;
		left: 0;
		right: 0;
		min-width: 0;
		gap: 0 calc(3rem * var(--space));
		padding: calc(2.25rem * var(--space))
			max(1.25rem, calc((100% - min(var(--container, 74rem), 100% - var(--gutter, 2.5rem))) / 2))
			calc(2.75rem * var(--space));
		background: var(--bg);
		border: 0;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: 0;
		box-shadow: 0 40px 60px -40px rgb(0 0 0 / 0.35);
	}
	.menu-head {
		grid-column: 1 / -1;
		margin-top: 0;
		margin-bottom: 0.75rem;
		font-family: var(--font-body);
		font-size: var(--step--2);
		font-weight: 600;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--muted);
	}
	.nav .menu--mega a,
	.nav .menu--cards a {
		border-radius: 0;
		padding: 0;
	}
	.nav .menu--mega a:hover,
	.nav .menu--mega a:focus-visible,
	.nav .menu--mega a[aria-current='page'],
	.nav .menu--cards a:hover,
	.nav .menu--cards a:focus-visible,
	.nav .menu--cards a[aria-current='page'] {
		background: none;
	}

	/* Big words: each link large on its own ruled line, an arrow coming in on the pointer. */
	.nav .menu.menu--mega {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.nav .menu--mega a {
		grid-template-columns: minmax(0, 1fr) auto;
		column-gap: 1.5rem;
		align-items: center;
		padding: 0.85rem 0;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.nav .menu--mega a strong {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight, 500);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-3);
		line-height: 1.08;
		transition: color 0.18s ease;
	}
	.nav .menu--mega a .s-muted {
		grid-column: 1;
	}
	.nav .menu--mega .go {
		grid-column: 2;
		grid-row: 1 / span 2;
		font-size: var(--step-1);
		opacity: 0;
		translate: -0.5rem 0;
		transition:
			opacity 0.2s ease,
			translate 0.25s var(--ease, ease);
	}
	.nav .menu--mega a:hover strong,
	.nav .menu--mega a[aria-current='page'] strong {
		color: var(--accent-text, var(--accent));
	}
	.nav .menu--mega a:hover .go,
	.nav .menu--mega a:focus-visible .go {
		opacity: 1;
		translate: 0 0;
	}

	/* Photos: a card for each link, its photograph first, zooming a little on the pointer. */
	.nav .menu.menu--cards {
		grid-template-columns: minmax(15rem, 1fr) minmax(0, 2.2fr);
		align-items: start;
	}
	.nav .menu--cards:not(:has(.menu-list)) {
		grid-template-columns: minmax(0, 1fr);
	}
	.menu-list,
	.menu-cards {
		display: grid;
		align-content: start;
	}
	.menu-list > ul {
		display: grid;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.menu-list a {
		padding: 0.8rem 0 !important;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.menu-list a strong {
		font-weight: 600;
	}
	.menu-list a:hover strong {
		color: var(--accent-text, var(--accent));
	}
	.menu--cards:has(.menu-list) .menu-cards {
		padding-left: calc(2.5rem * var(--space));
		border-left: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.menu-cards > ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 19rem));
		gap: calc(1.5rem * var(--space));
	}
	.menu-cards .menu-head,
	.menu-list .menu-head {
		margin: 0 0 1rem;
	}
	/* Under a floating header, the panel floats too: the bar's width, rounded, just below it. */
	:global(.aphex-site[data-header='floating']) .nav .menu.menu--mega,
	:global(.aphex-site[data-header='floating']) .nav .menu.menu--cards {
		/* The floating bar's blur makes it the panel's frame, so this is the bar's width. */
		top: calc(100% + 0.5rem);
		left: -1px;
		right: -1px;
		padding-inline: 1.75rem;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: min(var(--radius, 0.75rem), 1.25rem);
	}
	.nav .menu--cards a {
		align-content: start;
		gap: 0.3rem;
	}
	.menu-photo {
		display: block;
		aspect-ratio: 4 / 3;
		margin-bottom: 0.5rem;
		overflow: hidden;
		border-radius: min(var(--radius, 0.75rem), 1rem);
		background: var(--surface);
	}
	.menu-photo :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: scale 0.4s var(--ease, ease);
	}
	.nav .menu--cards a:hover .menu-photo :global(img) {
		scale: 1.04;
	}
	.nav .menu--cards a strong {
		font-size: var(--step-0);
	}
	.nav .menu--cards a:hover strong {
		color: var(--accent-text, var(--accent));
	}
	@media (prefers-reduced-motion: reduce) {
		.menu-photo :global(img),
		.nav .menu--mega .go {
			transition: none;
		}
	}
	/* Phones (the panel and the full-screen menu), with Photos: a wide thumbnail beside the link's name. */
	.menu a.thumbed {
		grid-template-columns: 6.5rem minmax(0, 1fr);
		column-gap: 1rem;
		align-items: center;
	}
	.thumbed > :not(.menu-thumb) {
		grid-column: 2;
	}
	.menu-thumb {
		grid-row: 1 / span 2;
		display: block;
		aspect-ratio: 16 / 9;
		overflow: hidden;
		border-radius: min(var(--radius, 0.5rem), 0.5rem);
		background: var(--surface);
	}
	.menu-thumb :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	@keyframes drop-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
	.actions {
		flex: none;
		margin-inline-start: auto;
	}
	.nav + .actions {
		margin-inline-start: 0;
	}

	/* The menu button: three lines, two when it closes. */
	.burger {
		display: none;
		flex: none;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		padding: 0;
		border: var(--border-width, 1px) var(--border-style, solid) currentColor;
		border-radius: var(--radius-button);
		background: transparent;
		color: inherit;
		cursor: var(--cursor, pointer);
		transition: background-color 0.15s;
	}
	.burger:hover {
		background: color-mix(in srgb, currentColor 8%, transparent);
	}
	.lines {
		position: relative;
		display: grid;
		gap: 4px;
		width: 1.05rem;
	}
	.lines span {
		display: block;
		height: 1.5px;
		border-radius: 2px;
		background: currentColor;
		transition:
			transform 0.25s ease,
			opacity 0.2s ease;
	}
	.shut .lines span {
		position: absolute;
		top: 50%;
		left: 0;
		right: 0;
	}
	.shut .lines span:first-child {
		transform: rotate(45deg);
	}
	.shut .lines span:last-child {
		transform: rotate(-45deg);
	}
	.header.open[data-menu='bar'] .lines span:nth-child(1) {
		transform: translateY(5.5px) rotate(45deg);
	}
	.header.open[data-menu='bar'] .lines span:nth-child(2) {
		opacity: 0;
	}
	.header.open[data-menu='bar'] .lines span:nth-child(3) {
		transform: translateY(-5.5px) rotate(-45deg);
	}

	/* Menu button at every size: logo, one button, the menu. */
	.header[data-menu='button'] .burger {
		display: grid;
	}
	.header[data-menu='button'] .lead {
		margin-inline-start: auto;
	}
	.header[data-menu='button'] .lead + .burger {
		margin-inline-start: -0.75rem;
	}
	.header[data-menu='button'] .bar > .brand + .burger {
		margin-inline-start: auto;
	}

	/* Phones: the panel under the bar. */
	.panel {
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	.panel[hidden],
	.panel {
		display: none;
	}
	.panel nav > ul {
		display: grid;
	}
	.panel nav a,
	.panel summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.85rem 0;
		border-bottom: var(--border-width, 1px) var(--border-style, solid) var(--line);
		font-size: var(--step-0);
		font-weight: 550;
		text-decoration: none;
		color: var(--ink);
		cursor: var(--cursor, pointer);
	}
	.panel .menu {
		display: grid;
		padding: 0 0 0 1rem;
	}
	/* Phones: columns and posts one under another, each under its small heading. */
	.panel .menu-lists,
	.panel .menu-posts > ul {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
	}
	.panel .menu-head {
		margin: 0.9rem 0 0.25rem;
	}
	.panel .menu a {
		display: grid;
		gap: 0.1rem;
	}
	.panel :global(.s-links) {
		padding: 1.25rem 0 1.5rem;
	}

	/* The full-screen menu. */
	.sheet {
		position: fixed;
		inset: 0;
		z-index: 60;
		display: flex;
		flex-direction: column;
		overflow-y: auto;
		overscroll-behavior: contain;
		background: var(--bg);
		color: var(--ink);
		visibility: hidden;
		opacity: 0;
		transition:
			opacity 0.25s ease,
			visibility 0s linear 0.25s;
	}
	.sheet.open {
		visibility: visible;
		opacity: 1;
		transition: opacity 0.25s ease;
	}
	.sheet .burger {
		display: grid;
	}
	.sheet .lead {
		margin-inline-start: auto;
	}
	.sheet .lead + .burger {
		margin-inline-start: -0.75rem;
	}
	.sheet-body {
		flex: 1;
		display: grid;
		align-content: center;
		gap: 2rem;
		padding-block: 2rem 3rem;
	}
	.big {
		width: 100%;
		max-width: 64rem;
		margin-inline: auto;
	}
	.big > ul {
		display: grid;
		border-top: 1px solid color-mix(in srgb, currentColor 55%, transparent);
	}
	.big .nav-item {
		border-bottom: 1px solid color-mix(in srgb, currentColor 55%, transparent);
	}
	.big .nav-item > a,
	.big summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding: clamp(0.6rem, 2vh, 1.4rem) 0;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight, 600);
		font-size: var(--step-5);
		line-height: 1.05;
		letter-spacing: min(var(--heading-tracking, -0.02em), -0.02em);
		text-transform: var(--heading-transform);
		text-decoration: none;
		color: inherit;
		cursor: var(--cursor, pointer);
		transition:
			transform 0.3s ease,
			opacity 0.2s;
	}
	.sheet.open .big .nav-item > a:hover,
	.sheet.open .big summary:hover {
		transform: translateX(0.35rem);
	}
	.plus {
		position: relative;
		flex: none;
		width: clamp(1.5rem, 3vw, 2.5rem);
		height: clamp(1.5rem, 3vw, 2.5rem);
	}
	.plus::before,
	.plus::after {
		content: '';
		position: absolute;
		top: 50%;
		left: 0;
		right: 0;
		height: 2px;
		background: currentColor;
		transition: transform 0.25s ease;
	}
	.plus::after {
		transform: rotate(90deg);
	}
	details[open] > summary .plus::after {
		transform: rotate(0deg);
	}
	.big .menu {
		display: grid;
		gap: 0.25rem;
		padding: 0 0 1.25rem;
	}
	.big .menu a {
		display: grid;
		gap: 0.1rem;
		padding: 0.35rem 0;
		font-size: var(--step-1);
		text-decoration: none;
		color: inherit;
	}
	.big .menu .s-muted {
		color: inherit;
		opacity: 0.75;
	}
	.sheet-body :global(.sheet-links) {
		width: 100%;
		max-width: 64rem;
		margin-inline: auto;
	}

	/* When you scroll (look.headerScroll): Scrolls away leaves it at the top; Comes back slides it up out of view while reading down. */
	:global(.aphex-site[data-header-scroll='static']) .header {
		position: relative;
	}
	:global(.aphex-site[data-header-scroll='hide']) .header {
		transition: translate 0.35s var(--ease, ease);
	}
	.header.tucked {
		translate: 0 calc(-100% - 1rem);
	}
	@media (prefers-reduced-motion: reduce) {
		:global(.aphex-site[data-header-scroll='hide']) .header {
			transition: none;
		}
	}

	/* Floating: the bar as a rounded panel off the page's edges, over what scrolls under it. */
	:global(.aphex-site[data-header='floating']) .header {
		top: 0.75rem;
		margin-top: 0.75rem;
		background: none;
		backdrop-filter: none;
		border-bottom: 0;
	}
	:global(.aphex-site[data-header='floating']) .header > .bar {
		width: min(var(--container, 74rem), 100% - 1.5rem);
		min-height: 3.75rem;
		padding-inline: 1.1rem 0.6rem;
		background: color-mix(in srgb, var(--bg) 88%, transparent);
		backdrop-filter: saturate(1.6) blur(14px);
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: min(var(--radius-button, 999px), 1.9rem);
		box-shadow: 0 10px 30px -18px rgb(0 0 0 / 0.35);
	}
	:global(.aphex-site[data-header='floating']) .header .panel {
		width: min(var(--container, 74rem), 100% - 1.5rem);
		margin: 0.5rem auto 0;
		border: var(--border-width, 1px) var(--border-style, solid) var(--line);
		border-radius: 1rem;
		background: var(--bg);
	}

	/* Split: the menu beside the logo, the buttons at the far end. */
	:global(.aphex-site[data-header='split']) .header .bar {
		gap: clamp(1.5rem, 3vw, 3rem);
	}
	:global(.aphex-site[data-header='split']) .header .nav > ul {
		justify-content: flex-start;
	}

	/* Logo centred on its own row, the menu centred under it, buttons at the end of the logo's row. */
	@media (min-width: 861px) {
		:global(.aphex-site[data-header='centered']) .header:not([data-menu='button']) .bar {
			display: grid;
			grid-template-columns: 1fr auto 1fr;
			row-gap: 0.25rem;
			padding-top: 1rem;
		}
		:global(.aphex-site[data-header='centered']) .header:not([data-menu='button']) .brand {
			grid-column: 2;
			grid-row: 1;
		}
		:global(.aphex-site[data-header='centered']) .header:not([data-menu='button']) .actions {
			grid-column: 3;
			grid-row: 1;
			justify-self: end;
		}
		:global(.aphex-site[data-header='centered']) .header:not([data-menu='button']) .nav {
			grid-column: 1 / -1;
			grid-row: 2;
		}
		/* The full-screen menu belongs to phones unless it's the Menu button's. */
		.sheet[data-menu='fullscreen'] {
			display: none;
		}
	}

	@media (max-width: 860px) {
		.bar {
			gap: 0.75rem;
			min-height: 4rem;
		}
		.brand :global(img) {
			height: min(var(--logo-height, 2.4rem), 2.4rem);
			max-width: 11rem;
		}
		.burger {
			display: grid;
			margin-inline-start: auto;
		}
		.header .nav,
		.header:not([data-menu='button']) .actions {
			display: none;
		}
		.header[data-menu='bar'].open .panel {
			display: block;
		}
	}

	/* A narrow phone keeps the Menu button and drops the bar's button: it's in the menu. */
	@media (max-width: 420px) {
		.header[data-menu='button'] .lead,
		.sheet .lead {
			display: none;
		}
		.header[data-menu='button'] .burger {
			margin-inline-start: auto;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sheet,
		.sheet.open,
		.lines span,
		.plus::after,
		.big .nav-item > a,
		.big summary {
			transition: none;
		}
	}
</style>
