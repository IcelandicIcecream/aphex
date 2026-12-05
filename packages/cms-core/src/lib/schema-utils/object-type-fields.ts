// schema-utils/object-type-fields.ts
//
// A field typed with a registered object type: `{ name: 'cta', type: 'button' }`,
// where `button` is `{ name: 'button', type: 'object', fields: [...] }`. Array items
// could always name an object type (`of: [{ type: 'button' }]`); this lets a single
// field do the same, instead of copying the object's fields into every schema that
// has a button.
//
// It expands into an ordinary object field with the named type's fields, so the
// engine, the admin, validation and the APIs only ever see `type: 'object'`. The
// field keeps the name in `objectType`, so the type generator can write
// `cta?: Button` rather than a copy of Button's shape. The stored value is the same
// as an inline object's.

import type { Field, ObjectField, SchemaType, TypeReference } from '../types/schemas';

/** The registered object type a field was expanded from, if it was. */
export function objectTypeOf(field: Field): string | undefined {
	const named = (field as { objectType?: unknown }).objectType;
	return typeof named === 'string' ? named : undefined;
}

/**
 * Expand every field typed with a registered object type, through nested objects and
 * array items. What the field itself says (title, description, group, validation,
 * hidden, …) wins over the type's own; the type supplies its fields, fieldsets
 * and title. An object type that contains itself is left as it is, for the
 * schema check to report: it can only nest through an array.
 */
export function expandObjectTypeFields(schemas: SchemaType[]): SchemaType[] {
	const objects = new Map(
		schemas.filter((schema) => schema.type === 'object').map((schema) => [schema.name, schema])
	);
	if (objects.size === 0) return schemas;

	function field(authored: Field, path: ReadonlySet<string>): Field {
		const named = objects.get(authored.type);
		if (named && !path.has(named.name)) {
			const inner = new Set([...path, named.name]);
			const { type: _type, ...own } = authored as Field & Record<string, unknown>;
			return {
				...(named.title ? { title: named.title } : {}),
				...(named.fieldsets ? { fieldsets: named.fieldsets } : {}),
				...own,
				type: 'object',
				fields: named.fields.map((f) => field(f, inner)),
				objectType: named.name
			} as unknown as ObjectField;
		}
		if (authored.type === 'object' && Array.isArray(authored.fields)) {
			return { ...authored, fields: authored.fields.map((f) => field(f, path)) };
		}
		if (authored.type === 'array' && Array.isArray(authored.of)) {
			return { ...authored, of: authored.of.map((member) => item(member, path)) };
		}
		return authored;
	}

	// An array item naming an object type stays a reference to it (that already works,
	// and its items are stored with that `_type`); an inline item's own fields expand.
	function item(member: TypeReference, path: ReadonlySet<string>): TypeReference {
		if (!Array.isArray(member.fields)) return member;
		return { ...member, fields: (member.fields as Field[]).map((f) => field(f, path)) };
	}

	return schemas.map((schema) => ({
		...schema,
		fields: schema.fields.map((f) => field(f, new Set([schema.name])))
	}));
}
