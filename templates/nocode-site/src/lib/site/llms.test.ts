import { describe, expect, it } from 'vitest';
import { llmsText } from './llms';

const base = {
	origin: 'https://littlefern.aphex.site',
	name: 'Little Fern',
	pages: [],
	priceLists: []
};

describe('llmsText', () => {
	it('is just the name for an empty site', () => {
		expect(llmsText(base)).toBe('# Little Fern\n');
	});

	it('says what the business is, how to reach it and when it is open', () => {
		const text = llmsText({
			...base,
			description: 'A small café in Newtown.',
			businessType: 'CafeOrCoffeeShop',
			address: '12 King St\nNewtown',
			phone: '02 9000 0000',
			hours: [
				{ day: 'monday', closed: true },
				{ day: 'tuesday', opens: '07:00', closes: '15:00' }
			],
			hoursNote: 'Closed on public holidays.'
		});
		expect(text).toContain('> A small café in Newtown.');
		expect(text).toContain('Cafe or coffee shop.');
		expect(text).toContain('- Address: 12 King St, Newtown');
		expect(text).toContain(
			'- Monday: closed\n- Tuesday: 07:00 to 15:00\n\nClosed on public holidays.'
		);
	});

	it('leaves out a generic business type', () => {
		for (const businessType of ['Organization', 'LocalBusiness']) {
			expect(llmsText({ ...base, description: 'Websites.', businessType })).toBe(
				'# Little Fern\n\n> Websites.\n'
			);
		}
	});

	it('links pages and posts on the site’s own address', () => {
		const text = llmsText({
			...base,
			pages: [{ title: 'About [us]', path: '/about', description: 'Who we are.' }],
			blog: {
				title: 'News',
				path: '/blog',
				posts: [{ title: 'New hours', path: '/blog/new-hours', date: '2026-11-01' }]
			}
		});
		expect(text).toContain('- [About us](https://littlefern.aphex.site/about): Who we are.');
		expect(text).toContain(
			'- [New hours](https://littlefern.aphex.site/blog/new-hours): 2026-11-01'
		);
	});

	it('writes out price lists with their prices', () => {
		const text = llmsText({
			...base,
			priceLists: [
				{
					heading: 'Classes',
					page: 'Learn',
					path: '/learn',
					groups: [
						{
							items: [
								{ name: 'Latte art', price: '$90' },
								{ name: 'Pour-over', price: '$40', soldOut: true }
							]
						}
					]
				}
			]
		});
		expect(text).toContain('## Classes (Learn)');
		expect(text).toContain('- Latte art: $90');
		expect(text).toContain('- Pour-over: $40 (not available right now)');
	});

	it('leaves out a price list with nothing on it', () => {
		expect(
			llmsText({ ...base, priceLists: [{ heading: 'Soon', path: '/soon', groups: [] }] })
		).not.toContain('Soon');
	});
});
