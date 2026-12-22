/**
 * A section's hang (schemaTypes/blocks/shared.ts, hangField; site.css,
 * [data-hang]): the stored amount, or nothing. Only the three set amounts reach
 * the page, so nothing stored can write CSS.
 */
export type Hang = 's' | 'm' | 'l';

export const hangOf = (value: unknown): Hang | undefined =>
	value === 's' || value === 'm' || value === 'l' ? value : undefined;

/** The largest of several (a custom section whose columns hang by different amounts). */
export function largestHang(values: unknown[]): Hang | undefined {
	const order: Hang[] = ['l', 'm', 's'];
	return order.find((hang) => values.some((value) => hangOf(value) === hang));
}
