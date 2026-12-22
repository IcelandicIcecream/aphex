/**
 * Providers the embed block will frame. Each is a well-known site whose embeds are
 * meant to be iframed; anything else needs the sandboxed custom-code block.
 *
 * A host (and its subdomains) maps to the paths allowed on it (`null` = any path).
 * Google is handled separately below: Maps on www.google.com, Forms on
 * docs.google.com, nothing else of Google's.
 *
 * Widgets that run their own script on the page (Google reviews, Shopify's buy
 * button, an Instagram profile feed) can't be framed from a link: they aren't here.
 */
const EMBED_RULES: Record<string, RegExp | null> = {
	'youtube.com': null,
	'youtube-nocookie.com': null,
	'youtu.be': null,
	'vimeo.com': null,
	'calendly.com': null,
	'cal.com': null,
	'spotify.com': null,
	'soundcloud.com': null,
	// One post or reel (a profile can't be framed).
	'instagram.com': /^\/(p|reel|tv)\/[\w-]+/,
	// A form: form.typeform.com/to/ID or a workspace's own subdomain.
	'typeform.com': /^\/to\/[\w-]+/,
	'tally.so': /^\/(r|embed)\/[\w-]+/,
	'loom.com': /^\/(share|embed)\/[\w-]+/,
	// One video.
	'tiktok.com': /^\/(@[\w.-]+\/video\/\d+|embed\/v2\/\d+)/
};

export function embedHostAllowed(url: string): boolean {
	let parsed: URL;
	try {
		parsed = new URL(url);
	} catch {
		return false;
	}
	if (parsed.protocol !== 'https:') return false;
	const hostname = parsed.hostname.toLowerCase();
	// Google: Maps on www.google.com only, not any of its other subdomains.
	if (hostname === 'google.com' || hostname.endsWith('.google.com')) {
		if (hostname === 'docs.google.com')
			return /^\/forms\/d\/(e\/)?[\w-]+\/viewform/.test(parsed.pathname);
		return (
			(hostname === 'www.google.com' || hostname === 'google.com') &&
			/^\/maps\/embed/.test(parsed.pathname)
		);
	}
	for (const [host, paths] of Object.entries(EMBED_RULES)) {
		if (hostname === host || hostname.endsWith(`.${host}`)) {
			return paths === null || paths.test(parsed.pathname);
		}
	}
	return false;
}

/**
 * How to ask for another service on the list: the admin's Report a bug, which
 * emails FEEDBACK_EMAIL (routes/api/site/feedback), so the address is never shown.
 */
export const EMBED_REQUEST =
	'Need another? Ask for it with Report a bug, at the foot of the sidebar.';

/** What can be embedded, in words, for help and errors. */
export const EMBED_SERVICES =
	'YouTube, Vimeo, Loom, TikTok, Instagram, Google Maps, Google Forms, Typeform, Tally, Calendly, Cal.com, Spotify or SoundCloud';

export function checkEmbedUrl(value: unknown): true | string {
	if (typeof value !== 'string' || value === '') return true;
	if (embedHostAllowed(value)) return true;
	// Lead with what's wrong, in a line; the list is in the field's help.
	let host = '';
	try {
		host = new URL(value).hostname.replace(/^www\./, '');
	} catch {
		return 'That isn’t a link. Paste the whole address, starting https://';
	}
	if (value.startsWith('http://')) return 'Use the https:// version of the link.';
	const known = Object.keys(EMBED_RULES).find((name) => host === name || host.endsWith(`.${name}`));
	if (known === 'instagram.com' || known === 'tiktok.com')
		return 'Use one post’s link: a whole profile can’t be shown here.';
	return `${host} can’t be shown here. ${EMBED_REQUEST}`;
}

/**
 * The iframe's URL for an embed link: watch links become embed links, and
 * anything not on the allow-list never becomes an iframe (validation checks it
 * too, but the API is reachable without the admin).
 */
export function embedSrc(raw: string | null | undefined): string | null {
	if (!raw || !embedHostAllowed(raw)) return null;
	const url = new URL(raw);
	const host = url.hostname.replace(/^www\./, '');
	if (host === 'youtube.com' && url.pathname === '/watch' && url.searchParams.get('v')) {
		return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(url.searchParams.get('v')!)}`;
	}
	if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed${url.pathname}`;
	if (host === 'vimeo.com' && /^\/\d+/.test(url.pathname))
		return `https://player.vimeo.com/video${url.pathname}`;
	if (host === 'open.spotify.com' && !url.pathname.startsWith('/embed')) {
		return `https://open.spotify.com/embed${url.pathname}`;
	}
	// Share links become their embed pages.
	if (host === 'instagram.com') {
		const [, kind, id] = url.pathname.split('/');
		return `https://www.instagram.com/${kind}/${encodeURIComponent(id)}/embed`;
	}
	if (host === 'tally.so' && url.pathname.startsWith('/r/'))
		return `https://tally.so/embed/${encodeURIComponent(url.pathname.split('/')[2])}?transparentBackground=1`;
	if (host === 'loom.com' && url.pathname.startsWith('/share/'))
		return `https://www.loom.com/embed/${encodeURIComponent(url.pathname.split('/')[2])}`;
	if (host === 'tiktok.com' && url.pathname.includes('/video/')) {
		return `https://www.tiktok.com/embed/v2/${encodeURIComponent(url.pathname.split('/video/')[1].split('/')[0])}`;
	}
	if (host === 'docs.google.com') {
		url.searchParams.set('embedded', 'true');
		return url.toString();
	}
	return url.toString();
}

/** The frame's shapes (parts/EmbedFrame.svelte). */
export type EmbedAspect = 'video' | 'square' | 'tall';

/**
 * The shape an embed is framed in: the owner's choice, or, for "Fits the link"
 * (the default), the one its service looks right in: forms, booking pages and
 * posts tall, a Spotify player square, videos and maps wide.
 */
export function embedAspect(raw: string | null | undefined, chosen: unknown): EmbedAspect {
	if (chosen === 'video' || chosen === 'square' || chosen === 'tall') return chosen;
	let host = '';
	let path = '';
	try {
		const url = new URL(raw ?? '');
		host = url.hostname.replace(/^www\./, '');
		path = url.pathname;
	} catch {
		return 'video';
	}
	const on = (name: string) => host === name || host.endsWith(`.${name}`);
	if (
		on('typeform.com') ||
		on('tally.so') ||
		on('calendly.com') ||
		on('cal.com') ||
		on('instagram.com') ||
		on('tiktok.com')
	)
		return 'tall';
	if (host === 'docs.google.com' && path.startsWith('/forms/')) return 'tall';
	if (on('spotify.com')) return 'square';
	return 'video';
}
