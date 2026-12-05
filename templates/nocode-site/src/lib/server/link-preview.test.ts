import { describe, expect, it } from 'vitest';
import { readLinkPreview, webAddress } from './link-preview';

describe('readLinkPreview', () => {
	it('reads Open Graph first, with addresses made absolute', () => {
		const html = `<html><head>
			<title>Fallback</title>
			<meta property="og:title" content="Our new menu &amp; prices">
			<meta property="og:description" content="Twelve new dishes.">
			<meta property="og:site_name" content="Luna Café">
			<meta property="og:image" content="/share.jpg">
			<link rel="icon" href="/favicon.png"><link rel="apple-touch-icon" href="/touch.png">
		</head></html>`;
		expect(readLinkPreview('https://luna.cafe/blog/menu', html)).toEqual({
			url: 'https://luna.cafe/blog/menu',
			title: 'Our new menu & prices',
			description: 'Twelve new dishes.',
			publisher: 'Luna Café',
			thumbnail: 'https://luna.cafe/share.jpg',
			icon: 'https://luna.cafe/touch.png'
		});
	});

	it('falls back to the page title, its description and the host', () => {
		const html = '<title> Hello </title><meta name="description" content="A page.">';
		expect(readLinkPreview('https://www.example.com/', html)).toEqual({
			url: 'https://www.example.com/',
			title: 'Hello',
			description: 'A page.',
			publisher: 'example.com',
			thumbnail: undefined,
			icon: undefined
		});
	});

	it('never takes a script address as a picture', () => {
		const html = '<meta property="og:image" content="javascript:alert(1)">';
		expect(readLinkPreview('https://example.com/', html).thumbnail).toBeUndefined();
	});
});

describe('webAddress', () => {
	it('adds https to a bare address and refuses what isn’t one', () => {
		expect(webAddress('example.com/menu')).toBe('https://example.com/menu');
		expect(webAddress('http://example.com')).toBe('http://example.com/');
		expect(webAddress('mailto:a@b.co')).toBeUndefined();
		expect(webAddress('hello')).toBeUndefined();
	});
});
