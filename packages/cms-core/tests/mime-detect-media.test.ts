import { describe, expect, it } from 'vitest';
import { detectMimeType, validateFile } from '../src/lib/utils/mime-detect';
import { DEFAULT_ALLOWED_MIME_TYPES } from '../src/lib/utils/file-accept';

const bytes = (...parts: (string | number[])[]) =>
	Buffer.concat(
		parts.map((part) =>
			typeof part === 'string' ? Buffer.from(part, 'latin1') : Buffer.from(part)
		)
	);
const padding = Array(16).fill(0x00);

describe('audio and video detection', () => {
	it.each([
		['an MP3 with an ID3 tag', bytes('ID3', [0x04, 0x00, 0x00], padding), 'audio/mpeg'],
		['a bare MP3 frame', bytes([0xff, 0xfb, 0x90, 0x64], padding), 'audio/mpeg'],
		['AAC in ADTS', bytes([0xff, 0xf1, 0x50, 0x80], padding), 'audio/aac'],
		['WAV', bytes('RIFF', [0x24, 0x08, 0x00, 0x00], 'WAVE', padding), 'audio/wav'],
		['Ogg', bytes('OggS', padding), 'audio/ogg'],
		['FLAC', bytes('fLaC', padding), 'audio/flac'],
		['M4A', bytes([0x00, 0x00, 0x00, 0x20], 'ftypM4A ', padding), 'audio/mp4'],
		['QuickTime', bytes([0x00, 0x00, 0x00, 0x14], 'ftypqt  ', padding), 'video/quicktime'],
		['WebM', bytes([0x1a, 0x45, 0xdf, 0xa3], padding), 'video/webm']
	])('%s', (_name, buffer, expected) => {
		expect(detectMimeType(buffer)).toBe(expected);
	});

	it('still tells a JPEG from an MP3 frame, and WebP from WAV', () => {
		expect(detectMimeType(bytes([0xff, 0xd8, 0xff, 0xe0], padding))).toBe('image/jpeg');
		expect(detectMimeType(bytes('RIFF', [0, 0, 0, 0], 'WEBP', padding))).toBe('image/webp');
	});

	it('lets an MP3 through the default allow-list', () => {
		const result = validateFile(
			bytes('ID3', [0x04, 0x00, 0x00], padding),
			'Demo.mp3',
			'audio/mpeg',
			{
				allowedMimeTypes: [...DEFAULT_ALLOWED_MIME_TYPES]
			}
		);
		expect(result).toMatchObject({ valid: true, detectedMimeType: 'audio/mpeg' });
	});
});
