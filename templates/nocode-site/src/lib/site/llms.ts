/**
 * A site's `/llms.txt`: the business in plain Markdown, for AI assistants and
 * answer engines (llmstxt.org). The sitemap tells a crawler where the pages are;
 * this tells an assistant what the business is, when it's open, how to reach it
 * and what it costs, from the owner's own published content, so "is it open on
 * Sunday?" gets the owner's answer rather than a guess.
 */

export type LlmsPriceItem = {
	name?: string;
	description?: string;
	price?: string;
	duration?: string;
	soldOut?: boolean;
};
export type LlmsPriceGroup = { name?: string; note?: string; items?: LlmsPriceItem[] };

export type LlmsInput = {
	origin: string;
	name: string;
	tagline?: string;
	description?: string;
	businessType?: string;
	phone?: string;
	email?: string;
	address?: string;
	hours?: { day?: string; closed?: boolean; opens?: string; closes?: string }[];
	hoursNote?: string;
	socials?: { platform?: string; url?: string }[];
	pages: { title?: string; path: string; description?: string }[];
	blog?: {
		title: string;
		path: string;
		posts: { title?: string; path: string; excerpt?: string; date?: string }[];
	};
	priceLists: { heading?: string; page?: string; path: string; groups?: LlmsPriceGroup[] }[];
};

const DAY_NAMES: Record<string, string> = {
	monday: 'Monday',
	tuesday: 'Tuesday',
	wednesday: 'Wednesday',
	thursday: 'Thursday',
	friday: 'Friday',
	saturday: 'Saturday',
	sunday: 'Sunday'
};

/** One line of text: owners' newlines and runs of spaces collapse. */
function line(value: unknown): string {
	return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

/** Link text that can't close its own brackets. */
function label(value: unknown): string {
	return line(value).replace(/[[\]]/g, '');
}

function link(text: unknown, path: string, origin: string, note?: unknown): string {
	const tail = line(note);
	return `- [${label(text) || path}](${new URL(path, origin).href})${tail ? `: ${tail}` : ''}`;
}

/** Spaced out from camel case: "CafeOrCoffeeShop" reads "Cafe or coffee shop". */
function kind(type: unknown): string {
	const text = line(type);
	// The generic types say nothing a reader can use: a business line of "Organization." is noise.
	if (!text || text === 'LocalBusiness' || text === 'Organization') return '';
	const words = text.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

function priceLines(groups: LlmsPriceGroup[] | undefined): string[] {
	const out: string[] = [];
	for (const group of groups ?? []) {
		const items = (group.items ?? []).filter((item) => line(item.name));
		if (!items.length) continue;
		const heading = line(group.name);
		if (heading) out.push('', `#### ${heading}${line(group.note) ? ` (${line(group.note)})` : ''}`);
		for (const item of items) {
			const time = line(item.duration);
			const price = [line(item.price), time && `(${time})`].filter(Boolean).join(' ');
			const about = line(item.description);
			out.push(
				`- ${line(item.name)}${price ? `: ${price}` : ''}${about ? `. ${about}` : ''}${item.soldOut ? ' (not available right now)' : ''}`
			);
		}
	}
	return out;
}

export function llmsText(site: LlmsInput): string {
	const out: string[] = [`# ${line(site.name)}`];
	const summary = line(site.description) || line(site.tagline);
	if (summary) out.push('', `> ${summary}`);
	const type = kind(site.businessType);
	if (type) out.push('', `${type}.`);

	const contact: string[] = [];
	const address = line(site.address?.replace(/\n+/g, ', '));
	if (address) contact.push(`- Address: ${address}`);
	if (line(site.phone)) contact.push(`- Phone: ${line(site.phone)}`);
	if (line(site.email)) contact.push(`- Email: ${line(site.email)}`);
	for (const social of site.socials ?? []) {
		if (line(social.url))
			contact.push(`- ${label(social.platform) || 'Link'}: ${line(social.url)}`);
	}
	if (contact.length) out.push('', '## Contact', '', ...contact);

	const hours = (site.hours ?? [])
		.map((row) => {
			const day = row.day ? DAY_NAMES[row.day] : undefined;
			if (!day) return '';
			if (row.closed) return `- ${day}: closed`;
			return row.opens && row.closes ? `- ${day}: ${line(row.opens)} to ${line(row.closes)}` : '';
		})
		.filter(Boolean);
	if (hours.length || line(site.hoursNote)) {
		out.push('', '## Opening hours', '');
		out.push(...hours);
		if (line(site.hoursNote)) out.push('', line(site.hoursNote));
	}

	if (site.pages.length) {
		out.push('', '## Pages', '');
		for (const page of site.pages)
			out.push(link(page.title, page.path, site.origin, page.description));
	}

	for (const list of site.priceLists) {
		const items = priceLines(list.groups);
		if (!items.length) continue;
		const title = label(list.heading) || 'Prices';
		out.push(
			'',
			`## ${title}${list.page && label(list.page) !== title ? ` (${label(list.page)})` : ''}`,
			'',
			new URL(list.path, site.origin).href
		);
		out.push(...items);
	}

	if (site.blog && site.blog.posts.length) {
		out.push(
			'',
			`## ${label(site.blog.title)}`,
			'',
			link(site.blog.title, site.blog.path, site.origin, 'all posts')
		);
		for (const post of site.blog.posts) {
			const date = line(post.date);
			out.push(
				link(
					post.title,
					post.path,
					site.origin,
					[date, line(post.excerpt)].filter(Boolean).join('. ')
				)
			);
		}
	}

	return `${out.join('\n').replace(/\n{3,}/g, '\n\n')}\n`;
}
