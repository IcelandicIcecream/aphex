import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
import { schemaTypes } from '$lib/schemaTypes';
import { seoPlugin } from '@aphexcms/plugin-seo';
import { formsPlugin } from '@aphexcms/plugin-forms';
import { redirectsPlugin } from '@aphexcms/plugin-redirects';
import { docHref } from '$lib/utils/link';

/**
 * The app's plugins, listed once. The admin reads them here, and `aphex.config.ts`
 * reads them from this file too (`client: aphexClient`), so the engine and the
 * admin always run the same ones.
 *
 * This file also loads in the browser. Plugin options are for settings that may be
 * public: a key or password goes in the plugin's `secret` settings, which only its
 * server code reads. Keep server-only imports (database, secrets) out of here.
 *
 * Three plugins ship with this template:
 *
 *  - **SEO** injects the meta group into the types listed below — that's why
 *    `page.ts` and `post.ts` declare a `seo` group tab but no `seo` field.
 *  - **Forms** contributes the `form` and `formSubmission` collections, the
 *    public `POST /api/form-submissions` endpoint and the notification consumer.
 *    Nothing else is needed to make the Form block work; the block's *rendering*
 *    lives in the template (`$lib/blocks/FormBlock.svelte`), because a plugin
 *    shipping markup would be shipping a design with it.
 *  - **Redirects** keeps old addresses working: when a published page or post
 *    changes its slug, the old address redirects to the new one. Editors add their
 *    own under Redirects. Following one is the site's job, on a 404
 *    (`$lib/server/redirects.ts`).
 */
const plugins = [
	// Notification emails go out as the address the CMS's own mail uses. Falls back
	// to APHEX_EMAIL_FROM; with neither set, submissions are still stored.
	formsPlugin(),
	seoPlugin({
		collections: ['page', 'post', 'category'],
		// Title and description fall back to each type's own `preview` config, so
		// only the public URL needs per-type wiring here — it's the one thing the
		// plugin can't infer from the schema.
		generateURL: (doc, { typeName }) => {
			const slug = typeof doc.slug === 'string' ? doc.slug : '';
			if (typeName === 'post') return `/posts/${slug}`;
			if (typeName === 'category') return `/posts?category=${slug}`;
			return slug === 'home' ? '/' : `/${slug}`;
		}
	}),
	redirectsPlugin({
		// Where each type's published documents live, the same rule the site's links use.
		addresses: {
			page: (doc) => (typeof doc.slug === 'string' ? docHref('page', doc.slug) : null),
			post: (doc) => (typeof doc.slug === 'string' ? docHref('post', doc.slug) : null)
		}
	})
];

export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
	plugins,
	adminAuthClient
};
