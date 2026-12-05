import type { ArrayInsertMenu } from '@aphexcms/cms-core';
import { blockPreview, nodePreview } from './previews';

/**
 * The "add" dialogs (core's `options.insertMenu`): blocks grouped by what an
 * owner is trying to do, rather than by what they're called, each with a
 * wireframe of how it looks. "Custom section" sits on its own at the end, for
 * whoever wants to lay a section out themselves.
 */
export const blockInsertMenu: ArrayInsertMenu = {
	filter: true,
	groups: [
		{ name: 'start', title: 'Start', of: ['hero', 'richText', 'mediaText'] },
		{
			name: 'show',
			title: 'Show what you do',
			of: ['features', 'projectsBlock', 'steps', 'gallery', 'embed']
		},
		{ name: 'proof', title: 'Proof', of: ['testimonials', 'stats', 'logos', 'team'] },
		{ name: 'sell', title: 'Sell', of: ['pricing', 'priceList', 'menuBlock', 'aphexPlans', 'cta'] },
		{ name: 'contact', title: 'Help & contact', of: ['faq', 'contact', 'formBlock'] },
		{ name: 'news', title: 'Blog', of: ['postsBlock'] },
		{ name: 'custom', title: 'Custom', of: ['composition'] }
	],
	views: [{ name: 'grid', previewImageUrl: blockPreview }, { name: 'list' }]
};

/** The parts of a custom section: what a column, box, grid or tab may hold. */
export const nodeInsertMenu: ArrayInsertMenu = {
	filter: true,
	groups: [
		{
			name: 'layout',
			title: 'Layout',
			of: [
				'compStack',
				'compGrid',
				'compBox',
				'compTabs',
				'compAccordion',
				'compCarousel',
				'compMarquee',
				'compSpace',
				'compDivider'
			]
		},
		{
			name: 'text',
			title: 'Text',
			of: ['compLabel', 'compHeading', 'compText', 'compList', 'compTable', 'compQuote', 'compCode']
		},
		{
			name: 'pictures',
			title: 'Pictures & video',
			of: ['compImage', 'compVideo', 'compEmbed', 'compMap', 'compIcon', 'compShape', 'compLogos']
		},
		{ name: 'live', title: 'Live content', of: ['compPosts'] },
		{
			name: 'figures',
			title: 'Buttons, forms & figures',
			of: ['compButtons', 'compForm', 'compStat', 'compRating']
		}
	],
	views: [{ name: 'grid', previewImageUrl: nodePreview }, { name: 'list' }]
};
