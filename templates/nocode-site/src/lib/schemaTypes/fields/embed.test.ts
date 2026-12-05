import { describe, expect, it } from 'vitest';
import { embedHostAllowed, embedSrc } from './embed';

describe('embedHostAllowed', () => {
	it.each([
		'https://www.youtube.com/embed/abc',
		'https://youtu.be/abc',
		'https://player.vimeo.com/video/1',
		'https://www.google.com/maps/embed?pb=xyz',
		'https://calendly.com/someone/30min',
		'https://open.spotify.com/embed/playlist/1',
		'https://www.instagram.com/p/C1abc_DEF/',
		'https://form.typeform.com/to/AbC123',
		'https://acme.typeform.com/to/AbC123',
		'https://tally.so/r/w4ZpQ1',
		'https://www.loom.com/share/0123abcd',
		'https://www.tiktok.com/@cafe.name/video/7300000000000000000',
		'https://docs.google.com/forms/d/e/1FAIpQL-abc/viewform'
	])('allows %s', (url) => {
		expect(embedHostAllowed(url)).toBe(true);
	});

	it.each([
		['not https', 'http://www.youtube.com/embed/abc'],
		['unknown host', 'https://evil.example/frame'],
		['lookalike host', 'https://youtube.com.evil.example/x'],
		['suffix lookalike', 'https://notyoutube.com/x'],
		['Google, not Maps', 'https://www.google.com/search?q=x'],
		['another Google subdomain', 'https://accounts.google.com/maps/embed'],
		['an Instagram profile', 'https://www.instagram.com/somecafe/'],
		['Google Docs, not Forms', 'https://docs.google.com/document/d/abc/edit'],
		['a TikTok profile', 'https://www.tiktok.com/@cafe.name'],
		['javascript URL', 'javascript:alert(1)'],
		['not a URL', 'not a url']
	])('refuses %s', (_label, url) => {
		expect(embedHostAllowed(url)).toBe(false);
	});
});

describe('embedSrc', () => {
	it('turns share links into embed pages', () => {
		expect(embedSrc('https://www.instagram.com/reel/C1abc/?igsh=x')).toBe(
			'https://www.instagram.com/reel/C1abc/embed'
		);
		expect(embedSrc('https://tally.so/r/w4ZpQ1')).toBe(
			'https://tally.so/embed/w4ZpQ1?transparentBackground=1'
		);
		expect(embedSrc('https://www.loom.com/share/0123abcd')).toBe(
			'https://www.loom.com/embed/0123abcd'
		);
		expect(embedSrc('https://www.tiktok.com/@cafe.name/video/7300000000000000000')).toBe(
			'https://www.tiktok.com/embed/v2/7300000000000000000'
		);
		expect(embedSrc('https://docs.google.com/forms/d/e/1FAIpQL-abc/viewform')).toBe(
			'https://docs.google.com/forms/d/e/1FAIpQL-abc/viewform?embedded=true'
		);
		expect(embedSrc('https://form.typeform.com/to/AbC123')).toBe(
			'https://form.typeform.com/to/AbC123'
		);
	});
});

describe('checkEmbedUrl', () => {
	it('says in a line what is wrong', async () => {
		const { checkEmbedUrl } = await import('./embed');
		expect(checkEmbedUrl('https://www.facebook.com/somecafe')).toMatch(
			/^facebook\.com can’t be shown here\. Need another\?/
		);
		expect(checkEmbedUrl('https://www.instagram.com/somecafe/')).toMatch(/one post’s link/);
		expect(checkEmbedUrl('http://youtube.com/watch?v=1')).toMatch(/https/);
		expect(checkEmbedUrl('youtube')).toMatch(/isn’t a link/);
		expect(checkEmbedUrl('https://youtu.be/abc')).toBe(true);
	});
});

describe('embedAspect', () => {
	it('fits the link unless the owner chose a shape', async () => {
		const { embedAspect } = await import('./embed');
		expect(embedAspect('https://form.typeform.com/to/AbC', 'auto')).toBe('tall');
		expect(embedAspect('https://www.instagram.com/p/C1/', undefined)).toBe('tall');
		expect(embedAspect('https://docs.google.com/forms/d/e/x/viewform', 'auto')).toBe('tall');
		expect(embedAspect('https://open.spotify.com/playlist/1', 'auto')).toBe('square');
		expect(embedAspect('https://youtu.be/abc', 'auto')).toBe('video');
		expect(embedAspect('https://www.google.com/maps/embed?pb=x', 'auto')).toBe('video');
		expect(embedAspect('https://form.typeform.com/to/AbC', 'video')).toBe('video');
	});
});
