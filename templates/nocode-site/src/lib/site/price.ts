/**
 * A price as the owner typed it, split for a price-tag lockup: “RM 32.90” is
 * `RM` small, `32` huge, `.90` small. Only a single plain amount splits; “$9 /
 * $14”, “From $70” or “Market price” come back null and are shown as typed.
 */
export interface PriceParts {
	before: string;
	whole: string;
	cents: string;
	after: string;
}

const PRICE = /^\s*([^\d\s.,]{0,4})\s?(\d{1,5})([.,]\d{1,2})?\s?([^\d\s.,/]{0,4})\s*$/u;

export function splitPrice(price: string | null | undefined): PriceParts | null {
	if (!price) return null;
	const match = PRICE.exec(price);
	if (!match) return null;
	const [, before = '', whole, cents = '', after = ''] = match;
	if (before && after) return null;
	return { before, whole, cents, after };
}
