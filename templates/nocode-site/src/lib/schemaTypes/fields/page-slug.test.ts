import { describe, expect, it } from 'vitest';
import {
	blogSlugOf,
	checkBlogSlug,
	checkPageSlug,
	DEFAULT_BLOG_SLUG,
	pagePath,
	RESERVED_PAGE_SLUGS
} from './page-slug';
import { match } from '../../../params/sitePath';

describe('checkPageSlug', () => {
	it('accepts ordinary slugs', () => {
		for (const slug of ['home', 'about', 'our-services', 'faq2'])
			expect(checkPageSlug(slug)).toBe(true);
	});

	it('leaves an empty slug to `required`', () => {
		expect(checkPageSlug('')).toBe(true);
		expect(checkPageSlug(undefined)).toBe(true);
	});

	it('refuses the wrong shape', () => {
		for (const slug of ['Our Services', 'a--b', '-a', 'a/b', '_site', 'café']) {
			expect(checkPageSlug(slug)).not.toBe(true);
		}
	});

	it('refuses every path the page route never sees', () => {
		for (const slug of RESERVED_PAGE_SLUGS) {
			expect(checkPageSlug(slug)).not.toBe(true);
			// Same list as the route matcher, so a slug that saves is one that serves. But
			// `blog`: the page route serves the blog (or, once it moves, its redirect).
			expect(match(slug)).toBe(slug === DEFAULT_BLOG_SLUG);
		}
	});
});

describe('checkBlogSlug', () => {
	it('takes one word the site doesn’t keep, and blog itself', () => {
		for (const slug of ['blog', 'news', 'journal', 'from-the-kitchen'])
			expect(checkBlogSlug(slug)).toBe(true);
		for (const slug of ['start', 'api', 'News', 'a/b']) expect(checkBlogSlug(slug)).not.toBe(true);
	});
	it('falls back to blog for a missing or bad one', () => {
		expect(blogSlugOf(undefined)).toBe('blog');
		expect(blogSlugOf('start')).toBe('blog');
		expect(blogSlugOf('news')).toBe('news');
	});
});

describe('pagePath', () => {
	it('serves home at the root', () => {
		expect(pagePath('home')).toBe('/');
		expect(pagePath('about')).toBe('/about');
	});
});
