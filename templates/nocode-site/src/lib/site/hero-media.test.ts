import { describe, expect, it } from 'vitest';
import { heroHasPicture, heroLayout, layoutHasPicture, movingPhotos } from './hero-media';

const file = { asset: { _ref: 'a' } };

describe('hero media', () => {
	it('reads the image for an image hero, ignoring a stored video', () => {
		expect(heroHasPicture({ image: file })).toBe(true);
		expect(heroHasPicture({ media: 'image', video: file })).toBe(false);
	});

	it('reads the video for a video hero, ignoring a stored image', () => {
		expect(heroHasPicture({ media: 'video', video: file })).toBe(true);
		expect(heroHasPicture({ media: 'video', image: file })).toBe(false);
	});

	it('knows which layouts have no picture', () => {
		expect(layoutHasPicture({ variant: 'poster' })).toBe(false);
		expect(layoutHasPicture({ variant: 'split' })).toBe(true);
		expect(layoutHasPicture({})).toBe(true);
	});
});

const has = (image: unknown) => Boolean(image);

describe('movingPhotos', () => {
	it('keeps the photos in order and skips entries without a picture', () => {
		const photos = [
			{ _type: 'heroPhoto', image: 'a', label: 'Kitchen' },
			{ _type: 'heroPhoto' },
			{ _type: 'heroPhoto', image: 'b' }
		];
		expect(movingPhotos(photos, has)).toEqual([
			{ image: 'a', label: 'Kitchen', note: undefined, i: 0 },
			{ image: 'b', label: undefined, note: undefined, i: 2 }
		]);
		expect(movingPhotos(undefined, has)).toEqual([]);
	});
});

describe('heroLayout', () => {
	it('draws a layout’s style: moving photos as cards, words on photo big', () => {
		expect(heroLayout({ variant: 'stream' })).toBe('stream');
		expect(heroLayout({ variant: 'stream', movingStyle: 'cards' })).toBe('parade');
		expect(heroLayout({ variant: 'overlay', wordStyle: 'big' })).toBe('scatter');
		expect(heroLayout({ variant: 'split', wordStyle: 'big' })).toBe('split');
		expect(heroLayout({})).toBe('centered');
	});

	it('still draws pages stored before the two layouts were merged', () => {
		expect(heroLayout({ variant: 'parade' })).toBe('parade');
		expect(heroLayout({ variant: 'scatter' })).toBe('scatter');
		expect(layoutHasPicture({ variant: 'stream', movingStyle: 'cards' })).toBe(false);
	});
});
