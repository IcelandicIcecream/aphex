import { siteContext as coreSiteContext, type LocalAPIContext } from '@aphexcms/cms-core/server';
import { docHref } from '$lib/utils/link';

/**
 * What the machine-read files are built from: the sitemap, the RSS feed and
 * `llms.txt`. Each reads published content only, never drafts, even during a
 * preview: a feed listing an unpublished post is worse than no feed.
 */
async function published(
	locals: App.Locals
): Promise<{ orgId: string; context: LocalAPIContext } | null> {
	const site = await coreSiteContext(locals).catch(() => null);
	if (!site) return null;
	return {
		orgId: site.organization.id,
		context: { ...site.context, perspective: 'published' }
	};
}

/** For a value going into XML: a slug or title can hold `&`. */
export function xml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&apos;');
}

function iso(value: Date | string | null | undefined): string | undefined {
	if (!value) return undefined;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** The sitemap: every page and post, less those the editor kept out of search. */
export async function sitemap(locals: App.Locals, origin: string): Promise<string | null> {
	const site = await published(locals);
	if (!site) return null;
	const { page, post } = locals.aphexCMS.localAPI.collections;
	const [pages, posts] = await Promise.all([
		page.find(site.context, { limit: 1000, public: true }),
		post.find(site.context, { limit: 1000, public: true })
	]);

	// `home` is already listed as `/`, and a page marked noindex shouldn't be
	// invited: the sitemap and the page's robots meta have to agree.
	const entries: { loc: string; lastmod?: string }[] = [{ loc: '/' }, { loc: '/posts' }];
	for (const doc of pages.docs) {
		if (doc.slug === 'home' || doc.seo?.noIndex) continue;
		const loc = docHref('page', doc.slug);
		if (loc) entries.push({ loc, lastmod: iso(doc._meta?.updatedAt) });
	}
	for (const doc of posts.docs) {
		if (doc.seo?.noIndex) continue;
		const loc = docHref('post', doc.slug);
		if (loc) entries.push({ loc, lastmod: iso(doc._meta?.updatedAt) });
	}

	const urls = entries.map(
		(entry) =>
			`\t<url><loc>${xml(new URL(entry.loc, origin).href)}</loc>${
				entry.lastmod ? `<lastmod>${entry.lastmod}</lastmod>` : ''
			}</url>`
	);
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;
}

/** The newest posts, for the feed and `llms.txt`. */
async function newestPosts(locals: App.Locals, context: LocalAPIContext, limit: number) {
	const { docs } = await locals.aphexCMS.localAPI.collections.post.find(context, {
		limit,
		sort: '-publishedAt',
		public: true
	});
	return docs.filter((doc) => !doc.seo?.noIndex);
}

async function settingsOf(locals: App.Locals, context: LocalAPIContext) {
	return locals.aphexCMS.localAPI.collections.siteSettings
		.get(context, { public: true })
		.catch(() => null);
}

/** The posts' RSS feed: the newest twenty, at `/posts/rss.xml`. */
export async function rss(locals: App.Locals, origin: string): Promise<string | null> {
	const site = await published(locals);
	if (!site) return null;
	const [settings, posts] = await Promise.all([
		settingsOf(locals, site.context),
		newestPosts(locals, site.context, 20)
	]);
	const title = settings?.title || 'Posts';
	const items = posts.map((doc) => {
		const link = new URL(docHref('post', doc.slug) ?? '/posts', origin).href;
		const date = doc._meta?.publishedAt ?? doc._meta?.updatedAt;
		return [
			'\t\t<item>',
			`\t\t\t<title>${xml(doc.title)}</title>`,
			`\t\t\t<link>${xml(link)}</link>`,
			`\t\t\t<guid isPermaLink="true">${xml(link)}</guid>`,
			date ? `\t\t\t<pubDate>${new Date(date).toUTCString()}</pubDate>` : '',
			doc.excerpt ? `\t\t\t<description>${xml(doc.excerpt)}</description>` : '',
			'\t\t</item>'
		]
			.filter(Boolean)
			.join('\n');
	});
	return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
	<channel>
		<title>${xml(title)}</title>
		<link>${xml(new URL('/posts', origin).href)}</link>
		<description>${xml(settings?.description || `The latest from ${title}.`)}</description>
		<atom:link href="${xml(new URL('/posts/rss.xml', origin).href)}" rel="self" type="application/rss+xml" />
${items.join('\n')}
	</channel>
</rss>`;
}

/** One line of Markdown, so a title can't start a heading or break a link. */
function line(value: unknown): string {
	return String(value ?? '')
		.replace(/\s+/g, ' ')
		.replace(/[[\]]/g, '')
		.trim();
}

/**
 * `llms.txt` (llmstxt.org): the site in a page of Markdown for an AI assistant to
 * read: its name and description, then its pages and newest posts as links.
 */
export async function llms(locals: App.Locals, origin: string): Promise<string | null> {
	const site = await published(locals);
	if (!site) return null;
	const [settings, pages, posts] = await Promise.all([
		settingsOf(locals, site.context),
		locals.aphexCMS.localAPI.collections.page.find(site.context, { limit: 200, public: true }),
		newestPosts(locals, site.context, 30)
	]);
	const href = (path: string | null) => new URL(path ?? '/', origin).href;
	const out = [`# ${line(settings?.title) || new URL(origin).host}`, ''];
	if (settings?.description) out.push(`> ${line(settings.description)}`, '');

	const listed = pages.docs.filter((doc) => !doc.seo?.noIndex);
	if (listed.length) {
		out.push('## Pages', '');
		for (const doc of listed) {
			const about = line(doc.seo?.metaDescription);
			out.push(
				`- [${line(doc.title)}](${href(docHref('page', doc.slug))})${about ? `: ${about}` : ''}`
			);
		}
		out.push('');
	}
	if (posts.length) {
		out.push('## Posts', '');
		for (const doc of posts) {
			const about = line(doc.excerpt);
			out.push(
				`- [${line(doc.title)}](${href(docHref('post', doc.slug))})${about ? `: ${about}` : ''}`
			);
		}
		out.push('', `All posts: ${href('/posts')} (RSS: ${href('/posts/rss.xml')})`, '');
	}
	return out.join('\n');
}
