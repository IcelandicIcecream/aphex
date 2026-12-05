import { describe, expect, it } from 'vitest';
import { schemaTypes } from '.';
import { blocks } from './blocks';

/**
 * A field that a choice shows (a Layout, a "Photo from", a Direction) sits right
 * under that choice, or among the other fields it shows, so picking it reveals
 * the next thing to fill in view, not at the foot of a long form.
 */
type FieldLike = {
	name: string;
	hidden?: unknown;
	fields?: FieldLike[];
	of?: { name?: string; type?: string; fields?: FieldLike[] }[];
};

/** Fields that belong with something else, on purpose. */
const AWAY: Record<string, string> = {
	// Link fields: the label sits between "Link to" and where it goes, in every link.
	linkType: 'every link',
	// The hero's photo overlap is about the photo, so it follows the photo fields.
	'hero.hang': 'with the photo'
};

/**
 * The choices that reveal this field. A field hidden only for one choice
 * (`siblingData.variant === 'single'`) shows by default: nothing reveals it.
 */
function controls(field: FieldLike, fields: FieldLike[]): string[] {
	const source = typeof field.hidden === 'function' ? field.hidden.toString() : '';
	const named = [...source.matchAll(/siblingData\.(\w+)(?!\s*===)/g)].map((match) => match[1]);
	return [...new Set(named)].filter((name) => fields.some((other) => other.name === name));
}

function mentions(field: FieldLike, control: string): boolean {
	return (
		typeof field.hidden === 'function' && field.hidden.toString().includes(`siblingData.${control}`)
	);
}

function strays(type: string, fields: FieldLike[], out: string[], seen = new Set<unknown>()) {
	if (seen.has(fields)) return;
	seen.add(fields);
	fields.forEach((field, at) => {
		for (const control of controls(field, fields)) {
			if (AWAY[control] || AWAY[`${type}.${field.name}`]) continue;
			const from = fields.findIndex((other) => other.name === control);
			// Fields between that the same choice also shows or hides are its group, as
			// are the ones this field also depends on (a scrim over a photo or a video).
			const between = fields
				.slice(Math.min(from, at) + 1, Math.max(from, at))
				.filter((other) => !mentions(other, control) && !mentions(field, other.name));
			if (between.length)
				out.push(
					`${type}: ${field.name} is shown by ${control}, but ${between.map((other) => other.name).join(', ')} sit between`
				);
		}
		if (field.fields) strays(type, field.fields, out, seen);
		for (const member of field.of ?? [])
			if (member.fields) strays(member.name ?? member.type ?? type, member.fields, out, seen);
	});
}

describe('field order', () => {
	it('puts what a choice shows right under it', () => {
		const out: string[] = [];
		for (const type of [...blocks, ...schemaTypes] as {
			name?: string;
			type?: string;
			fields?: FieldLike[];
		}[]) {
			if (type.fields) strays(type.name ?? type.type ?? '?', type.fields, out);
		}
		expect(out).toEqual([]);
	});
});
