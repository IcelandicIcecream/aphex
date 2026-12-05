import { describe, expect, it } from 'vitest';
import { canonicalUrl } from './canonical';

describe('canonicalUrl', () => {
	it('is the page’s own address, without tracking tags', () => {
		expect(canonicalUrl(new URL('https://www.example.com/about?utm_source=x&fbclid=y#team'))).toBe(
			'https://www.example.com/about'
		);
	});

	it('keeps the blog’s page and category, in a fixed order', () => {
		expect(
			canonicalUrl(new URL('https://www.example.com/blog?utm_source=x&page=2&category=news'))
		).toBe('https://www.example.com/blog?page=2&category=news');
	});

	it('files the blog’s first page as the blog', () => {
		expect(canonicalUrl(new URL('https://www.example.com/blog?page=1'))).toBe(
			'https://www.example.com/blog'
		);
	});
});
