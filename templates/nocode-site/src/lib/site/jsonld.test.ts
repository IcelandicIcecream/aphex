import { describe, expect, it } from 'vitest';
import { businessJsonLd, faqJsonLd } from './jsonld';
import { pageImage } from './seo';
import type { SiteFrame } from './types';

// Any string, on purpose: saved settings can hold a type the list no longer offers.
const settings = (businessType: string): SiteFrame => ({
	name: 'Acme',
	businessType: businessType as SiteFrame['businessType']
});

describe('businessJsonLd', () => {
	it('keeps a real schema.org type', () => {
		expect(businessJsonLd(settings('Bakery'), 'https://www.acme.com', 'en')['@type']).toBe(
			'Bakery'
		);
	});

	it('replaces a made-up type, which would void the entry', () => {
		expect(
			businessJsonLd(settings('Digital presence and data agency'), 'https://www.acme.com', 'en')[
				'@type'
			]
		).toBe('LocalBusiness');
	});
});

describe('faqJsonLd', () => {
	it('gathers every FAQ block into one FAQPage, skipping unanswered questions', () => {
		const ld = faqJsonLd([
			{
				_type: 'faq',
				items: [{ question: 'Open Sundays?', answer: 'Yes, 9 to 2.' }, { question: 'Parking?' }]
			},
			{ _type: 'hero' },
			{ _type: 'faq', items: [{ question: 'Gluten free?', answer: 'Some loaves.' }] }
		]);
		expect(ld?.['@type']).toBe('FAQPage');
		expect(ld?.mainEntity).toEqual([
			{
				'@type': 'Question',
				name: 'Open Sundays?',
				acceptedAnswer: { '@type': 'Answer', text: 'Yes, 9 to 2.' }
			},
			{
				'@type': 'Question',
				name: 'Gluten free?',
				acceptedAnswer: { '@type': 'Answer', text: 'Some loaves.' }
			}
		]);
	});

	it('is nothing on a page without answers', () => {
		expect(faqJsonLd([{ _type: 'hero' }])).toBeNull();
	});
});

describe('pageImage', () => {
	const picture = (ref: string) => ({ _type: 'image', asset: { _ref: ref } });

	it('never picks a video as the share image', () => {
		const found = pageImage([
			{
				_type: 'hero',
				media: 'video',
				video: { _type: 'file', asset: { _ref: 'clip' } },
				poster: picture('still')
			}
		]);
		expect(found?.asset).toEqual({ _ref: 'still' });
	});

	it('skips the image a video hero has hidden', () => {
		const found = pageImage([
			{ _type: 'hero', media: 'video', image: picture('old') },
			{ _type: 'gallery', images: [picture('next')] }
		]);
		expect(found?.asset).toEqual({ _ref: 'next' });
	});
});
