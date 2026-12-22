import type { TypeReference } from '@aphexcms/cms-core';
import { Newspaper } from '@lucide/svelte';
import { anchorField, sectionHeaderFields, toneField, variantField } from './shared';
import { blockStyleField } from '../layout/style';
import { pictures } from '../pictures';
import { LAYOUT_PICTURES } from '../pictures/layouts';

/**
 * The blog's newest posts on any page: the home page's "Latest news". Draws
 * nothing while there are no posts to show, so a site without a blog never shows
 * an empty section.
 */
export const postsBlock: TypeReference = {
	type: 'postsBlock',
	title: 'Latest posts',
	description: 'Your newest blog posts, always up to date.',
	icon: Newspaper,
	fields: [
		variantField(
			[
				{ title: 'Cards', value: 'cards' },
				{ title: 'One big', value: 'featured' },
				{ title: 'A simple list', value: 'list' }
			],
			undefined,
			pictures(LAYOUT_PICTURES.postsBlock)
		),
		...sectionHeaderFields,
		{
			name: 'source',
			type: 'string',
			title: 'Which posts',
			initialValue: 'latest',
			list: [
				{ title: 'The newest', value: 'latest' },
				{ title: 'The newest in a category', value: 'category' },
				{ title: 'Ones I pick', value: 'picked' }
			],
			options: { layout: 'radio' }
		},
		{
			name: 'category',
			type: 'reference',
			title: 'Category',
			to: [{ type: 'postCategory' }],
			hidden: ({ siblingData }) => siblingData.source !== 'category'
		},
		{
			name: 'posts',
			type: 'array',
			title: 'Posts',
			of: [{ type: 'reference', to: [{ type: 'post' }] }],
			hidden: ({ siblingData }) => siblingData.source !== 'picked'
		},
		{
			name: 'count',
			type: 'number',
			title: 'How many',
			initialValue: 3,
			min: 1,
			max: 12,
			hidden: ({ siblingData }) => siblingData.source === 'picked'
		},
		{
			name: 'showLink',
			type: 'boolean',
			title: 'Add a link to the blog',
			initialValue: true
		},
		toneField,
		blockStyleField(),
		anchorField
	],
	preview: { title: 'Latest posts', select: { title: 'heading' } }
};
