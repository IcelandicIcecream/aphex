import { error } from '@sveltejs/kit';
import { siteContext } from '@aphexcms/cms-core/server';
import type { FormFieldValue } from '@aphexcms/plugin-forms';
import { BLOG_KEY, postPath, resolveLinks, walk, type PageIndex } from '$lib/site/resolve';
import { readingMinutes } from '$lib/site/posts';
import type {
	NavPost,
	PostAuthor,
	PostCard,
	PostCategory,
	PreviewPage,
	PublicForm
} from '$lib/site/types';
import { stegaClean } from '@aphexcms/visual-editing';
import { liveForm, UNPUBLISHED_FORM } from '$lib/site/forms';
import { resolveLook } from '$lib/themes/catalog';
import { isLanguage, translator } from '$lib/themes/i18n';
import { blogSlugOf } from '$lib/schemaTypes/fields/page-slug';

/**
 * Everything a site's pages are drawn from, for the request's site. Reads go
 * through `siteContext`, so the host decides the organization and nothing else
 * can; drafts only with a valid preview token (aphex.config.ts).
 */

type SiteContext = Awaited<ReturnType<typeof siteContext>>;

const MAX_PAGES = 500;
/** Posts links can name (the newest): a link to an older one shows as plain text. */
const MAX_LINKED_POSTS = 500;
/** How many posts a dropdown shows beside its links. */
const NAV_POSTS = 3;
/** The blog's order: newest first, and the latest written first on the same day. */
export const POST_ORDER = ['-date', '-createdAt'];
/** Posts per page of the blog. */
export const POSTS_PER_PAGE = 12;

/** The site's settings, look and page index: what every page shares. */
export async function loadSiteFrame(locals: App.Locals) {
	const site = await siteContext(locals);
	const { organization, context } = site;
	const { collections } = locals.aphexCMS.localAPI;

	// `get` creates an empty settings row the first time a site without one is read:
	// one idempotent write (the id is deterministic). Setup writes settings up front,
	// so a real site never takes that path.
	const [settings, pages, posts] = await Promise.all([
		collections.siteSettings.get(context, { public: true }),
		collections.page.find(context, {
			select: ['slug', 'title'],
			limit: MAX_PAGES,
			public: true
		}),
		collections.post.find(context, {
			select: ['slug', 'title'],
			sort: POST_ORDER,
			limit: MAX_LINKED_POSTS,
			public: true
		})
	]);

	const language = isLanguage(settings.language) ? settings.language : 'en';
	const blogSlug = blogSlugOf((settings as { blogPath?: unknown }).blogPath);
	const blog = `/${blogSlug}`;
	const index: PageIndex = {};
	for (const page of pages.docs) {
		if (typeof page.slug === 'string') {
			index[page.id] = { id: page.id, slug: page.slug, title: page.title ?? page.slug };
		}
	}
	for (const post of posts.docs) {
		if (typeof post.slug === 'string') {
			index[post.id] = {
				id: post.id,
				slug: post.slug,
				title: post.title ?? post.slug,
				path: postPath(post.slug, blog)
			};
		}
	}
	index[BLOG_KEY] = {
		id: BLOG_KEY,
		slug: blogSlug,
		title: blogName(settings.blogTitle, language),
		path: blog
	};
	// Everything in `frame` is sent to every visitor's browser, drawn or not: what's
	// only for the owner and their AI stays here.
	const { id: _id, _meta, brandVoice: _voice, currentWebsite: _website, ...frame } = settings;
	resolveLinks(frame, index);
	// The newest posts, for a dropdown set to show them beside its links. Always in
	// preview, so switching that on shows them before it's saved.
	const preview = locals.previewPerspective === 'draft';
	const wantsPosts = (frame.navItems ?? []).some(
		(item) => stegaClean((item as { beside?: string }).beside) === 'posts'
	);
	const latestPosts: NavPost[] =
		preview || wantsPosts
			? (
					await collections.post.find(context, {
						select: ['slug', 'title', 'cover', 'coverFraming'],
						sort: POST_ORDER,
						limit: NAV_POSTS,
						public: true
					})
				).docs
					.filter((post) => typeof post.slug === 'string' && post.slug)
					.map((post) => ({
						id: post.id,
						title: post.title ?? post.slug!,
						href: postPath(post.slug!, blog),
						image: (post.cover as NavPost['image']) ?? null,
						framing: (post.coverFraming as NavPost['framing']) ?? null
					}))
			: [];
	await Promise.all([
		locals.aphexCMS.assetService.injectAssetUrls(organization.id, frame),
		locals.aphexCMS.assetService.injectAssetUrls(organization.id, latestPosts)
	]);

	return {
		organization: { id: organization.id, name: organization.name, slug: organization.slug },
		settingsId: settings.id,
		settings: frame,
		look: resolveLook(frame),
		language,
		pages: index,
		preview: locals.previewPerspective === 'draft',
		latestPosts,
		/** Where Site settings can be seen working, for its preview; none on the live site. */
		previewPages:
			locals.previewPerspective === 'draft' ? await previewPages(locals, site, blog) : []
	};
}

/**
 * Where Site settings can be seen working: every page, the blog, and a post. The
 * example post follows the site's layout where one does, since any other wouldn't
 * change with it.
 */
async function previewPages(
	locals: App.Locals,
	site: SiteContext,
	blog: string
): Promise<PreviewPage[]> {
	const { page, post } = locals.aphexCMS.localAPI.collections;
	const [pages, posts] = await Promise.all([
		page.find(site.context, { select: ['slug', 'title'], sort: 'title', limit: 50, public: true }),
		post.find(site.context, {
			select: ['slug', 'layout'],
			sort: POST_ORDER,
			limit: 20,
			public: true
		})
	]);
	const others = pages.docs
		.filter((doc) => typeof doc.slug === 'string' && doc.slug && doc.slug !== 'home')
		.map((doc) => ({ title: String(doc.title || doc.slug), path: `/${doc.slug}` }));
	const example = (docs: { slug?: unknown; layout?: unknown }[], siteLayout: string) => {
		const shown = docs.filter((doc) => typeof doc.slug === 'string' && doc.slug);
		return (shown.find((doc) => !doc.layout || doc.layout === siteLayout) ?? shown[0])?.slug;
	};
	const aPost = example(posts.docs, 'site');
	return [
		{ title: 'Home', path: '/' },
		...others,
		{ title: 'Blog', path: blog },
		...(aPost ? [{ title: 'A post', path: postPath(String(aPost), blog) }] : [])
	];
}

/** The page at `path`, ready to draw: links, forms and images resolved. */
export async function loadSitePage(locals: App.Locals, pages: PageIndex, path: string) {
	// Cheap a second time: the hook already looked the organization up.
	const site = await siteContext(locals);
	const { organization, context } = site;
	const slug = path === '' ? 'home' : path.replace(/\/+$/, '');
	const found = await locals.aphexCMS.localAPI.collections.page.find(context, {
		where: { slug: { equals: slug } },
		limit: 1,
		public: true
	});
	const page = found.docs[0];
	if (!page) error(404, 'Not found');

	resolveLinks(page, pages);
	// Forms and posts first: their photos are filled in with the page's.
	await Promise.all([attachForms(locals, site, page), attachPosts(locals, site, page)]);
	await locals.aphexCMS.assetService.injectAssetUrls(organization.id, page);
	return page;
}

/**
 * Every `form` reference inside `value` gets `_form`: the published form, cut down
 * to what a visitor may see. Notification settings (`emails`: addresses, subjects)
 * never leave the server.
 */
async function attachForms(locals: App.Locals, site: SiteContext, value: unknown) {
	const holders: Record<string, unknown>[] = [];
	walk(value, (node) => {
		const ref = node.form as { _ref?: unknown } | undefined;
		if (ref && typeof ref === 'object' && typeof ref._ref === 'string') holders.push(node);
	});
	if (holders.length === 0) return;

	const forms = locals.aphexCMS.localAPI.getCollection('form');
	if (!forms) return;
	const ids = [...new Set(holders.map((node) => (node.form as { _ref: string })._ref))];
	const loaded = new Map<string, PublicForm | null>();
	await Promise.all(
		ids.map(async (id) => {
			// Always the published form: a submission must quote its published hash,
			// so a draft form can't be submitted even in preview.
			const doc = await forms
				.findByID({ ...site.context, perspective: 'published' }, id, { perspective: 'published' })
				.catch(() => null);
			loaded.set(id, doc ? publicForm(id, doc as Record<string, unknown>) : null);
		})
	);
	for (const node of holders) node._form = loaded.get((node.form as { _ref: string })._ref) ?? null;
}

/**
 * One form, as its draft has it, for the form's own preview (routes/site/_v/form).
 * Preview only: a form has no public address. A submission still quotes the
 * published version, so a form never published says so rather than sending.
 */
export async function loadPreviewForm(locals: App.Locals, id: string): Promise<PublicForm> {
	if (locals.previewPerspective !== 'draft') error(404, 'Not found');
	const site = await siteContext(locals);
	const forms = locals.aphexCMS.localAPI.getCollection('form');
	if (!forms) error(404, 'Not found');
	const [published, draft] = await Promise.all([
		forms
			.findByID({ ...site.context, perspective: 'published' }, id, { perspective: 'published' })
			.catch(() => null),
		forms.findByID(site.context, id).catch(() => null)
	]);
	if (!draft && !published) error(404, 'Not found');
	const base: PublicForm = (published
		? publicForm(id, published as Record<string, unknown>)
		: null) ?? {
		id,
		version: UNPUBLISHED_FORM,
		fields: []
	};
	return liveForm(base, draft as Record<string, unknown> | null);
}

function publicForm(id: string, doc: Record<string, unknown>): PublicForm | null {
	const meta = doc._meta as { publishedHash?: string | null; status?: string | null } | undefined;
	if (!meta?.publishedHash || meta.status !== 'published') return null;
	return {
		id,
		version: meta.publishedHash,
		title: typeof doc.title === 'string' ? doc.title : undefined,
		fields: Array.isArray(doc.fields) ? (doc.fields as FormFieldValue[]) : [],
		submitButtonLabel:
			typeof doc.submitButtonLabel === 'string' ? doc.submitButtonLabel : undefined,
		confirmationType: doc.confirmationType === 'redirect' ? 'redirect' : 'message',
		confirmationMessage: Array.isArray(doc.confirmationMessage)
			? (doc.confirmationMessage as PublicForm['confirmationMessage'])
			: undefined,
		redirectUrl: typeof doc.redirectUrl === 'string' ? doc.redirectUrl : undefined
	};
}

/** The blog's name: the owner's, or "Blog" in the site's language. */
function blogName(title: unknown, language: Parameters<typeof translator>[0]): string {
	return typeof title === 'string' && title.trim() ? title.trim() : translator(language)('blog');
}

/** What a list of posts needs from each. The body only for its reading time: a card never carries it. */
const CARD_FIELDS = [
	'slug',
	'title',
	'excerpt',
	'cover',
	'coverFraming',
	'date',
	'category',
	'writer',
	'body'
];

type PostDoc = Record<string, unknown> & { id: string };

/** The site's categories by id, in the request's perspective. */
async function loadCategories(
	locals: App.Locals,
	site: SiteContext
): Promise<Map<string, PostCategory>> {
	const found = await locals.aphexCMS.localAPI.collections.postCategory.find(site.context, {
		limit: 200,
		sort: 'title',
		public: true
	});
	const categories = new Map<string, PostCategory>();
	for (const doc of found.docs) {
		if (typeof doc.slug !== 'string' || !doc.slug) continue;
		categories.set(doc.id, {
			id: doc.id,
			slug: doc.slug,
			title: doc.title || doc.slug,
			description: doc.description ?? undefined
		});
	}
	return categories;
}

/** The site's author profiles by id, their photos' URLs in. */
async function loadAuthors(
	locals: App.Locals,
	site: SiteContext
): Promise<Map<string, PostAuthor>> {
	const found = await locals.aphexCMS.localAPI.collections.postAuthor.find(site.context, {
		limit: 200,
		sort: 'name',
		public: true
	});
	const authors: PostAuthor[] = found.docs
		.filter((doc) => typeof doc.name === 'string' && doc.name.trim())
		.map((doc) => ({
			id: doc.id,
			name: doc.name as string,
			photo: (doc.photo as PostAuthor['photo']) ?? undefined,
			role: doc.role ?? undefined,
			bio: doc.bio ?? undefined
		}));
	await locals.aphexCMS.assetService.injectAssetUrls(site.organization.id, authors);
	return new Map(authors.map((author) => [author.id, author]));
}

/** Who wrote a post: the profile picked on it. */
function writerOf(
	doc: Record<string, unknown>,
	authors: Map<string, PostAuthor>
): PostAuthor | null {
	const id = refId(doc.writer);
	return (id && authors.get(id)) || null;
}

function refId(value: unknown): string | undefined {
	const ref = value as { _ref?: unknown } | null | undefined;
	return ref && typeof ref._ref === 'string' ? ref._ref : undefined;
}

/** A post as a card: its own fields, its category, and its cover's URL. */
async function toCards(
	locals: App.Locals,
	site: SiteContext,
	docs: PostDoc[],
	categories: Map<string, PostCategory>,
	authors?: Map<string, PostAuthor>
) {
	const writers =
		authors ??
		(docs.some((doc) => refId(doc.writer))
			? await loadAuthors(locals, site)
			: new Map<string, PostAuthor>());
	const cards = docs
		.filter((doc) => typeof doc.slug === 'string' && doc.slug)
		.map((doc): PostCard => {
			const categoryId = refId(doc.category);
			return {
				id: doc.id,
				slug: doc.slug as string,
				title: (doc.title as string) || (doc.slug as string),
				excerpt: (doc.excerpt as string | undefined) ?? undefined,
				cover: (doc.cover as PostCard['cover']) ?? undefined,
				coverFraming: (doc.coverFraming as PostCard['coverFraming']) ?? undefined,
				date: (doc.date as string | undefined) ?? undefined,
				author: writerOf(doc, writers)?.name,
				minutes: readingMinutes(doc.body),
				category: categoryId ? (categories.get(categoryId) ?? null) : null
			};
		});
	await locals.aphexCMS.assetService.injectAssetUrls(site.organization.id, cards);
	return cards;
}

/**
 * One page of the blog, newest first (after a featured post), optionally one category's posts. A
 * category that doesn't exist, or a page past the last, is a 404, so a bad link
 * never shows an empty blog.
 */
export async function loadBlog(
	locals: App.Locals,
	options: { page: number; category?: string | null }
) {
	const site = await siteContext(locals);
	const categories = await loadCategories(locals, site);
	const category = options.category
		? ([...categories.values()].find((entry) => entry.slug === options.category) ?? null)
		: null;
	if (options.category && !category) error(404, 'Not found');

	const posts = locals.aphexCMS.localAPI.collections.post;
	// The owner's featured post (Site settings → Blog) goes first on the blog's
	// first page and nowhere else in the list; a category's page ignores it. One
	// that's unpublished or gone is skipped.
	const featuredId = category
		? null
		: ((await locals.aphexCMS.localAPI.collections.siteSettings.get(site.context, { public: true }))
				.featuredPost?._ref ?? null);
	const featured = featuredId
		? ((
				await posts.find(site.context, {
					select: CARD_FIELDS,
					where: { id: { equals: featuredId } },
					limit: 1,
					public: true
				})
			).docs[0] ?? null)
		: null;
	const ahead = featured ? 1 : 0;

	const found = await posts.find(site.context, {
		select: CARD_FIELDS,
		where: category
			? { 'category._ref': { equals: category.id } }
			: featured
				? { id: { not_equals: featured.id } }
				: undefined,
		sort: POST_ORDER,
		limit: POSTS_PER_PAGE - (options.page === 1 ? ahead : 0),
		offset: options.page === 1 ? 0 : (options.page - 1) * POSTS_PER_PAGE - ahead,
		public: true
	});
	if (options.page > 1 && found.docs.length === 0) error(404, 'Not found');
	const docs = options.page === 1 && featured ? [featured, ...found.docs] : found.docs;
	const total = found.totalDocs + ahead;

	// Only the categories that have a post: a filter that leads nowhere is noise.
	const used = await usedCategories(locals, site, categories);
	return {
		posts: await toCards(locals, site, docs as unknown as PostDoc[], categories),
		categories: used,
		category,
		page: options.page,
		pages: Math.max(1, Math.ceil(total / POSTS_PER_PAGE)),
		total
	};
}

/** Categories at least one post (in this perspective) is filed under, A to Z. */
async function usedCategories(
	locals: App.Locals,
	site: SiteContext,
	categories: Map<string, PostCategory>
) {
	if (categories.size === 0) return [];
	const all = await locals.aphexCMS.localAPI.collections.post.find(site.context, {
		select: ['category'],
		limit: 1000,
		public: true
	});
	const ids = new Set(all.docs.map((doc) => refId(doc.category)).filter(Boolean));
	return [...categories.values()].filter((entry) => ids.has(entry.id));
}

/**
 * The post at `/blog/<slug>` (or under the blog's own address), with its category, the posts either side of it
 * (by date) and up to three to read next: its category's newest first, then the
 * blog's newest.
 */
export async function loadPost(locals: App.Locals, pages: PageIndex, slug: string) {
	const site = await siteContext(locals);
	const posts = locals.aphexCMS.localAPI.collections.post;
	const found = await posts.find(site.context, {
		where: { slug: { equals: slug } },
		limit: 1,
		public: true
	});
	const post = found.docs[0] as unknown as
		| (PostDoc & { date?: string; category?: unknown })
		| undefined;
	if (!post) error(404, 'Not found');

	const [categories, authors] = await Promise.all([
		loadCategories(locals, site),
		loadAuthors(locals, site)
	]);
	const author = writerOf(post, authors);
	const categoryId = refId(post.category);
	const category = categoryId ? (categories.get(categoryId) ?? null) : null;
	type PostWhere = NonNullable<Parameters<typeof posts.find>[1]>['where'];
	const near = (where: PostWhere, limit: number) =>
		posts.find(site.context, { select: CARD_FIELDS, where, sort: POST_ORDER, limit, public: true });
	const notThis = { id: { not_equals: post.id } };

	// The posts either side, by the blog's own order. Dates are text in the
	// document, which the database can sort but not compare, so this reads the
	// order (ids only) and picks the neighbours from it.
	const [order, sameCategory, newest] = await Promise.all([
		posts.find(site.context, { select: ['slug'], sort: POST_ORDER, limit: 1000, public: true }),
		category ? near({ ...notThis, 'category._ref': { equals: category.id } }, 3) : null,
		near(notThis, 4)
	]);
	const at = order.docs.findIndex((doc) => doc.id === post.id);
	const sideIds = [
		at > 0 ? order.docs[at - 1].id : null,
		at >= 0 && at < order.docs.length - 1 ? order.docs[at + 1].id : null
	];
	const wanted = sideIds.filter((id): id is string => !!id);
	const sides = wanted.length ? await near({ id: { in: wanted } }, 2) : { docs: [] };
	const byId = new Map((sides.docs as unknown as PostDoc[]).map((doc) => [doc.id, doc]));
	const newerDoc = sideIds[0] ? byId.get(sideIds[0]) : undefined;
	const olderDoc = sideIds[1] ? byId.get(sideIds[1]) : undefined;

	const seen = new Set<string>();
	const next: PostDoc[] = [];
	for (const doc of [...(sameCategory?.docs ?? []), ...newest.docs] as unknown as PostDoc[]) {
		if (next.length === 3 || seen.has(doc.id)) continue;
		seen.add(doc.id);
		next.push(doc);
	}

	resolveLinks(post, pages);
	await locals.aphexCMS.assetService.injectAssetUrls(site.organization.id, post);
	const [readNext, [olderCard], [newerCard]] = await Promise.all([
		toCards(locals, site, next, categories, authors),
		toCards(locals, site, olderDoc ? [olderDoc] : [], categories, authors),
		toCards(locals, site, newerDoc ? [newerDoc] : [], categories, authors)
	]);
	// When the live version last changed: its last publish, as the sitemap says. Not
	// `updatedAt`, which moves with every draft save.
	const meta = found.docs[0]?._meta as { publishedAt?: unknown; updatedAt?: unknown } | undefined;
	const changed = (meta?.publishedAt ?? meta?.updatedAt) as string | number | Date | undefined;
	const modified = changed ? new Date(changed).toISOString() : null;
	return {
		post,
		category,
		author,
		readNext,
		older: olderCard ?? null,
		newer: newerCard ?? null,
		modified
	};
}

/**
 * Every Latest posts block gets `_posts`: the posts it shows, newest first, in
 * the page's own perspective (drafts in preview).
 */
async function attachPosts(locals: App.Locals, site: SiteContext, value: unknown) {
	const holders: Record<string, unknown>[] = [];
	walk(value, (node) => {
		if (node._type === 'postsBlock' || node._type === 'compPosts') holders.push(node);
	});
	if (holders.length === 0) return;

	const posts = locals.aphexCMS.localAPI.collections.post;
	const categories = await loadCategories(locals, site);
	await Promise.all(
		holders.map(async (node) => {
			const count = Math.min(12, Math.max(1, typeof node.count === 'number' ? node.count : 3));
			let docs: PostDoc[];
			if (node.source === 'picked') {
				const ids = (Array.isArray(node.posts) ? node.posts : [])
					.map(refId)
					.filter((id): id is string => !!id);
				const picked = ids.length
					? await posts.find(site.context, {
							select: CARD_FIELDS,
							where: { id: { in: ids } },
							limit: ids.length,
							public: true
						})
					: { docs: [] };
				const byId = new Map((picked.docs as unknown as PostDoc[]).map((doc) => [doc.id, doc]));
				docs = ids.map((id) => byId.get(id)).filter((doc): doc is PostDoc => !!doc);
			} else {
				const categoryId = node.source === 'category' ? refId(node.category) : undefined;
				if (node.source === 'category' && !categoryId) {
					node._posts = [];
					return;
				}
				const found = await posts.find(site.context, {
					select: CARD_FIELDS,
					where: categoryId ? { 'category._ref': { equals: categoryId } } : undefined,
					sort: POST_ORDER,
					limit: count,
					public: true
				});
				docs = found.docs as unknown as PostDoc[];
			}
			node._posts = await toCards(locals, site, docs, categories);
			const categoryId = node.source === 'category' ? refId(node.category) : undefined;
			node._category = categoryId ? (categories.get(categoryId) ?? null) : null;
		})
	);
}
