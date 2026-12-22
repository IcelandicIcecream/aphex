/**
 * Plugins, shared by the server (aphex.config.ts) and the admin
 * (aphex.client.ts). Keep it free of server-only imports: it ships to the browser.
 *
 * - Forms: the `form` and `formSubmission` types, and the public
 *   `POST /api/form-submissions` endpoint (the one `/api` path sites may use).
 *   A form previews on its own page (routes/site/_v/form/[id]), on the site's host.
 * - SEO: the SEO tab on pages and posts.
 * - Design: the admin's theme library and sidebar groups (./app/design-plugin.ts).
 * - Colour picker: `input: 'color'` on the brand's colour fields.
 * - Brand: the Style field as cards (./app/brand-plugin.ts).
 * - Phosphor icons: the `icon` field type (an item's Icon), drawn on the site
 *   from the stored value, so the site loads no icon set.
 */
import { formsPlugin } from '@aphexcms/plugin-forms';
import { seoPlugin } from '@aphexcms/plugin-seo';
import { pageImage, pageSummary } from '$lib/site/seo';
import { colorPickerPlugin } from '@aphexcms/plugin-color-picker';
import { phosphorIconsPlugin } from '@aphexcms/plugin-phosphor-icons';
import { pagePath } from './schemaTypes/fields/page-slug';
import { postPath } from './site/resolve';
import { designPlugin } from './app/design-plugin';
import { brandPlugin } from './app/brand-plugin';
import { redirectsPlugin } from '@aphexcms/plugin-redirects';
import { blogSlugOf } from './schemaTypes/fields/page-slug';

/**
 * Form notification emails go out from the CMS's own address (EMAIL_FROM in
 * aphex.config.ts); with no email set up, submissions are still stored.
 */
export const plugins = [
	designPlugin(),
	// Swatch pickers for the brand's colours, stored as plain "#rrggbb".
	colorPickerPlugin(),
	phosphorIconsPlugin(),
	brandPlugin(),
	formsPlugin({
		previewUrl: (_doc, _orgId, id) => (id ? `/_v/form/${id}?aphex-preview` : null)
	}),
	// A page or post whose address changes keeps its old one working, and the blog's
	// posts follow it when the blog moves. More → Redirects lists them.
	redirectsPlugin({
		addresses: {
			page: (doc) => (typeof doc.slug === 'string' ? pagePath(doc.slug) : null),
			post: (doc, { sections }) =>
				typeof doc.slug === 'string' ? `${sections.blog}/${doc.slug}` : null
		},
		sections: {
			blog: {
				type: 'siteSettings',
				path: (doc) => `/${blogSlugOf(doc.blogPath)}`,
				initial: '/blog'
			}
		},
		group: 'types:More'
	}),
	seoPlugin({
		collections: ['page', 'post'],
		// What the site says when the SEO fields are empty (src/lib/site/seo.ts), so the
		// admin's search preview and Generate show what Google gets.
		generateDescription: (doc, { typeName }) =>
			typeName === 'post'
				? typeof doc.excerpt === 'string'
					? doc.excerpt
					: pageSummary(doc.body)
				: pageSummary(doc.blocks),
		generateImage: (doc, { typeName }) =>
			typeName === 'post' ? (doc.cover ?? null) : pageImage(doc.blocks),
		generateURL: (doc, { typeName }) => {
			const slug = typeof doc.slug === 'string' ? doc.slug : '';
			return typeName === 'post' ? postPath(slug) : pagePath(slug);
		}
	})
];
