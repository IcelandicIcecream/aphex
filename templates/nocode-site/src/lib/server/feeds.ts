import { siteContext } from '@aphexcms/cms-core/server';
import { POST_ORDER } from './site';
import { blogSlugOf, pagePath } from '$lib/schemaTypes/fields/page-slug';
import { postPath } from '$lib/site/resolve';
import { isLanguage, translator } from '$lib/themes/i18n';
import { llmsText, type LlmsInput } from '$lib/site/llms';

/**
 * What a site tells machines: its sitemap, its RSS feed, robots.txt. Always the
 * published site, whatever the request asks for: a feed or sitemap listing
 * drafts would be worse than none.
 */

async function published(locals: App.Locals) {
	const site = await siteContext(locals);
	return { ...site, context: { ...site.context, perspective: 'published' as const } };
}

export function xml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function iso(value: unknown): string | undefined {
	if (!value) return undefined;
	const date = new Date(value as string);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/**
 * When the live version last changed: the last publish. Not `updatedAt`, which moves
 * with every draft save; Google stops trusting `lastmod` from a site whose dates
 * change when the page hasn't.
 */
function liveSince(doc: {
	_meta?: { publishedAt?: unknown; updatedAt?: unknown };
}): string | undefined {
	return iso(doc._meta?.publishedAt ?? doc._meta?.updatedAt);
}

/** Every public address: pages (not the ones hidden from search), the blog and its posts. */
export async function sitemap(locals: App.Locals, origin: string): Promise<string> {
	const site = await published(locals);
	const { collections } = locals.aphexCMS.localAPI;
	const [settings, pages, posts] = await Promise.all([
		collections.siteSettings.get(site.context, { public: true }),
		collections.page.find(site.context, { limit: 1000, public: true }),
		collections.post.find(site.context, {
			select: ['slug', 'date', 'seo'],
			sort: POST_ORDER,
			limit: 5000,
			public: true
		})
	]);

	const blog = `/${blogSlugOf(settings.blogPath)}`;
	const entries: { loc: string; lastmod?: string }[] = [];
	const noIndex = (doc: object) => (doc as { seo?: { noIndex?: boolean } }).seo?.noIndex === true;
	for (const doc of pages.docs) {
		if (typeof doc.slug !== 'string' || noIndex(doc)) continue;
		entries.push({ loc: pagePath(doc.slug), lastmod: liveSince(doc) });
	}
	if (posts.docs.length > 0) {
		// The blog changes when any post does.
		const latest = posts.docs.map(liveSince).filter(Boolean).sort().at(-1);
		entries.push({ loc: blog, lastmod: latest });
	}
	for (const doc of posts.docs) {
		if (typeof doc.slug !== 'string' || noIndex(doc)) continue;
		entries.push({ loc: postPath(doc.slug, blog), lastmod: liveSince(doc) });
	}

	const urls = entries
		.map(
			(entry) =>
				`\t<url><loc>${xml(new URL(entry.loc, origin).href)}</loc>${entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''}</url>`
		)
		.join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** The blog's newest twenty posts, for feed readers and anything that follows a blog. */
export async function rss(locals: App.Locals, origin: string): Promise<string> {
	const site = await published(locals);
	const { collections } = locals.aphexCMS.localAPI;
	const [settings, posts, categories, authors] = await Promise.all([
		collections.siteSettings.get(site.context, { public: true }),
		collections.post.find(site.context, {
			select: ['slug', 'title', 'excerpt', 'date', 'category', 'writer', 'cover'],
			sort: POST_ORDER,
			limit: 20,
			public: true
		}),
		collections.postCategory.find(site.context, { select: ['title'], limit: 200, public: true }),
		collections.postAuthor.find(site.context, { select: ['name'], limit: 200, public: true })
	]);
	await locals.aphexCMS.assetService.injectAssetUrls(site.organization.id, posts.docs);
	const categoryTitle = new Map(categories.docs.map((doc) => [doc.id, doc.title]));
	const authorName = new Map(authors.docs.map((doc) => [doc.id, doc.name]));
	const language = isLanguage(settings.language) ? settings.language : 'en';
	const blog = settings.blogTitle?.trim() || translator(language)('blog');
	const base = `/${blogSlugOf(settings.blogPath)}`;
	const name = settings.name || site.organization.name;

	const items = posts.docs
		.filter((doc) => typeof doc.slug === 'string')
		.map((doc) => {
			const link = new URL(postPath(doc.slug as string, base), origin).href;
			const date = doc.date ? new Date(`${doc.date}T12:00:00Z`).toUTCString() : undefined;
			const category = doc.category?._ref ? categoryTitle.get(doc.category._ref) : undefined;
			const author = doc.writer?._ref ? authorName.get(doc.writer._ref) : undefined;
			const cover = (doc.cover as { asset?: { url?: string; mimeType?: string } } | undefined)
				?.asset;
			return [
				'\t\t<item>',
				`\t\t\t<title>${xml(doc.title)}</title>`,
				`\t\t\t<link>${xml(link)}</link>`,
				`\t\t\t<guid isPermaLink="true">${xml(link)}</guid>`,
				date ? `\t\t\t<pubDate>${date}</pubDate>` : '',
				doc.excerpt ? `\t\t\t<description>${xml(doc.excerpt)}</description>` : '',
				category ? `\t\t\t<category>${xml(category)}</category>` : '',
				author ? `\t\t\t<dc:creator>${xml(author)}</dc:creator>` : '',
				cover?.url
					? `\t\t\t<enclosure url="${xml(new URL(cover.url, origin).href)}" type="${xml(cover.mimeType || 'image/jpeg')}" length="0" />`
					: '',
				'\t\t</item>'
			]
				.filter(Boolean)
				.join('\n');
		})
		.join('\n');

	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
	<channel>
		<title>${xml(`${blog} · ${name}`)}</title>
		<link>${xml(new URL(base, origin).href)}</link>
		<atom:link href="${xml(new URL(`${base}/rss.xml`, origin).href)}" rel="self" type="application/rss+xml" />
		<description>${xml(settings.blogIntro || settings.tagline || name)}</description>
		<language>${xml(language)}</language>
${items}
	</channel>
</rss>
`;
}

/**
 * The site's `/llms.txt`: what the business is, how to reach it, its hours, its
 * pages and prices, for AI assistants. Published content only, and the
 * pages hidden from search stay out of it too.
 */
export async function llms(locals: App.Locals, origin: string): Promise<string> {
	const site = await published(locals);
	const { collections } = locals.aphexCMS.localAPI;
	const [settings, pages, posts] = await Promise.all([
		collections.siteSettings.get(site.context, { public: true }),
		collections.page.find(site.context, { limit: 1000, public: true }),
		collections.post.find(site.context, {
			select: ['slug', 'title', 'excerpt', 'date', 'seo'],
			sort: POST_ORDER,
			limit: 30,
			public: true
		})
	]);

	const language = isLanguage(settings.language) ? settings.language : 'en';
	const noIndex = (doc: { seo?: { noIndex?: boolean } | null }) => doc.seo?.noIndex === true;
	const listed = pages.docs.filter((doc) => typeof doc.slug === 'string' && !noIndex(doc));
	const priceLists: LlmsInput['priceLists'] = [];
	for (const page of listed) {
		for (const block of page.blocks ?? []) {
			if (block._type !== 'priceList') continue;
			priceLists.push({
				heading: block.heading,
				page: page.title,
				path: pagePath(String(page.slug)),
				groups: block.categories
			});
		}
	}
	const blogPath = `/${blogSlugOf(settings.blogPath)}`;

	return llmsText({
		origin,
		name: settings.name || site.organization.name,
		tagline: settings.tagline,
		description: settings.description,
		businessType: settings.businessType,
		phone: settings.phone,
		email: settings.email,
		address: settings.address,
		hours: settings.openingHours,
		hoursNote: settings.hoursNote,
		socials: settings.socials,
		pages: listed.map((doc) => ({
			title: doc.title,
			path: pagePath(String(doc.slug)),
			description: doc.seo?.metaDescription
		})),
		blog: {
			title: settings.blogTitle?.trim() || translator(language)('blog'),
			path: blogPath,
			posts: posts.docs
				.filter((doc) => typeof doc.slug === 'string' && !noIndex(doc))
				.map((doc) => ({
					title: doc.title,
					path: postPath(String(doc.slug), blogPath),
					excerpt: doc.excerpt,
					date: doc.date
				}))
		},
		priceLists
	});
}
