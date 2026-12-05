import type { Field } from '@aphexcms/cms-core';

/**
 * One link shape for every place a link is authored: navigation, footer, hero and
 * CTA buttons: a page on this site, one of its blog posts, the blog itself, or
 * a literal URL.
 *
 * `linkType`, not `type`: `type` is a reserved document column and the engine
 * rejects a schema that shadows it, nested fields included.
 */

export function linkFields({ appearances = false }: { appearances?: boolean } = {}): Field[] {
	const fields: Field[] = [
		{
			name: 'linkType',
			type: 'string',
			title: 'Link to',
			initialValue: 'page',
			list: [
				{ title: 'A page', value: 'page' },
				{ title: 'A post', value: 'post' },
				{ title: 'The blog', value: 'blog' },
				{ title: 'A URL', value: 'custom' }
			],
			options: { layout: 'tabs' }
		},
		{
			// Not required: a label left empty falls back to the linked page's title.
			name: 'label',
			type: 'string',
			title: 'Label',
			description: 'The text people click. Defaults to the page’s or post’s title.'
		},
		{
			name: 'page',
			type: 'reference',
			title: 'Page',
			to: [{ type: 'page' }],
			// Weak: a link may name a page that isn't live yet (the site leaves it out
			// until it is), so two pages that link to each other can both go live.
			weak: true,
			// siblingData: each row of a link list answers for itself.
			hidden: ({ siblingData }) => siblingData.linkType !== 'page'
		},
		{
			name: 'post',
			type: 'reference',
			title: 'Post',
			to: [{ type: 'post' }],
			// Weak: a link may name a page that isn't live yet (the site leaves it out
			// until it is), so two pages that link to each other can both go live.
			weak: true,
			hidden: ({ siblingData }) => siblingData.linkType !== 'post'
		},
		{
			// `string`, not `url`: site paths (/about), anchors (#contact), tel: and
			// mailto: are all common here, and `url` only takes absolute URLs.
			name: 'url',
			type: 'string',
			title: 'URL',
			stega: false,
			description: 'https://…, a path like /about, #section, tel: or mailto:',
			placeholder: 'https://',
			hidden: ({ siblingData }) => siblingData.linkType !== 'custom',
			validation: (Rule) =>
				Rule.custom((value) => {
					if (typeof value !== 'string' || value.trim() === '') return true;
					const url = value.trim();
					if (/^(https?:\/\/|mailto:|tel:)/.test(url)) return true;
					if (url.startsWith('/') || url.startsWith('#')) return true;
					return 'Use https://…, a path like /about, #section, tel: or mailto:';
				})
		},
		{ name: 'newTab', type: 'boolean', title: 'Open in a new tab' }
	];

	if (appearances) {
		fields.push({
			name: 'appearance',
			type: 'string',
			title: 'Style',
			initialValue: 'primary',
			list: [
				{ title: 'Primary button', value: 'primary' },
				{ title: 'Secondary button', value: 'secondary' },
				{ title: 'Text link', value: 'link' }
			],
			options: { layout: 'dropdown' }
		});
	}
	return fields;
}

export function linkField(
	options: { name?: string; title?: string; appearances?: boolean; group?: string } = {}
): Field {
	const { name = 'link', title = 'Link', appearances = false, group } = options;
	return {
		name,
		type: 'object',
		title,
		...(group ? { group } : {}),
		fields: linkFields({ appearances })
	};
}

/** A list of links: buttons, navigation items. Fields are inlined into each row. */
export function linkListField(
	options: {
		name?: string;
		title?: string;
		description?: string;
		appearances?: boolean;
		group?: string;
	} = {}
): Field {
	const { name = 'links', title = 'Buttons', description, appearances = true, group } = options;
	return {
		name,
		type: 'array',
		title,
		...(description ? { description } : {}),
		...(group ? { group } : {}),
		of: [
			{
				type: 'object',
				name: 'linkItem',
				title: 'Link',
				fields: linkFields({ appearances }),
				preview: { select: { title: 'label', subtitle: 'url' } }
			}
		]
	};
}
