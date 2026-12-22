// The client-side half of your Aphex config — the browser twin of
// `aphex.config.ts`.
//
// SvelteKit can't import the server config (DB/storage/auth adapters are
// node-only) into a `.svelte` route, so everything the admin needs in the
// browser lives here instead. `<AphexStudio config={aphexClient} />` reads it,
// which is what lets the mount route files stay frozen re-exports — you edit
// this, never the routes.
import { ExternalLink, House } from '@lucide/svelte';
import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
import { schemaTypes } from '$lib/schemaTypes/index';
import { seoPlugin } from '@aphexcms/plugin-seo';
import { colorPickerPlugin } from '@aphexcms/plugin-color-picker';
import { notifyPlugin } from '$lib/plugins/notify-plugin';
import { formsPlugin } from '$lib/forms/forms-plugin';
import EmbedPreview from '$lib/components/studio/EmbedPreview.svelte';

/**
 * The app's plugins, listed once. The admin reads them here, and `aphex.config.ts`
 * reads them from this file too (`client: aphexClient`), so the engine and the
 * admin always run the same ones.
 *
 * This file also loads in the browser. Plugin options are for settings that may be
 * public: a key or password goes in the plugin's `secret` settings, which only its
 * server code reads. Keep server-only imports (database, secrets) out of here.
 */
const plugins = [
	seoPlugin({
		// Auto-enable SEO on these document types (injects the meta group if absent).
		collections: ['blog_post', 'page', 'author', 'tag'],
		// Title & description are left to the defaults, which read each type's own
		// `preview` config — so blog_post uses title/excerpt, author uses name/bio,
		// and tag uses title/description without per-type wiring here. Only the public
		// URL is route-specific, so that's the one thing we scope by collection.
		generateURL: (doc, { typeName }) => {
			const slug = typeof doc.slug === 'string' ? doc.slug : '';
			if (typeName === 'author') return `/author/${slug}`;
			if (typeName === 'tag') return `/tag/${slug}`;
			if (typeName === 'page') return `/${slug}`;
			return `/blog/${slug}`;
		}
	}),
	colorPickerPlugin(),
	notifyPlugin,
	formsPlugin
];

export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
	plugins,
	adminAuthClient,
	// Inline editor previews for custom rich-text blocks — the real embed renders
	// as you write, instead of a generic card. Presentation stays app-owned.
	blockPreviews: { embed: EmbedPreview },
	// 'View site' opens in its own tab, so an editor keeps their document and can watch
	// the site alongside it.
	sidebar: {
		navItems: [
			{ href: '/admin', label: 'Home', icon: House },
			{ href: '/blog', label: 'View site', icon: ExternalLink, newTab: true }
		]
	}
};
