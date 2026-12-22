import { definePlugin, type SchemaType } from '@aphexcms/cms-core';
import { Palette } from '@lucide/svelte';
import Themes from './Themes.svelte';
import { SIDEBAR_GROUPS } from './sidebar-groups';

/**
 * The plugins' types, in an owner's words. A submission is a message from a
 * customer, and one nobody makes by hand, so its empty list says where they come from.
 */
const OWNER_WORDS: Record<string, Partial<SchemaType>> = {
	formSubmission: {
		title: 'Message',
		emptyText: 'When someone sends one of your forms, it shows up here, and in your email.'
	},
	form: { title: 'Form' }
};

/**
 * The admin, in an owner's words: the sidebar's headings (./sidebar-groups.ts),
 * and Design, the theme library and the way into colours, fonts and logo
 * (./Themes.svelte), under "Your site", where owners look.
 */
export function designPlugin() {
	return definePlugin({
		name: 'aphex-site-design',
		version: '1.0.0',
		parts: [
			{
				implements: 'aphex/schema/transform',
				transform: (schemas: SchemaType[]) =>
					schemas.map((schema) => {
						if (schema.type !== 'document') return schema;
						const named = OWNER_WORDS[schema.name] ?? {};
						const group = SIDEBAR_GROUPS[schema.name];
						return group ? { ...schema, ...named, group } : { ...schema, ...named };
					})
			},
			{
				implements: 'aphex/admin/tool',
				id: 'themes',
				title: 'Design',
				icon: Palette,
				component: Themes,
				placement: 'sidebar',
				group: 'types:Your site',
				order: -90
			}
		]
	});
}
