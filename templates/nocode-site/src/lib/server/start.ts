import { authToContext, siteContext, type LocalAPIContext } from '@aphexcms/cms-core/server';
import { THEMES } from '$lib/themes/catalog';
import type { Page, SiteSettings } from '$lib/generated-types';

type PageData = Omit<Page, 'id' | '_meta'>;
type ThemeId = NonNullable<SiteSettings['theme']>;
type NavItem = NonNullable<SiteSettings['navItems']>[number];

/**
 * The site's first run: until it has a page, the owner is sent to "Start from…"
 * (routes/start), and visitors see "coming soon". Once it has one, that's
 * remembered for the life of the process, so a started site costs nothing.
 */
let started = false;

export async function siteStarted(locals: App.Locals): Promise<boolean> {
	if (started) return true;
	const site = await siteContext(locals).catch(() => null);
	if (!site) return false;
	const pages = await locals.aphexCMS.localAPI.collections.page.find(
		{ ...site.context, perspective: 'draft' },
		{ select: ['slug'], limit: 1 }
	);
	started = pages.docs.length > 0;
	return started;
}

export const STARTERS = [
	{
		id: 'simple',
		title: 'A simple site',
		description: 'Home, About and Contact, with a few sections each to write over.'
	},
	{ id: 'blank', title: 'Blank', description: 'One empty home page. Add every section yourself.' }
] as const;

export type StarterId = (typeof STARTERS)[number]['id'];

export function isStarter(value: unknown): value is StarterId {
	return STARTERS.some((starter) => starter.id === value);
}

export function isTheme(value: unknown): value is ThemeId {
	return THEMES.some((theme) => theme.id === value);
}

let keys = 0;
const key = () => `start${(keys++).toString(36)}`;
const pageRef = (id: string) => ({ _type: 'reference' as const, _ref: id });
const pageLink = (label: string, id: string, appearance?: 'primary' | 'secondary') => ({
	_type: 'linkItem' as const,
	_key: key(),
	linkType: 'page' as const,
	label,
	page: pageRef(id),
	...(appearance ? { appearance } : {})
});
const paragraph = (text: string) => ({
	_type: 'block' as const,
	_key: key(),
	style: 'normal',
	markDefs: [],
	children: [{ _type: 'span' as const, _key: key(), text, marks: [] }]
});

/**
 * Makes the site from a starter: its pages, published, and its settings (name,
 * design, menu). The words are placeholders written to be replaced, and say so;
 * nothing claims a fact about the business.
 */
export async function startSite(
	locals: App.Locals,
	choice: { name: string; starter: StarterId; theme: ThemeId }
): Promise<void> {
	const auth = locals.aphexAuth;
	if (!auth || auth.type !== 'session') throw new Error('Sign in to start the site.');
	const context: LocalAPIContext = authToContext(auth);
	const { page, siteSettings } = locals.aphexCMS.localAPI.collections;
	const create = async (data: PageData) =>
		(await page.create(context, data, { publish: true })).document.id;

	const nav: NavItem[] = [];
	if (choice.starter === 'blank') {
		await create({
			title: 'Home',
			slug: 'home',
			blocks: [
				{
					_type: 'hero',
					_key: key(),
					variant: 'centered',
					heading: choice.name,
					intro: 'Your home page. Open it in the admin to add sections and write your own words.'
				}
			]
		});
	} else {
		const contact = await create({
			title: 'Contact',
			slug: 'contact',
			blocks: [
				{
					_type: 'hero',
					_key: key(),
					variant: 'centered',
					heading: 'Get in touch',
					intro: 'Say how people can reach you, and how soon you reply.'
				},
				// Reads the email, phone and address in Site settings → Contact.
				{
					_type: 'contact',
					_key: key(),
					heading: 'Contact details',
					showHours: false,
					showMap: true
				}
			]
		});
		const about = await create({
			title: 'About',
			slug: 'about',
			blocks: [
				{
					_type: 'hero',
					_key: key(),
					variant: 'centered',
					heading: `About ${choice.name}`,
					intro: 'One line on who you are and why you do this.'
				},
				{
					_type: 'richText',
					_key: key(),
					variant: 'narrow',
					content: [
						paragraph(
							'Tell your story here: how you started, what you care about, and what someone gets from you that they wouldn’t elsewhere.'
						),
						paragraph(
							'Short paragraphs read best. Add a photo section, your team or a few kind words from customers from the + between sections.'
						)
					]
				},
				{
					_type: 'cta',
					_key: key(),
					variant: 'banner',
					heading: 'Want to work together?',
					links: [pageLink('Get in touch', contact, 'primary')]
				}
			]
		});
		await create({
			title: 'Home',
			slug: 'home',
			blocks: [
				{
					_type: 'hero',
					_key: key(),
					variant: 'centered',
					heading: choice.name,
					intro: 'Say what you do and who it’s for, in one sentence.',
					links: [
						pageLink('Get in touch', contact, 'primary'),
						pageLink('About us', about, 'secondary')
					]
				},
				{
					_type: 'features',
					_key: key(),
					variant: 'grid',
					heading: 'What we do',
					intro: 'Three things people come to you for.',
					items: [
						{
							_type: 'featureItem',
							_key: key(),
							title: 'The first thing',
							body: 'A sentence or two on what it is and why it’s good.'
						},
						{
							_type: 'featureItem',
							_key: key(),
							title: 'The second thing',
							body: 'Keep each one short: the heading does most of the work.'
						},
						{
							_type: 'featureItem',
							_key: key(),
							title: 'The third thing',
							body: 'Swap these for your own, or add a photo to each.'
						}
					]
				},
				{
					_type: 'cta',
					_key: key(),
					variant: 'banner',
					heading: 'Ready when you are',
					intro: 'Tell visitors the one thing to do next.',
					links: [pageLink('Get in touch', contact, 'primary')]
				}
			]
		});
		nav.push(
			{ _type: 'navItem', _key: key(), linkType: 'page', label: 'About', page: pageRef(about) },
			{ _type: 'navItem', _key: key(), linkType: 'page', label: 'Contact', page: pageRef(contact) }
		);
	}

	await siteSettings.get(context, { perspective: 'draft' });
	const settingsId = siteSettings.getSingletonId(context);
	if (settingsId) {
		await siteSettings.update(
			context,
			settingsId,
			{ name: choice.name, theme: choice.theme, ...(nav.length ? { navItems: nav } : {}) },
			{ publish: true }
		);
	}
	// The one organization was made at sign-up as "Default Organization". It's the name
	// invitations and the admin show, so it becomes the site's.
	await locals.aphexCMS.databaseAdapter.updateOrganization(context.organizationId, {
		name: choice.name
	});
	started = true;
}
