/**
 * The sidebar's headings, by document type: the site's own types and the ones
 * plugins bring (forms). A type not listed stays ungrouped, so it still shows.
 * Each is also a group in aphex.client.ts, which adds its links and tools: "Your
 * site" gets Media and Design; "Forms" is the forms and the messages they bring;
 * "Settings" holds the site's details; "More" is folded away, for what an owner
 * rarely needs (categories, authors, SEO, activity).
 */
export const SIDEBAR_GROUPS: Record<string, string> = {
	page: 'Your site',
	post: 'Your site',
	form: 'Forms',
	formSubmission: 'Forms',
	siteSettings: 'Settings',
	postCategory: 'More',
	postAuthor: 'More'
};
