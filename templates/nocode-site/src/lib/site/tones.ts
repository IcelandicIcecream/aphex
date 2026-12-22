import type { Look } from '$lib/themes/look';

/**
 * Section tones: which of the brand's grounds a section sits on. Rhythm (how a
 * page alternates) is where brands differ most after colour: a bakery's pages
 * breathe on one paper colour, a fintech's alternate white and pale grey, a
 * streetwear label slams black sections between white ones.
 *
 * Each block stores a `tone`; "auto" (or nothing) follows the look's `rhythm`.
 * The renderer wraps each block in an element carrying the tone, and site.css
 * remaps the working colours (--bg, --ink, --accent…) inside it from the
 * brand's, so every block works on every tone without knowing about tones.
 */

export const TONES = ['auto', 'canvas', 'surface', 'accent', 'highlight', 'inverse'] as const;
export type Tone = Exclude<(typeof TONES)[number], 'auto'>;

export const TONE_OPTIONS = [
	{ title: 'Automatic', value: 'auto' },
	{ title: 'Background', value: 'canvas' },
	{ title: 'Second background', value: 'surface' },
	{ title: 'Accent', value: 'accent' },
	{ title: 'Second accent', value: 'highlight' },
	{ title: 'Inverse', value: 'inverse' }
];

/** Blocks that draw their own ground (a CTA's band): "auto" leaves them on the background and out of the alternation. */
const SELF_GROUNDED = new Set(['cta']);
/** Blocks that sit in the seam between two sections (a divider strip): they take the tone above and skip a turn. */
const IN_THE_SEAM = new Set(['divider']);

export interface ToneBlock {
	_type: string;
	tone?: string | null;
}

export interface Placed {
	tone: Tone;
	/**
	 * How this section meets the one above, for the look's edge dividers. A divider
	 * block, and the section after one, are `divided`: the strip is the seam, so no
	 * shaped edge is cut into it or over it.
	 */
	edge: 'first' | 'same' | 'change' | 'divided';
}

function isTone(value: unknown): value is Tone {
	return (
		typeof value === 'string' && value !== 'auto' && (TONES as readonly string[]).includes(value)
	);
}

/** Each block's tone, and how it meets the one above. */
export function placeTones(blocks: ToneBlock[], rhythm: Look['rhythm']): Placed[] {
	const alternate: Tone | null =
		rhythm === 'banded' ? 'surface' : rhythm === 'contrast' ? 'inverse' : null;
	let count = 0;
	let above: Tone = 'canvas';
	const tones = blocks.map((block, index): Tone => {
		const tone = toneOf(block, index);
		above = tone;
		return tone;
	});
	function toneOf(block: ToneBlock, index: number): Tone {
		if (IN_THE_SEAM.has(block._type)) return above;
		if (isTone(block.tone)) return block.tone;
		// The opening section and self-grounded blocks stay on the background.
		if (index === 0 || SELF_GROUNDED.has(block._type) || !alternate) return 'canvas';
		count += 1;
		return count % 2 === 1 ? alternate : 'canvas';
	}
	return tones.map((tone, index) => ({
		tone,
		edge:
			index === 0
				? 'first'
				: IN_THE_SEAM.has(blocks[index]._type) || IN_THE_SEAM.has(blocks[index - 1]._type)
					? 'divided'
					: tones[index - 1] === tone
						? 'same'
						: 'change'
	}));
}
