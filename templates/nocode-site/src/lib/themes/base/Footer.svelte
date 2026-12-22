<script lang="ts">
	import { Image } from '@aphexcms/cms-core/image';
	import { useSite } from '$lib/site/context';
	import { safeHref } from '$lib/site/resolve';
	import { useEdit } from '$lib/site/edit';
	import { hasImage } from '$lib/site/images';
	import Links from './parts/Links.svelte';

	const site = useSite();
	const settings = $derived(site.settings);
	// A brand that alternates with its inverse colour, or puts its header on it, ends on it too.
	const inverse = $derived(
		site.look.footer === 'inverse' ||
			(site.look.footer !== 'surface' &&
				(site.look.rhythm === 'contrast' || site.look.header === 'inverse'))
	);
	const columns = $derived(settings.footerColumns ?? []);
	/** The closing line and its buttons, set large over the columns; with a photo, the footer sits on it. */
	const closing = $derived(settings.footerHeading?.trim() ? settings.footerHeading : '');
	const photo = $derived(hasImage(settings.footerImage) ? settings.footerImage : null);
	// The light logo on an inverse footer, when there is one; otherwise the logo, or the name.
	const logo = $derived(
		(inverse || photo) && settings.logoInverse?.asset?.url ? settings.logoInverse : settings.logo
	);
	const socials = $derived((settings.socials ?? []).filter((social) => safeHref(social.url)));
	// The footer is the site settings': in a page's preview, a click opens them there.
	const edit = useEdit();

	const SOCIAL_LABEL: Record<string, string> = {
		instagram: 'Instagram',
		facebook: 'Facebook',
		tiktok: 'TikTok',
		linkedin: 'LinkedIn',
		youtube: 'YouTube',
		x: 'X',
		whatsapp: 'WhatsApp',
		google: 'Google',
		other: 'Link'
	};
	// On unless the owner switched it off (Site settings → Footer). A site saved before
	// the switch existed has no value, which counts as on.
	const CREDIT_URL = 'https://getaphex.com';
	const credit = $derived(settings.showCredit !== false);
</script>

<footer
	class="footer"
	class:s-tone={inverse && !photo}
	class:on-photo={!!photo}
	data-tone={inverse && !photo ? 'inverse' : undefined}
>
	{#if photo}
		<div class="footer-photo" aria-hidden="true" {...edit.settings('footerImage')}>
			<Image value={photo} alt="" sizes="100vw" />
		</div>
	{/if}
	{#if closing}
		<div class="s-container closing">
			<p class="closing-line" {...edit.settings('footerHeading')}>{closing}</p>
			{#if settings.footerButtons?.length}
				<Links
					links={settings.footerButtons}
					edit={(l) => edit.settings('footerButtons', `[${l}]`)}
				/>
			{/if}
		</div>
	{/if}
	<div class="s-container top">
		<div class="about">
			{#if logo?.asset?.url}
				<a href="/" class="logo" {...edit.settings(logo === settings.logo ? 'logo' : 'logoInverse')}
					><Image value={logo} alt={settings.name ?? ''} sizes="12rem" /></a
				>
			{:else}
				<p class="name" {...edit.settings('name')}>{settings.name}</p>
			{/if}
			{#if settings.tagline}<p class="s-muted" {...edit.settings('tagline')}>
					{settings.tagline}
				</p>{/if}
			{#if settings.address || settings.phone}
				<address class="s-muted" {...edit.settings('address')}>
					{#if settings.address}<span class="addr">{settings.address}</span>{/if}
					{#if settings.phone}<a href="tel:{settings.phone.replace(/[^\d+]/g, '')}"
							>{settings.phone}</a
						>{/if}
				</address>
			{/if}
			{#if socials.length}
				<ul class="socials">
					{#each socials as social, i (social._key ?? i)}
						<li {...edit.settings('socials', `[${(settings.socials ?? []).indexOf(social)}]`)}>
							<a href={safeHref(social.url)} target="_blank" rel="noopener noreferrer">
								{SOCIAL_LABEL[social.platform ?? 'other'] ?? 'Link'}
							</a>
						</li>
					{/each}
				</ul>
			{/if}
			{#if safeHref(settings.appStoreUrl) || safeHref(settings.playStoreUrl)}
				<div class="stores" {...edit.settings('appStoreUrl')}>
					{#if safeHref(settings.appStoreUrl)}
						<a
							class="store"
							href={safeHref(settings.appStoreUrl)}
							target="_blank"
							rel="noopener noreferrer"
						>
							{site.t('downloadAppStore')}</a
						>
					{/if}
					{#if safeHref(settings.playStoreUrl)}
						<a
							class="store"
							href={safeHref(settings.playStoreUrl)}
							target="_blank"
							rel="noopener noreferrer">▶ {site.t('getGooglePlay')}</a
						>
					{/if}
				</div>
			{/if}
		</div>
		{#each columns as column, i (column._key ?? i)}
			<nav
				class="col"
				aria-label={column.title ?? undefined}
				{...edit.settings('footerColumns', `[${i}]`)}
			>
				{#if column.title}<p class="col-title">{column.title}</p>{/if}
				<ul>
					{#each column.links ?? [] as link, l (link._key ?? l)}
						{#if link._href}<li {...edit.settings('footerColumns', `[${i}].links[${l}]`)}>
								<a href={link._href} target={link.newTab ? '_blank' : undefined}>{link._label}</a>
							</li>{/if}
					{/each}
				</ul>
			</nav>
		{/each}
	</div>
	<div class="s-container bottom">
		<p {...edit.settings('footerText')}>
			{settings.footerText || `© ${new Date().getFullYear()} ${settings.name ?? ''}`}
		</p>
		{#if settings.legalLinks?.length || credit}
			<ul class="legal">
				{#each settings.legalLinks ?? [] as link, i (link._key ?? i)}
					{#if link._href}<li {...edit.settings('legalLinks', `[${i}]`)}>
							<a href={link._href}>{link._label}</a>
						</li>{/if}
				{/each}
				<!-- The credit: one more quiet link in the footer's own colours, last. -->
				{#if credit}<li><a href={CREDIT_URL}>Made with Aphex CMS</a></li>{/if}
			</ul>
		{/if}
	</div>
</footer>

<style>
	/* The closing line: large, centred, above the columns. */
	.closing {
		display: grid;
		justify-items: center;
		gap: calc(1.75rem * var(--space));
		padding-block: calc(var(--section-y) * 1.1) calc(var(--section-y) * 0.9);
		text-align: center;
	}
	.closing-line {
		margin: 0;
		max-width: 18ch;
		font-family: var(--font-heading);
		font-weight: var(--heading-weight);
		font-style: var(--heading-style, normal);
		letter-spacing: var(--heading-tracking, 0);
		text-transform: var(--heading-transform, none);
		font-size: var(--step-6);
		line-height: 1.02;
		text-wrap: balance;
	}
	.closing + .top {
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
	}
	/* On a photo: the footer's own colours give way to white over a darkened photograph. */
	.footer.on-photo {
		position: relative;
		isolation: isolate;
		background: #111;
		color: #fff;
		--ink: #fff;
		--muted: rgb(255 255 255 / 0.72);
		--line: rgb(255 255 255 / 0.22);
		border-top: 0;
	}
	.footer-photo {
		position: absolute;
		inset: 0;
		z-index: -1;
	}
	.footer-photo :global(img) {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.footer-photo::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to bottom,
			rgb(0 0 0 / 0.45),
			rgb(0 0 0 / 0.78) 55%,
			rgb(0 0 0 / 0.88)
		);
	}
	.footer {
		margin-top: auto;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
		background: var(--surface);
		font-size: var(--step--1);
	}
	.top {
		display: grid;
		grid-template-columns: minmax(0, 1.6fr) repeat(auto-fit, minmax(10rem, 1fr));
		gap: 2.5rem;
		padding-block: 3.5rem 2.5rem;
	}
	.about {
		display: grid;
		gap: 0.6rem;
		align-content: start;
	}
	.logo :global(img) {
		height: calc(var(--logo-height, 2.4rem) * 0.9);
		width: auto;
		max-width: 12rem;
		object-fit: contain;
	}
	address {
		display: grid;
		gap: 0.35rem;
		font-style: normal;
		font-size: var(--step--1);
	}
	.addr {
		white-space: pre-line;
	}
	.name {
		font-family: var(--font-heading);
		font-weight: var(--heading-weight, 700);
		font-size: var(--step-1);
		text-transform: var(--heading-transform);
	}
	.socials,
	.legal {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1.1rem;
	}
	.socials a,
	.col a,
	.legal a {
		color: var(--muted);
		text-decoration: none;
	}
	.socials a:hover,
	.col a:hover,
	.legal a:hover {
		color: var(--ink);
		text-decoration: underline;
	}
	.stores {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
	.store {
		padding: 0.5rem 0.9rem;
		border-radius: calc(var(--radius) * 0.6);
		background: var(--ink);
		color: var(--bg);
		font-weight: 650;
		font-size: var(--step--1);
		text-decoration: none;
	}
	.col {
		display: grid;
		gap: 0.75rem;
		align-content: start;
	}
	.col ul {
		display: grid;
		gap: 0.5rem;
	}
	.col-title {
		font-weight: 700;
	}
	.bottom {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 1rem;
		padding-block: 1.25rem 2rem;
		border-top: var(--border-width, 1px) var(--border-style, solid) var(--line);
		color: var(--muted);
		font-size: var(--step--1);
	}
	@media (max-width: 700px) {
		.top {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}
		.about {
			grid-column: 1 / -1;
		}
	}
</style>
