import { scriptJson } from './jsonld';

/**
 * Visitor stats an owner can switch on, from one box: they paste the code their
 * stats tool gives them (one or several, so running two tools at once works),
 * and the site reads out the IDs and draws that tool's standard tag itself.
 * Never the pasted script: a free-form script box on a shared domain would let
 * any site run anything. Each reader returns null for something that isn't the
 * real thing, so a half-pasted code draws nothing rather than a broken tag.
 *
 * Known: Google Analytics 4, Matomo, Plausible, Umami, Fathom and Cloudflare Web
 * Analytics. Matomo, Plausible and Umami are often self-hosted, so their address
 * is the owner's (https only); the others load from their own service.
 */

export type Tracker =
	| { kind: 'ga4'; id: string }
	| { kind: 'matomo'; base: string; siteId: string }
	| { kind: 'plausible'; src: string; domain: string | null }
	| { kind: 'umami'; src: string; websiteId: string }
	| { kind: 'fathom'; siteId: string }
	| { kind: 'cloudflare'; token: string };

/** What each tool is called, for the owner. */
export const TRACKER_NAMES: Record<Tracker['kind'], string> = {
	ga4: 'Google Analytics',
	matomo: 'Matomo',
	plausible: 'Plausible',
	umami: 'Umami',
	fathom: 'Fathom',
	cloudflare: 'Cloudflare Web Analytics'
};

/** A GA4 measurement ID (`G-XXXXXXXXXX`), from the ID itself or the whole pasted tag. */
export function ga4Id(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const match = value
		.trim()
		.toUpperCase()
		.match(/\bG-[A-Z0-9]{4,16}\b/);
	return match ? match[0] : null;
}

/** An https address with no credentials, from what was pasted (`//host/` counts as https). */
function httpsUrl(value: string): URL | null {
	const text = value.trim();
	if (!text) return null;
	let url: URL;
	try {
		url = new URL(
			text.startsWith('//') ? `https:${text}` : text.includes('://') ? text : `https://${text}`
		);
	} catch {
		return null;
	}
	return url.protocol === 'https:' && !url.username && !url.password ? url : null;
}

/** A Matomo tracker's address (https, ending in a slash), from what the owner pasted. */
export function matomoBase(value: unknown): string | null {
	if (typeof value !== 'string') return null;
	const url = httpsUrl(value);
	if (!url) return null;
	// Pasting the tracker file or the dashboard's address still finds the install.
	const path = url.pathname.replace(/(matomo|piwik)\.(php|js)$/, '').replace(/index\.php$/, '');
	return `${url.origin}${path.endsWith('/') ? path : `${path}/`}`;
}

/** A Matomo site ID: a whole number. */
export function matomoSiteId(value: unknown): string | null {
	const text =
		typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
	return /^\d{1,9}$/.test(text) ? text : null;
}

/** Every `<script …>` opening tag's attributes in the pasted code, as name → value. */
function scriptAttributes(code: string): Record<string, string>[] {
	const found: Record<string, string>[] = [];
	for (const tag of code.matchAll(/<script\b([^>]*)>/gi)) {
		const attributes: Record<string, string> = {};
		for (const attribute of tag[1].matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
			attributes[attribute[1].toLowerCase()] = attribute[2] ?? attribute[3] ?? attribute[4] ?? '';
		}
		found.push(attributes);
	}
	return found;
}

/** A script address that is https and serves a file of this name, without its query. */
function scriptSrc(src: string | undefined, file: RegExp): string | null {
	const url = src ? httpsUrl(src) : null;
	if (!url || !file.test(url.pathname)) return null;
	return `${url.origin}${url.pathname}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A domain as Plausible names a site: letters, digits, dots and dashes, commas for several. */
const DOMAINS = /^[a-z0-9.,-]{1,253}$/i;

const sameTracker = (a: Tracker, b: Tracker) => JSON.stringify(a) === JSON.stringify(b);

/** The stats tools in what the owner pasted, each once. */
export function readTrackers(code: unknown): Tracker[] {
	if (typeof code !== 'string' || !code.trim()) return [];
	const trackers: Tracker[] = [];
	const add = (tracker: Tracker) => {
		if (!trackers.some((known) => sameTracker(known, tracker))) trackers.push(tracker);
	};

	// Google: the measurement ID alone or inside its tag.
	for (const match of code.toUpperCase().matchAll(/\bG-[A-Z0-9]{4,16}\b/g))
		add({ kind: 'ga4', id: match[0] });

	// Matomo: its standard snippet names the install (`var u="…"`) and the site ID.
	const matomoUrl = code.match(/var\s+u\s*=\s*["']([^"']+)["']/)?.[1];
	const matomoSite = code.match(/setSiteId['"]?\s*,\s*['"]?(\d{1,9})/)?.[1];
	const base = matomoUrl ? matomoBase(matomoUrl) : null;
	if (base && matomoSite) add({ kind: 'matomo', base, siteId: matomoSite });

	for (const script of scriptAttributes(code)) {
		// Plausible: script.js and its variants (script.outbound-links.js…) with data-domain, or a site's own pa-… file.
		const plausibleFile = scriptSrc(script.src, /\/js\/pa-[\w-]+\.js$/);
		if (plausibleFile) {
			add({ kind: 'plausible', src: plausibleFile, domain: null });
			continue;
		}
		const plausible = scriptSrc(script.src, /\/js\/(script|plausible)(\.[a-z-]+)*\.js$/);
		const domain = script['data-domain'];
		if (plausible && domain && DOMAINS.test(domain)) {
			add({ kind: 'plausible', src: plausible, domain });
			continue;
		}
		// Umami: its script with the website's ID.
		const umami = scriptSrc(script.src, /\/(script|umami)\.js$/);
		const websiteId = script['data-website-id'];
		if (umami && websiteId && UUID.test(websiteId)) {
			add({ kind: 'umami', src: umami, websiteId: websiteId.toLowerCase() });
			continue;
		}
		// Fathom: its own CDN and the site ID.
		const fathomSite = script['data-site'];
		if (
			script.src?.startsWith('https://cdn.usefathom.com/script.js') &&
			fathomSite &&
			/^[A-Z0-9]{4,16}$/i.test(fathomSite)
		) {
			add({ kind: 'fathom', siteId: fathomSite.toUpperCase() });
			continue;
		}
		// Cloudflare: the beacon, with its token in a small JSON attribute.
		const beacon = script['data-cf-beacon'];
		if (script.src?.startsWith('https://static.cloudflareinsights.com/beacon.min.js') && beacon) {
			const token = beacon.match(/"token"\s*:\s*"([0-9a-f]{32})"/i)?.[1];
			if (token) add({ kind: 'cloudflare', token: token.toLowerCase() });
		}
	}
	return trackers;
}

const attribute = (value: string) =>
	value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function tagsOf(tracker: Tracker): string[] {
	switch (tracker.kind) {
		case 'ga4':
			return [
				`<script async src="https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tracker.id)}"></script>`,
				`<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${scriptJson(tracker.id)});</script>`
			];
		case 'matomo':
			return [
				`<script>var _paq=window._paq=window._paq||[];_paq.push(['trackPageView']);_paq.push(['enableLinkTracking']);(function(){var u=${scriptJson(tracker.base)};_paq.push(['setTrackerUrl',u+'matomo.php']);_paq.push(['setSiteId',${scriptJson(tracker.siteId)}]);var d=document,g=d.createElement('script'),s=d.getElementsByTagName('script')[0];g.async=true;g.src=u+'matomo.js';s.parentNode.insertBefore(g,s);})();</script>`
			];
		case 'plausible':
			return tracker.domain
				? [
						`<script defer data-domain="${attribute(tracker.domain)}" src="${attribute(tracker.src)}"></script>`
					]
				: [
						`<script async src="${attribute(tracker.src)}"></script>`,
						`<script>window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()</script>`
					];
		case 'umami':
			return [
				`<script defer src="${attribute(tracker.src)}" data-website-id="${attribute(tracker.websiteId)}"></script>`
			];
		case 'fathom':
			return [
				`<script src="https://cdn.usefathom.com/script.js" data-site="${attribute(tracker.siteId)}" defer></script>`
			];
		case 'cloudflare':
			return [
				`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${attribute(JSON.stringify({ token: tracker.token }))}"></script>`
			];
	}
}

type AnalyticsSettings =
	| { trackingCode?: unknown; ga4?: unknown; matomoUrl?: unknown; matomoSiteId?: unknown }
	| null
	| undefined;

/** Every tool the settings set up: the pasted code, then the older one-tool fields while they're filled. */
export function trackersOf(settings: AnalyticsSettings): Tracker[] {
	const trackers = readTrackers(settings?.trackingCode);
	const add = (tracker: Tracker) => {
		if (!trackers.some((known) => sameTracker(known, tracker))) trackers.push(tracker);
	};
	const ga = ga4Id(settings?.ga4);
	if (ga) add({ kind: 'ga4', id: ga });
	const base = matomoBase(settings?.matomoUrl);
	const siteId = matomoSiteId(settings?.matomoSiteId);
	if (base && siteId) add({ kind: 'matomo', base, siteId });
	return trackers;
}

/** The head tags for the owner's stats, or '' when none is set up. */
export function analyticsTags(settings: AnalyticsSettings): string {
	return trackersOf(settings).flatMap(tagsOf).join('\n');
}
