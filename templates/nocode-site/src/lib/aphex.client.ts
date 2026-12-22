import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
import { Activity, ExternalLink, Eye, Images } from '@lucide/svelte';
import { schemaTypes } from '$lib/schemaTypes';
import { plugins } from '$lib/plugins';
import { blockPreviews } from '$lib/app/previews';

export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
	plugins,
	adminAuthClient,
	// A post's photos, galleries, callouts and the rest drawn as they read (app/previews).
	blockPreviews,
	// The sidebar links every type (below), so the types panel would only offer
	// the same switch again, and squeeze the page being edited.
	typesPanel: false,
	// Media is in the sidebar under Your site, and Vision under More.
	tabs: { media: false, vision: false },
	// A page opens beside its live preview on a wide screen: owners edit what they see.
	openPreview: true,
	sidebar: {
		// The document types fill the sidebar from the schemas, under the headings
		// in app/sidebar-groups.ts. A new type shows up without editing this.
		types: true,
		navGroups: [
			{ id: 'home', items: [{ href: '/', label: 'View site', icon: ExternalLink, newTab: true }] },
			{
				id: 'types:Your site',
				label: 'Your site',
				items: [{ href: '/admin?view=media', label: 'Media', icon: Images }]
			},
			{ id: 'types' },
			{ id: 'types:Forms', label: 'Forms' },
			{ id: 'types:Settings', label: 'Settings' },
			// Folded away: what an owner sets up once, or never. SEO is the plugin's tool.
			{
				id: 'types:More',
				label: 'More',
				collapsible: true,
				tools: ['seo', 'redirects'],
				items: [
					{ href: '/admin/activity', label: 'Activity', icon: Activity },
					{ href: '/admin?view=vision', label: 'Vision', icon: Eye }
				]
			}
		]
	}
};
