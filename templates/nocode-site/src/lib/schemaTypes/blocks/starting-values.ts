/**
 * What a section starts as when an owner adds it (core's object `initialValue`),
 * so it looks finished from the first moment instead of an empty frame.
 *
 * - A layout that works with nothing else added: no photo (the preview shows
 *   "Add a photo here" where one goes) and no buttons (a button needs a page to
 *   go to, so the owner adds it).
 * - Words that say what goes there, never ones that pass for real: no names,
 *   numbers, prices or quotes a visitor could take as true. Numbers are "00".
 * - Only the main sections: the rest start empty, as before.
 *
 * Every word here is a placeholder: PLACEHOLDERS below lists them, so the site
 * review can say which an owner hasn't replaced yet.
 */

const block = (text: string) => ({
	_type: 'block',
	style: 'normal',
	markDefs: [],
	children: [{ _type: 'span', marks: [], text }]
});

export const STARTING_VALUES: Record<string, Record<string, unknown>> = {
	hero: {
		variant: 'centered',
		eyebrow: 'A few words above the headline',
		heading: 'Your headline, *in a few words*',
		intro: 'One or two sentences on what you do and who it’s for.'
	},
	features: {
		variant: 'grid',
		heading: 'What you offer',
		intro: 'A sentence that leads into the list below.',
		items: [
			['star', 'Something you offer'],
			['heart', 'Another thing you offer'],
			['clock', 'One more thing you offer']
		].map(([name, title]) => ({
			_type: 'featureItem',
			symbol: { name },
			title,
			body: 'A sentence on what it is and why it matters.'
		}))
	},
	mediaText: {
		variant: 'column',
		side: 'right',
		heading: 'A heading for this story',
		body: [
			block(
				'Tell the story behind the photo: what it shows, and why it matters to the people you serve.'
			)
		]
	},
	stats: {
		variant: 'row',
		heading: 'A heading for your numbers',
		items: [0, 1, 2].map(() => ({
			_type: 'statItem',
			value: '00',
			label: 'What this number counts'
		}))
	},
	testimonials: {
		variant: 'cards',
		heading: 'What customers say',
		items: [0, 1, 2].map(() => ({
			_type: 'testimonial',
			quote: 'A few words from a happy customer, in their own words.',
			name: 'Customer’s name',
			detail: 'Where they’re from, or what they came for'
		}))
	},
	faq: {
		variant: 'beside',
		answers: 'open',
		heading: 'Questions',
		items: ['A question customers often ask', 'Another question', 'One more question'].map(
			(question) => ({
				_type: 'faqItem',
				question,
				answer: 'The answer, in a sentence or two.'
			})
		)
	},
	pricing: {
		variant: 'cards',
		heading: 'Prices',
		plans: ['First option', 'Second option', 'Third option'].map((name, i) => ({
			_type: 'plan',
			name,
			description: 'Who this option is for.',
			price: '00',
			features: ['Something included', 'Something else included'],
			...(i === 1 ? { highlighted: true } : {})
		}))
	},
	cta: {
		variant: 'banner',
		heading: 'Ask visitors to take the next step',
		intro: 'One line on why now is a good time.'
	}
};

/** Keys that hold a setting or an icon, not words an owner reads. */
const NOT_WORDS = new Set(['variant', 'side', 'answers', 'style', 'symbol', 'markDefs', 'marks']);

/** Every placeholder string above, to tell an owner which they haven't replaced. */
export const PLACEHOLDERS: ReadonlySet<string> = new Set(
	(function strings(value: unknown): string[] {
		if (typeof value === 'string') return [value];
		if (Array.isArray(value)) return value.flatMap(strings);
		if (!value || typeof value !== 'object') return [];
		return Object.entries(value).flatMap(([key, inner]) =>
			key.startsWith('_') || NOT_WORDS.has(key) ? [] : strings(inner)
		);
	})(STARTING_VALUES)
);
