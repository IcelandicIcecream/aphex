/**
 * The type a site can pick: whole pairings, a heading face and a text face with
 * fixed jobs, never two loose fonts that may not belong together. Taken from the
 * design-taste skill's type library (.agents/skills/design-taste-frontend/library/
 * type.json). A closed list, so a stored value can only name a pairing we know how
 * to load, and the CSS written from it is ours.
 *
 * Served by Bunny Fonts (the Google Fonts catalogue under the same URL scheme,
 * without logging visitors' IPs, which matters for sites with EU or AU visitors).
 */
export interface Face {
	family: string;
	/** Bunny's family id. */
	id: string;
	weights: string;
	fallback: 'sans' | 'serif';
}

export interface Pairing {
	id: string;
	title: string;
	display: Face;
	text: Face;
}

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif';
const SERIF = 'ui-serif, Georgia, "Times New Roman", serif';

const sans = (family: string, weights = '400,500'): Face => ({
	family,
	id: family.toLowerCase().replace(/\s+/g, '-'),
	weights,
	fallback: 'sans'
});
const serif = (family: string, weights = '400,500'): Face => ({
	...sans(family, weights),
	fallback: 'serif'
});
const one = (id: string, family: string): Pairing => ({
	id,
	title: family,
	display: sans(family),
	text: sans(family)
});

export const PAIRINGS: Pairing[] = [
	one('geist', 'Geist'),
	one('host', 'Host Grotesk'),
	one('instrument', 'Instrument Sans'),
	one('hanken', 'Hanken Grotesk'),
	one('schibsted', 'Schibsted Grotesk'),
	one('onest', 'Onest'),
	one('manrope', 'Manrope'),
	one('outfit', 'Outfit'),
	one('albert', 'Albert Sans'),
	one('figtree', 'Figtree'),
	one('work-sans', 'Work Sans'),
	one('nunito', 'Nunito'),
	{
		id: 'funnel',
		title: 'Funnel Display and Funnel Sans',
		display: sans('Funnel Display'),
		text: sans('Funnel Sans')
	},
	{
		id: 'bricolage',
		title: 'Bricolage Grotesque and Figtree',
		display: sans('Bricolage Grotesque'),
		text: sans('Figtree')
	},
	{
		id: 'red-hat',
		title: 'Red Hat Display and Text',
		display: sans('Red Hat Display'),
		text: sans('Red Hat Text')
	},
	{
		id: 'fraunces',
		title: 'Fraunces and Figtree',
		display: serif('Fraunces'),
		text: sans('Figtree')
	},
	{
		id: 'newsreader',
		title: 'Newsreader and Hanken Grotesk',
		display: serif('Newsreader'),
		text: sans('Hanken Grotesk')
	},
	{
		id: 'instrument-serif',
		title: 'Instrument Serif and Sans',
		display: serif('Instrument Serif', '400'),
		text: sans('Instrument Sans')
	},
	{ id: 'lora', title: 'Lora and Nunito Sans', display: serif('Lora'), text: sans('Nunito Sans') },
	{
		id: 'besley',
		title: 'Besley and Albert Sans',
		display: serif('Besley'),
		text: sans('Albert Sans')
	},
	{
		id: 'literata',
		title: 'Literata and Figtree',
		display: serif('Literata'),
		text: sans('Figtree')
	},
	{
		id: 'zilla',
		title: 'Zilla Slab and Rethink Sans',
		display: serif('Zilla Slab'),
		text: sans('Rethink Sans')
	},
	one('archivo', 'Archivo'),
	one('epilogue', 'Epilogue'),
	{
		id: 'garamond',
		title: 'EB Garamond and Jost',
		display: serif('EB Garamond'),
		text: sans('Jost')
	},
	{
		id: 'vollkorn',
		title: 'Vollkorn and Work Sans',
		display: serif('Vollkorn'),
		text: sans('Work Sans')
	},
	// Restaurants (docs/CONCEPTS.md): a hushed serif for fine dining, a fat retro
	// script-like display for diners (one weight only: set headingWeight 400), and a
	// tall condensed sans for menu boards and price tags.
	{
		id: 'cormorant',
		title: 'Cormorant Garamond and Karla',
		display: serif('Cormorant Garamond', '400,500,600'),
		text: sans('Karla')
	},
	{
		id: 'shrikhand',
		title: 'Shrikhand and Outfit',
		display: serif('Shrikhand', '400'),
		text: sans('Outfit', '400,500,600')
	},
	{
		id: 'big-shoulders',
		title: 'Big Shoulders Display and Barlow',
		display: sans('Big Shoulders Display', '600,700,800,900'),
		text: sans('Barlow', '400,500,600')
	}
];

const BY_ID = new Map(PAIRINGS.map((pairing) => [pairing.id, pairing]));

export function pairingById(id: string | undefined): Pairing {
	return (id && BY_ID.get(id)) || PAIRINGS[0];
}

/** A CSS font-family value for a face, with fallbacks. */
export function stack(face: Face): string {
	return `"${face.family}", ${face.fallback === 'serif' ? SERIF : SANS}`;
}

// ---------------------------------------------------------------------------
// Any font: a brand kit may name a family outside the pairings (its own, or the
// nearest free match to it). A name is all we store; it's checked to be a plain
// family name, so it can't carry CSS, and fonts.bunny.net answers any name with
// a stylesheet (an empty one for a family it doesn't have), so a wrong name
// falls back to the stack rather than breaking the page.
// ---------------------------------------------------------------------------

const FONT_NAME = /^[A-Za-z0-9][A-Za-z0-9 ]{1,47}$/;

export function isFontName(value: unknown): value is string {
	return typeof value === 'string' && FONT_NAME.test(value.trim());
}

const SERIF_HINT =
	/serif|slab|garamond|playfair|lora|baskerville|caslon|didot|bodoni|times|georgia|merriweather|crimson|cormorant|spectral|domine|frank ruhl|libre caslon|dm serif|young serif|gloock|abril/i;

/** A face for a family by name: the pairing's own if we know it, else a guess at its fallback. */
export function faceFor(family: string, weights = '300,400,500,600,700,800,900'): Face {
	const name = family.trim();
	for (const pairing of PAIRINGS) {
		for (const face of [pairing.display, pairing.text]) {
			if (face.family.toLowerCase() === name.toLowerCase()) return { ...face, weights };
		}
	}
	const serifLike = SERIF_HINT.test(name) && !/\bsans\b/i.test(name);
	return {
		family: name,
		id: name.toLowerCase().replace(/\s+/g, '-'),
		weights,
		fallback: serifLike ? 'serif' : 'sans'
	};
}

/** The look tokens a site's type comes from. */
export interface TypeTokens {
	fonts: string;
	headingFont?: string;
	bodyFont?: string;
	headingWeight?: string;
}

/** The heading and text faces: the pairing's, with either replaced by a named family. */
export function lookFaces(look: TypeTokens): { heading: Face; body: Face } {
	const pairing = pairingById(look.fonts);
	const weight = look.headingWeight ?? '500';
	const heading = isFontName(look.headingFont)
		? faceFor(look.headingFont)
		: {
				...pairing.display,
				weights: [...new Set([...pairing.display.weights.split(','), weight])].join(',')
			};
	const body = isFontName(look.bodyFont) ? faceFor(look.bodyFont, '400,500,600,700') : pairing.text;
	return { heading, body };
}

/**
 * One stylesheet URL for the faces a look uses, leaving out families the site
 * uploaded itself (`uploaded`, matched by name): those come from @font-face.
 * Null when every face is uploaded.
 */
export function fontStylesheet(look: TypeTokens, uploaded: string[] = []): string | null {
	const own = new Set(uploaded.map((name) => name.trim().toLowerCase()));
	const { heading, body } = lookFaces(look);
	const faces = (heading.id === body.id ? [heading] : [heading, body]).filter(
		(face) => !own.has(face.family.toLowerCase())
	);
	if (faces.length === 0) return null;
	return `https://fonts.bunny.net/css?family=${faces.map((face) => `${face.id}:${face.weights}`).join('|')}&display=swap`;
}
