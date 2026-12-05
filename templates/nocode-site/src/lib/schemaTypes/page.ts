import { defineType } from '@aphexcms/cms-core';
import { FileText } from '@lucide/svelte';
import { blocks } from './blocks';
import { blockInsertMenu } from './insert-menus';
import { checkPageSlug, pagePath } from './fields/page-slug';
import { pageLayoutField } from './blocks/shared';
import { pageCssField } from './fields/page-css';

/**
 * A page: a title, a slug, and a stack of blocks. The page whose slug is `home`
 * is the site's front page. SEO fields are added by `seoPlugin` (src/lib/plugins.ts).
 */
export const page = defineType({
	type: 'document',
	name: 'page',
	title: 'Page',
	description: 'A page of the site, built from blocks',
	icon: FileText,
	groups: [
		{ name: 'content', title: 'Content', default: true },
		{ name: 'seo', title: 'SEO' },
		{ name: 'advanced', title: 'Advanced' }
	],
	// The address a visitor types, "/" and "/about", rather than the bare slug.
	preview: {
		select: { title: 'title', slug: 'slug' },
		prepare: ({ title, slug }) => ({
			title: typeof title === 'string' ? title : undefined,
			subtitle: typeof slug === 'string' && slug ? pagePath(slug) : undefined
		})
	},
	// Through the app's /preview door: it checks the editor is a member, then
	// sends the iframe to the site's own domain with a signed preview token. The
	// `aphex-preview` marker is what the editor removes for its Published view,
	// so the door previews only when it's there.
	previewUrl: (doc, orgId) => {
		const slug = doc.slug;
		if (typeof slug !== 'string' || !slug || !orgId) return null;
		return `/preview/${orgId}${pagePath(slug)}?aphex-preview`;
	},
	fields: [
		{
			name: 'title',
			type: 'string',
			title: 'Title',
			group: 'content',
			validation: (Rule) => Rule.required()
		},
		{
			name: 'slug',
			type: 'slug',
			title: 'Address',
			source: 'title',
			description: 'Where the page is on your site: “about” is /about. The front page is “home”.',
			group: 'content',
			validation: (Rule) => Rule.required().custom(checkPageSlug)
		},
		{
			name: 'blocks',
			type: 'array',
			title: 'Blocks',
			group: 'content',
			of: blocks,
			options: { insertMenu: blockInsertMenu }
		},
		{ ...pageLayoutField, group: 'content' },
		pageCssField('advanced', 'page'),
		{
			// The feature a page exists for (the café starter's Menu page: `site.menu`).
			// With the feature off, the page is Not found and leaves the menu
			// (server/site.ts, pageFeatureOff); nothing is deleted. Set by the
			// starters, never by hand.
			name: 'feature',
			type: 'string',
			title: 'Page for',
			stega: false,
			hidden: () => true
		}
	]
});

export default page;
