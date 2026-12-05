import { safeHref } from './resolve';
import { isBusinessType } from './business-types';
import type { SiteFrame } from './types';

const DAY: Record<string, string> = {
	monday: 'Monday',
	tuesday: 'Tuesday',
	wednesday: 'Wednesday',
	thursday: 'Thursday',
	friday: 'Friday',
	saturday: 'Saturday',
	sunday: 'Sunday'
};

/**
 * schema.org data for the business, so search engines can show hours, phone and
 * address in results. Built from site settings only: one place, every page.
 */
export function businessJsonLd(settings: SiteFrame, origin: string, language: string) {
	const hours = (settings.openingHours ?? [])
		.filter((row) => !row.closed && row.opens && row.closes && row.day && DAY[row.day])
		.map((row) => ({
			'@type': 'OpeningHoursSpecification',
			dayOfWeek: DAY[row.day!],
			opens: row.opens,
			closes: row.closes
		}));
	const sameAs = (settings.socials ?? []).map((social) => safeHref(social.url)).filter(Boolean);
	const data: Record<string, unknown> = {
		'@context': 'https://schema.org',
		// Saved through the API, it can be anything; a type search engines don't know voids the whole entry.
		'@type': isBusinessType(settings.businessType) ? settings.businessType : 'LocalBusiness',
		name: settings.name,
		url: origin,
		inLanguage: language
	};
	if (settings.description) data.description = settings.description;
	if (settings.phone) data.telephone = settings.phone;
	if (settings.email) data.email = settings.email;
	if (settings.address) data.address = settings.address.replace(/\n+/g, ', ');
	if (settings.logo?.asset?.url) data.logo = new URL(settings.logo.asset.url, origin).toString();
	if (hours.length) data.openingHoursSpecification = hours;
	if (sameAs.length) data.sameAs = sameAs;
	return data;
}

/** The site itself, by name: what search results show as the site's name. */
export function websiteJsonLd(name: string | undefined, origin: string, language: string) {
	return {
		'@context': 'https://schema.org',
		'@type': 'WebSite',
		name,
		url: `${origin}/`,
		inLanguage: language
	};
}

/**
 * Every FAQ block on a page as one FAQPage, since a page may have only one. The
 * answers are in the page's markup too, as search engines require.
 */
export function faqJsonLd(blocks: readonly unknown[]): Record<string, unknown> | null {
	const questions: Record<string, unknown>[] = [];
	for (const block of blocks) {
		if (typeof block !== 'object' || block === null || !('_type' in block) || block._type !== 'faq')
			continue;
		const items = 'items' in block && Array.isArray(block.items) ? block.items : [];
		for (const item of items) {
			if (typeof item !== 'object' || item === null) continue;
			const question =
				'question' in item && typeof item.question === 'string' ? item.question.trim() : '';
			const answer = 'answer' in item && typeof item.answer === 'string' ? item.answer.trim() : '';
			if (!question || !answer) continue;
			questions.push({
				'@type': 'Question',
				name: question,
				acceptedAnswer: { '@type': 'Answer', text: answer }
			});
		}
	}
	return questions.length
		? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: questions }
		: null;
}

/**
 * Where a page sits (Home › Blog › Category › Post), which search results show in
 * place of the bare address. Each step is a name and an absolute URL.
 */
export function breadcrumbJsonLd(steps: readonly { name: string; url: string }[]) {
	return {
		'@context': 'https://schema.org',
		'@type': 'BreadcrumbList',
		itemListElement: steps.map((step, i) => ({
			'@type': 'ListItem',
			position: i + 1,
			name: step.name,
			item: step.url
		}))
	};
}

/** JSON for a `<script>` element: `<` escaped so no value can close it. */
export function scriptJson(value: unknown): string {
	return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** A whole `<script type="application/ld+json">` element, for `{@html}` in a page's head. */
export function jsonLdScript(value: unknown): string {
	return `<script type="application/ld+json">${scriptJson(value)}</script>`;
}

/** The dietary marks schema.org names (RestrictedDiet); the others have no match. */
const DIETS: Record<string, string> = {
	vegan: 'https://schema.org/VeganDiet',
	vegetarian: 'https://schema.org/VegetarianDiet',
	glutenFree: 'https://schema.org/GlutenFreeDiet'
};

type MenuForJsonLd = {
	title?: string;
	intro?: string;
	served?: string;
	cover?: { asset?: { url?: string } | null } | null;
	sections?: readonly {
		name?: string;
		note?: string;
		photos?: unknown;
		items: readonly {
			name?: string;
			description?: string;
			image?: { asset?: { url?: string } | null } | null;
			dietary?: Record<string, boolean | undefined> | null;
		}[];
	}[];
};

/**
 * A menu as schema.org's Menu: its sections and dishes, with what each is and
 * the diets it suits. Prices stay in the markup: a price like "$24" doesn't say
 * which dollar, and an Offer without its currency is one search engines reject.
 */
export function menuJsonLd(menu: MenuForJsonLd, url: string, origin: string, language: string) {
	const absolute = (path: string | undefined) =>
		path ? new URL(path, origin).toString() : undefined;
	const sections = (menu.sections ?? [])
		.filter((section) => !section.photos && section.items.length > 0)
		.map((section) => ({
			'@type': 'MenuSection',
			name: section.name || menu.title,
			...(section.note ? { description: section.note } : {}),
			hasMenuItem: section.items
				.filter((item) => item.name)
				.map((item) => {
					const diets = Object.keys(DIETS)
						.filter((id) => item.dietary?.[id])
						.map((id) => DIETS[id]);
					return {
						'@type': 'MenuItem',
						name: item.name,
						...(item.description ? { description: item.description } : {}),
						...(item.image?.asset?.url ? { image: absolute(item.image.asset.url) } : {}),
						...(diets.length ? { suitableForDiet: diets } : {})
					};
				})
		}));
	return {
		'@context': 'https://schema.org',
		'@type': 'Menu',
		name: menu.title,
		...(menu.intro || menu.served ? { description: menu.intro || menu.served } : {}),
		...(menu.cover?.asset?.url ? { image: absolute(menu.cover.asset.url) } : {}),
		url,
		inLanguage: language,
		hasMenuSection: sections
	};
}
