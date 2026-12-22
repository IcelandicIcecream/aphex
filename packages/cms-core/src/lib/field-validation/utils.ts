import { isEmpty, leftoverPaths } from './new-fields';
import type { ArrayField, Field, SchemaType, TypeReference } from '../types/index';
import { Rule, type ValidationContext } from './rule';
import { normalizeDateFields } from './date-utils';
import { cmsLogger } from '../utils/logger';
import { isFieldVisible } from '../schema-utils/visibility';
import { SKIM_MARK } from './skim-mark';

export interface ValidationError {
	level: 'error' | 'warning' | 'info';
	message: string;
	/**
	 * Which of the two questions this error answers.
	 *
	 * `structural` — the data cannot be interpreted as the schema at all: wrong
	 * JSON shape for the field type, or a key the schema never declared. Never a
	 * legitimate work-in-progress state, so it's rejected on **every** write,
	 * drafts included. This is the class an agent or a bad client produces.
	 *
	 * `content` — the data is the right shape but isn't finished: required fields
	 * missing, ranges exceeded, cross-field invariants unmet. Perfectly legitimate
	 * mid-edit, so it's only enforced at publish.
	 *
	 * Defaults to `content` when unset — the conservative direction, since
	 * mislabelling a rule error as structural would block saving a draft.
	 */
	kind?: 'structural' | 'content';
}

export interface FieldErrors {
	field: string;
	errors: string[];
	kind: 'structural' | 'content';
}

/**
 * What the top-level caller hands document validation. Extends the context a
 * `Rule.custom` validator sees (`document` is set once at the root and carried
 * through recursion) with `schemas`, the registry that lets a named array item
 * type (`{ type: 'cta' }`) be validated against its schema's fields.
 */
export interface DocumentValidationContext extends ValidationContext {
	schemas?: SchemaType[];
	/**
	 * Versions of this document already saved. An undeclared field one of them holds
	 * is a leftover of a field since removed, not a mistake in this write, so it isn't
	 * an error. Publishing passes the draft itself: every field in it was judged when
	 * it was saved.
	 */
	stored?: readonly unknown[];
}

export interface DocumentValidationResult {
	isValid: boolean;
	errors: FieldErrors[];
	/**
	 * The subset of `errors` that no draft may carry. Empty on a merely
	 * incomplete document; non-empty means the payload is malformed.
	 */
	structuralErrors: FieldErrors[];
	normalizedData: Record<string, any>; // Data with dates normalized to ISO
	/** Saved, but worth fixing: an API key wrote to a field marked `deprecated`. */
	warnings?: FieldErrors[];
}

/**
 * Check if a field is required based on its validation rules
 */
export function isFieldRequired(field: Field): boolean {
	if (!field.validation) return false;
	try {
		const validationFn = Array.isArray(field.validation) ? field.validation[0] : field.validation;
		if (!validationFn) return false;
		const rule = validationFn(new Rule());
		return rule.isRequired();
	} catch {
		return false;
	}
}

function describeValue(value: unknown): string {
	if (Array.isArray(value)) return 'an array';
	if (value === null) return 'null';
	if (typeof value === 'object') return 'an object';
	return `a ${typeof value}`;
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
	typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Structural (shape) validation for a field's stored value — the depth=0 write
 * shape. This catches a caller (notably an AI agent over MCP) sending the wrong
 * JSON shape that presence/required checks would miss: a slug as `{ current }`
 * (Sanity's convention — AphexCMS stores slugs as plain strings), or a
 * reference/image missing its `_ref`. Runs before the user's Rule validation
 * and only when a value is meaningfully present (absent/empty is a required-ness
 * concern, handled separately), so optional and half-filled fields are left
 * alone. Returns an error message, or null when the shape is acceptable.
 *
 * Intentionally conservative: only unambiguous mismatches error, and empty
 * placeholders (`''`, an image with no `asset`) are treated as absent so the
 * admin's in-progress edit states don't trip it.
 */
export function validateValueShape(field: Field, value: unknown): string | null {
	// Absent (or an empty-string placeholder for a non-string field) → shape is
	// irrelevant here; presence is enforced by Rule().required().
	if (value === null || value === undefined) return null;

	switch (field.type) {
		case 'string':
		case 'text':
		case 'slug':
		case 'url':
			return typeof value === 'string' ? null : `expected a string, got ${describeValue(value)}`;
		case 'reference':
			if (value === '') return null;
			return isPlainObject(value) && typeof value._ref === 'string'
				? null
				: `expected a reference object { _type: 'reference', _ref: '<documentId>' }, got ${describeValue(value)}`;
		case 'image':
		case 'file': {
			if (value === '') return null;
			if (!isPlainObject(value))
				return `expected an ${field.type} object { _type: '${field.type}', asset: { _type: 'reference', _ref: '<assetId>' } }, got ${describeValue(value)}`;
			if (field.type === 'image' && value.hotspot !== undefined && value.hotspot !== null) {
				const h = value.hotspot;
				const fraction = (n: unknown) =>
					typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
				if (!isPlainObject(h) || !fraction(h.x) || !fraction(h.y))
					return `image hotspot must be { x, y }, each a fraction from 0 to 1 (0.5 is the centre)`;
			}
			// An object with no asset yet is a valid empty/in-progress state.
			if (value.asset === undefined || value.asset === null) return null;
			return isPlainObject(value.asset) && typeof value.asset._ref === 'string'
				? null
				: `${field.type} asset must be { _type: 'reference', _ref: '<assetId>' }`;
		}
		case 'array':
			return Array.isArray(value) ? null : `expected an array, got ${describeValue(value)}`;
		case 'object':
			return isPlainObject(value) ? null : `expected an object, got ${describeValue(value)}`;
		case 'number':
			// `''` is the empty state of a cleared number input, not a value.
			if (value === '') return null;
			return typeof value === 'number' && Number.isFinite(value)
				? null
				: `expected a number, got ${describeValue(value)}`;
		case 'boolean':
			if (value === '') return null;
			return typeof value === 'boolean' ? null : `expected a boolean, got ${describeValue(value)}`;
		default:
			// date/datetime — shape is inseparable from format here, so the
			// existing auto-rules own them.
			return null;
	}
}

/**
 * Find which `of` entry an array item belongs to. Mirrors ArrayField.svelte's own
 * resolution (`ref.name === item._type || ref.type === item._type`). An item
 * carrying an explicit `_type` must match one of the declared entries — an
 * unrecognized `_type` is an error, never silently coerced to some other entry,
 * even when only one type is declared. The single-entry fallback only applies
 * when the item has no `_type` tag at all (untagged items in a single-type array).
 */
export function resolveArrayItemTypeRef(
	of: TypeReference[],
	item: unknown
): TypeReference | undefined {
	if (isPlainObject(item)) {
		// An object item must say what it is. Falling back to the single declared
		// type used to let a `_type`-less row through — it validated, was stored,
		// and then rendered as "Unknown item" in the studio, whose array field
		// identifies rows by `_type`. Primitives (a string array) still resolve by
		// position below.
		if (typeof item._type !== 'string') return undefined;
		return of.find((ref) => ref.name === item._type || ref.type === item._type);
	}
	if (of.length === 1) return of[0];
	return undefined;
}

/**
 * A leaf field error message is always formatted as `Field "<path>" <reason>`
 * (see the bottom of `validateField`). When that message becomes an input to a
 * shallower level of array-item recursion, re-wrapping it verbatim would nest
 * "Field ..." text once per level. Instead, pull the deeper path back out so the
 * caller can extend it into one clean breadcrumb and keep only the reason.
 */
function splitFieldMessage(message: string): { path: string | null; reason: string } {
	const match = message.match(/^Field "([^"]+)"\s*(.*)$/s);
	return match
		? { path: match[1] ?? null, reason: match[2] ?? message }
		: { path: null, reason: message };
}

/**
 * Which item of the array `fieldName` a validator message is about, or null when
 * it's about the array itself (too few items, a duplicate) or another field:
 * `Field "fields[3].name" Required` is item 3 of `fields`.
 */
export function itemIndexOfMessage(message: string, fieldName: string): number | null {
	const { path } = splitFieldMessage(message);
	if (!path || !path.startsWith(`${fieldName}[`)) return null;
	const match = path.slice(fieldName.length).match(/^\[(\d+)\]/);
	return match ? Number(match[1]) : null;
}

/** One failure, with its full path, so a client can place it without parsing prose. */
export interface FieldIssue extends FieldErrors {
	/** The full path, e.g. `layout[2].items[0].title`. `field` stays the top-level name. */
	path: string;
}

/**
 * One entry per failure, with the full path pulled out of the message, so a
 * client can put each error next to its field without parsing prose. `field`
 * stays the top-level name it has always been.
 */
export function toFieldIssues(errors: FieldErrors[]): FieldIssue[] {
	return errors.flatMap((entry) =>
		entry.errors.map((message) => {
			const { path, reason } = splitFieldMessage(message);
			return { field: entry.field, path: path ?? entry.field, errors: [reason], kind: entry.kind };
		})
	);
}

/** "teamGridBlock" -> "Team grid block", for anything without a schema title. */
function humanizeName(name: string): string {
	const words = name
		.replace(/[_-]+/g, ' ')
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.trim()
		.toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

const WRONG_KIND: Record<string, string> = {
	string: 'text',
	number: 'a number',
	boolean: 'yes or no',
	array: 'a list',
	object: 'a group of fields'
};

/** Item types whose type name says nothing to an editor, so an item is just "Item 3". */
const UNTITLED_ITEM_TYPES = new Set([
	'string',
	'text',
	'number',
	'boolean',
	'url',
	'reference',
	'image',
	'file'
]);

/**
 * One validator reason in words an editor can act on. The validator's own text
 * stays as it is, because API clients and agents need the exact shape it names;
 * this is only the rendering for a person. A schema's own `Rule` messages are
 * already written for people and pass through untouched.
 */
function plainReason(reason: string): string {
	const text = reason.trim();
	if (text === 'Required') return 'This is required.';
	const kind = text.match(/^expected an? (string|number|boolean|array|object), got /);
	if (kind?.[1]) {
		return `This has the wrong kind of value (it should be ${WRONG_KIND[kind[1]]}). Clear it and enter it again.`;
	}
	if (/^expected a reference object.*got an empty reference/.test(text)) {
		return 'Nothing was chosen in this row. Choose one, or remove the row.';
	}
	if (/^expected a reference object/.test(text)) {
		return 'This link to another item is broken. Remove it and choose the item again.';
	}
	const asset =
		text.match(/^expected an? (image|file) object/) ?? text.match(/^(image|file) asset must be/);
	if (asset?.[1]) return `This ${asset[1]} couldn't be read. Remove it and choose it again.`;
	if (/is missing a "_type"|which is not one of the declared array item types/.test(text)) {
		return "This item's type isn't recognised, usually because it was made with an older version of the site. Remove it and add it again.";
	}
	if (/^Unknown field "/.test(text)) {
		return "This holds old data from a field that no longer exists. It can't be fixed here, so please ask your web team to clear it.";
	}
	if (
		/^"(style|listItem|level|children|markDefs)" must be|^child\[\d+\]|^markDefs\[\d+\]|Portable Text|"_key"/.test(
			text
		)
	) {
		return "Part of this text has formatting the editor can't read. Delete that paragraph and type it again.";
	}
	return text;
}

/** The fields an object field or inline item declares, if any. */
function childFields(field: Field | undefined): Field[] {
	return field && 'fields' in field && Array.isArray(field.fields) ? field.fields : [];
}

/** The item types an array field declares, if it is one. */
function itemTypes(field: Field | undefined): TypeReference[] | undefined {
	return field?.type === 'array' ? field.of : undefined;
}

/** `layout[2].items[0].title` as the titles an editor sees on screen. */
function describePath(
	tokens: Array<string | number>,
	field: Field | undefined,
	value: unknown,
	schemas: SchemaType[]
): string[] {
	const labels: string[] = [];
	let fields: Field[] = field ? [field] : [];
	let of: TypeReference[] | undefined;
	let current: unknown = field ? { [field.name]: value } : undefined;
	for (const token of tokens) {
		if (typeof token === 'number') {
			const item = Array.isArray(current) ? current[token] : undefined;
			const ref = of ? resolveArrayItemTypeRef(of, item) : undefined;
			const registered =
				ref && !ref.fields ? schemas.find((schema) => schema.name === ref.type) : undefined;
			const named =
				ref && !UNTITLED_ITEM_TYPES.has(ref.type) ? humanizeName(ref.name ?? ref.type) : undefined;
			const title = ref?.title ?? registered?.title ?? named;
			labels.push(title ? `${title} (item ${token + 1})` : `Item ${token + 1}`);
			fields = ref?.fields ?? registered?.fields ?? [];
			of = undefined;
			current = item;
		} else {
			const found = fields.find((candidate) => candidate.name === token);
			labels.push(found?.title ?? humanizeName(token));
			fields = childFields(found);
			of = itemTypes(found);
			current = isPlainObject(current) ? current[token] : undefined;
		}
	}
	return labels;
}

export interface HumanizeOptions {
	/** The top-level field the message is about, for its title and nested titles. */
	field?: Field;
	/** Its name, when the field itself isn't at hand. */
	fieldName?: string;
	/** The field's current value, to name array items by their type. */
	value?: unknown;
	/** Registered schemas, to title named item types (`{ type: 'cta' }`). */
	schemas?: SchemaType[];
	/** Keep the field's own title. Off for a message shown directly under that field. */
	includeRoot?: boolean;
}

/**
 * A validator message as a sentence for a non-technical editor:
 * `Field "layout[2].items[0].title" Required` becomes
 * "Layout › FAQ (item 3) › Question (item 1) › Title: This is required."
 */
export function humanizeValidationMessage(message: string, options: HumanizeOptions = {}): string {
	const { field, fieldName, value, schemas = [], includeRoot = false } = options;
	const { path, reason } = splitFieldMessage(message);
	// The one '; ' the validator writes inside a single reason is this suffix.
	const parts = reason.split('; ').filter((part) => !part.startsWith('declared array item types:'));
	const plain = [...new Set(parts.map(plainReason))].join(' ');
	const root = field?.name ?? fieldName;
	const tokens: Array<string | number> = path
		? [...path.matchAll(/\[(\d+)\]|[^.[\]]+/g)].map((match) =>
				match[1] === undefined ? match[0] : Number(match[1])
			)
		: root
			? [root]
			: [];
	const labels = describePath(tokens, field, value, schemas);
	if (!includeRoot) labels.shift();
	return labels.length > 0 ? `${labels.join(' › ')}: ${plain}` : plain;
}

/**
 * Shape-check a single Portable Text text block (`_type: 'block'`) — `_key`, `children`
 * (spans and/or inline objects), and `markDefs` all need to be the shape
 * portable-text-serializer.ts produces, since nothing else in this write path checks it.
 * A source that isn't the TipTap editor (an agent's `content_patch_fields` call, an
 * imported document) has no other gate before this reaches storage.
 */
function validatePortableTextBlock(
	item: unknown,
	itemPath: string
): Array<{ field: string; errors: string[] }> {
	if (!isPlainObject(item)) {
		return [
			{
				field: itemPath,
				errors: [`expected a Portable Text block object, got ${describeValue(item)}`]
			}
		];
	}

	const errors: string[] = [];

	if (typeof item._key !== 'string' || item._key.length === 0) {
		errors.push('is missing a non-empty "_key"');
	}
	if (item.style !== undefined && typeof item.style !== 'string') {
		errors.push(`"style" must be a string, got ${describeValue(item.style)}`);
	}
	if (item.listItem !== undefined && typeof item.listItem !== 'string') {
		errors.push(`"listItem" must be a string, got ${describeValue(item.listItem)}`);
	}
	if (item.level !== undefined && typeof item.level !== 'number') {
		errors.push(`"level" must be a number, got ${describeValue(item.level)}`);
	}

	if (!Array.isArray(item.children)) {
		errors.push(`"children" must be an array, got ${describeValue(item.children)}`);
	} else {
		item.children.forEach((child, childIndex) => {
			const childLabel = `child[${childIndex}]`;
			if (!isPlainObject(child)) {
				errors.push(`${childLabel} expected an object, got ${describeValue(child)}`);
				return;
			}
			if (typeof child._type !== 'string' || child._type.length === 0) {
				errors.push(`${childLabel} is missing a "_type"`);
			}
			if (typeof child._key !== 'string' || child._key.length === 0) {
				errors.push(`${childLabel} is missing a non-empty "_key"`);
			}
			if (child._type === 'span') {
				if (typeof child.text !== 'string') {
					errors.push(
						`${childLabel} (span) "text" must be a string, got ${describeValue(child.text)}`
					);
				}
				if (child.marks !== undefined && !Array.isArray(child.marks)) {
					errors.push(
						`${childLabel} (span) "marks" must be an array, got ${describeValue(child.marks)}`
					);
				}
			}
		});
	}

	if (item.markDefs !== undefined) {
		if (!Array.isArray(item.markDefs)) {
			errors.push(`"markDefs" must be an array, got ${describeValue(item.markDefs)}`);
		} else {
			item.markDefs.forEach((def, defIndex) => {
				if (!isPlainObject(def)) {
					errors.push(`markDefs[${defIndex}] expected an object, got ${describeValue(def)}`);
					return;
				}
				if (typeof def._type !== 'string' || def._type.length === 0) {
					errors.push(`markDefs[${defIndex}] is missing a "_type"`);
				}
				if (typeof def._key !== 'string' || def._key.length === 0) {
					errors.push(`markDefs[${defIndex}] is missing a non-empty "_key"`);
				}
			});
		}
	}

	return errors.length > 0 ? [{ field: itemPath, errors }] : [];
}

/**
 * One error found inside an array item, still carrying the structural/content
 * distinction. Array-item errors used to be reported as bare `{ field, errors }`,
 * which collapsed to the `content` default at the call site — so an undeclared
 * key or a malformed item inside an array was only caught at publish, while the
 * identical mistake at the top level or inside an object field was rejected on
 * every write. `kind` travels with the error so the boundary is the same at any
 * depth.
 */
interface ItemError {
	field: string;
	errors: string[];
	kind: 'structural' | 'content';
}

/**
 * Recursively validate each array item against the type it resolves to in `of`.
 * This is the check that was previously entirely missing: `validateValueShape`
 * only confirmed the field's value IS an array, never that its items match `of` —
 * so a mistyped or malformed array item (wrong `_type`, missing required nested
 * fields) passed validation silently regardless of whether `of` was well-formed.
 *
 * Named types in `of` that aren't inline objects (`fields` absent) — i.e. a
 * reference to another registered schema by name — are resolved through
 * `context.schemas`, the registry the top-level caller passes in. Without one
 * those items are left unvalidated rather than guessed at.
 */
/** What an image or file value holds besides the fields its schema adds. */
const MEDIA_VALUE_KEYS = new Set(['asset', 'crop', 'hotspot', 'media']);

async function validateArrayItems(
	field: ArrayField,
	items: unknown[],
	context: DocumentValidationContext
): Promise<ItemError[]> {
	const of = field.of ?? [];
	const results: ItemError[] = [];
	// An item's _key is its address (the editor, patch paths, visual editing all
	// find it by key), so two items sharing one make either unreachable. The
	// editor never makes one; a whole list written through the API can.
	const keyAt = new Map<string, number>();

	for (let index = 0; index < items.length; index++) {
		const item = items[index];
		const itemPath = `${field.name}[${index}]`;
		if (isPlainObject(item) && typeof item._key === 'string' && item._key) {
			const first = keyAt.get(item._key);
			if (first === undefined) keyAt.set(item._key, index);
			else
				results.push({
					field: itemPath,
					errors: [
						`has _key "${item._key}", already used by ${field.name}[${first}]: give each item its own _key`
					],
					kind: 'structural'
				});
		}
		const typeRef = resolveArrayItemTypeRef(of, item);

		if (!typeRef) {
			const declared = of.map((t) => t.name ?? t.type).join(', ') || '(none declared)';
			const missingType = isPlainObject(item) && typeof item._type !== 'string';
			const gotType =
				isPlainObject(item) && typeof item._type === 'string' ? item._type : describeValue(item);
			results.push({
				field: itemPath,
				errors: [
					missingType
						? `is missing a "_type"; declared array item types: ${declared}`
						: `has type "${gotType}", which is not one of the declared array item types: ${declared}`
				],
				kind: 'structural'
			});
			continue;
		}

		// Portable Text text blocks (`_type: 'block'`) — the shape the TipTap editor always
		// produces (portable-text-serializer.ts), but nothing an agent-authored patch is bound
		// to. Custom block types (any other `_type` in `of`) fall through to the `typeRef.fields`
		// branch below and get full field validation already; this is the one shape the rest of
		// this function never checked.
		if (typeRef.type === 'block') {
			// Every block check is a shape check.
			for (const err of validatePortableTextBlock(item, itemPath)) {
				results.push({ ...err, kind: 'structural' });
			}
			continue;
		}

		if (typeRef.type === 'reference') {
			if (!isPlainObject(item) || typeof item._ref !== 'string') {
				// A row added in the admin before anything was picked (older editors
				// saved those) is named as such, so its message can say what to do.
				const got =
					isPlainObject(item) && (item._ref === null || item._ref === undefined)
						? 'an empty reference with no "_ref"'
						: describeValue(item);
				results.push({
					field: itemPath,
					errors: [
						`expected a reference object { _type: 'reference', _ref: '<documentId>' }, got ${got}`
					],
					kind: 'structural'
				});
			}
			continue;
		}

		// A named type in `of` (`{ type: 'cta' }`) carries no `fields` of its own;
		// they live on the registered schema. With the registry in
		// `context.schemas` the item is validated against that schema like an
		// inline object — without it, every field inside a page-builder block
		// went unchecked.
		const registered = !typeRef.fields
			? context.schemas?.find((s) => s.name === typeRef.type)
			: undefined;
		const fieldsFor = typeRef.fields ?? registered?.fields;
		if (fieldsFor) {
			if (!isPlainObject(item)) {
				results.push({
					field: itemPath,
					errors: [`expected an object, got ${describeValue(item)}`],
					kind: 'structural'
				});
				continue;
			}
			// An image or file with fields of its own (alt, a caption) holds its asset,
			// crop and hotspot besides them: only the added fields are checked here.
			const checked =
				typeRef.type === 'image' || typeRef.type === 'file'
					? Object.fromEntries(Object.entries(item).filter(([key]) => !MEDIA_VALUE_KEYS.has(key)))
					: item;
			let nested = await validateFieldSet(fieldsFor, checked, context);
			// A registered block's contents were never validated before this
			// registry lookup existed, so stored blocks routinely carry keys from
			// fields their schema has since dropped. Those are harmless to render
			// and impossible to remove from the studio (it only edits declared
			// fields) — failing publish over them would strand every existing page.
			// Everything else (required, types, rules, nested `_type`) stays strict.
			if (registered) {
				nested = nested.filter((err) => !err.errors.every((m) => m.startsWith('Unknown field "')));
			}
			for (const err of nested) {
				for (const rawMessage of err.errors) {
					const { path, reason } = splitFieldMessage(rawMessage);
					results.push({
						field: `${itemPath}.${path ?? err.field}`,
						errors: [reason],
						kind: err.kind
					});
				}
			}
		}
	}

	return results;
}

/**
 * Validate a field value against its validation rules
 */
export async function validateField(
	field: Field,
	value: any,
	context: any = {}
): Promise<{
	isValid: boolean;
	errors: ValidationError[];
}> {
	cmsLogger.debug('[validateField]', `Validating field "${field.name}"`, {
		type: field.type,
		value,
		hasValidation: !!field.validation
	});

	const allErrors: ValidationError[] = [];

	// Structural shape check first: if the value is the wrong JSON shape (e.g. a
	// slug sent as `{ current }`, or a reference without `_ref`), report that and
	// stop — the type-assuming auto-rules and user rules below expect the correct
	// primitive/shape and would otherwise throw or emit confusing errors.
	const shapeError = validateValueShape(field, value);
	if (shapeError) {
		return {
			isValid: false,
			errors: [
				{ level: 'error', message: `Field "${field.name}" ${shapeError}`, kind: 'structural' }
			]
		};
	}

	// Object fields were previously never recursed into: the shape check above only
	// confirms the value IS an object, so a required field nested inside one was
	// silently unenforced and an undeclared key inside one was never seen.
	if (field.type === 'object' && isPlainObject(value) && Array.isArray(field.fields)) {
		const nested = await validateFieldSet(field.fields, value, context);
		for (const err of nested) {
			// Split rather than wrap: a child that is itself an array or object has
			// already formatted its message, and wrapping that again produced
			// `Field "seo.actions" Field "actions[0].text" Required`.
			for (const rawMessage of err.errors) {
				const { path, reason } = splitFieldMessage(rawMessage);
				allErrors.push({
					level: 'error',
					message: `Field "${field.name}.${path ?? err.field}" ${reason}`,
					kind: err.kind
				});
			}
		}
	}

	// Array items are never validated by the shape check above (it only confirms
	// the value IS an array) — recurse into each item against `field.of` here.
	if (field.type === 'array' && Array.isArray(value)) {
		const itemErrors = await validateArrayItems(field, value, context);
		for (const err of itemErrors) {
			allErrors.push({
				level: 'error',
				message: `Field "${err.field}" ${err.errors.join('; ')}`,
				kind: err.kind
			});
		}
	}

	// Add automatic validation for date/datetime/url fields based on type
	if (field.type === 'date') {
		const dateField = field as any;
		const dateFormat = dateField.options?.dateFormat || 'YYYY-MM-DD';
		cmsLogger.debug('[validateField]', `Adding automatic DATE validation for "${field.name}"`, {
			dateFormat
		});

		const autoRule = new Rule().date(dateFormat);
		const markers = await autoRule.validate(value, {
			path: [field.name],
			...context
		});

		allErrors.push(
			...markers.map((marker) => ({
				level: marker.level,
				message: marker.message
			}))
		);
	} else if (field.type === 'datetime') {
		const dateTimeField = field as any;
		const dateFormat = dateTimeField.options?.dateFormat || 'YYYY-MM-DD';
		const timeFormat = dateTimeField.options?.timeFormat || 'HH:mm';
		cmsLogger.debug('[validateField]', `Adding automatic DATETIME validation for "${field.name}"`, {
			dateFormat,
			timeFormat
		});

		const autoRule = new Rule().datetime(dateFormat, timeFormat);
		const markers = await autoRule.validate(value, {
			path: [field.name],
			...context
		});

		allErrors.push(
			...markers.map((marker) => ({
				level: marker.level,
				message: marker.message
			}))
		);
	} else if (field.type === 'url') {
		// Only add automatic URL validation if there's no custom validation
		// This allows custom validation to specify different options (scheme, allowRelative, relativeOnly)
		if (!field.validation) {
			cmsLogger.debug('[validateField]', `Adding automatic URL validation for "${field.name}"`);

			// Automatic URL validation - only validate if there's a value
			if (value && value !== '') {
				const autoRule = new Rule().uri();
				const markers = await autoRule.validate(value, {
					path: [field.name],
					...context
				});

				allErrors.push(
					...markers.map((marker) => ({
						level: marker.level,
						message: marker.message
					}))
				);
			}
		} else {
			cmsLogger.debug(
				'[validateField]',
				`Skipping automatic URL validation for "${field.name}" (has custom validation)`
			);
		}
	}

	// Run user-defined validation rules if present
	if (!field.validation) {
		cmsLogger.debug('[validateField]', `No custom validation rules for "${field.name}"`);
	} else {
		try {
			const validationFunctions = Array.isArray(field.validation)
				? field.validation
				: [field.validation];

			cmsLogger.debug(
				'[validateField]',
				`Field "${field.name}" has ${validationFunctions.length} custom validation function(s)`
			);

			for (const validationFn of validationFunctions) {
				const rule = validationFn(new Rule());

				if (!(rule instanceof Rule)) {
					cmsLogger.error(
						`Validation function for field "${field.name}" did not return a Rule object. Make sure you are chaining validation methods and returning the result.`
					);
					continue;
				}

				const markers = await rule.validate(value, {
					path: [field.name],
					...context
				});

				allErrors.push(
					...markers.map((marker) => ({
						level: marker.level,
						message: marker.message
					}))
				);
			}
		} catch (error) {
			cmsLogger.error('[validateField]', `Validation error for "${field.name}":`, error);
			allErrors.push({ level: 'error', message: 'Validation failed' });
		}
	}

	const isValid = allErrors.filter((e) => e.level === 'error').length === 0;

	cmsLogger.debug('[validateField]', `Field "${field.name}" validation complete`, {
		isValid,
		errors: allErrors
	});

	return { isValid, errors: allErrors };
}

/**
 * Get validation CSS classes for input styling
 */
export function getValidationClasses(hasErrors: boolean): string {
	if (hasErrors) {
		return 'border-destructive border-2';
	}

	// No green styling for success - only show red for errors
	return '';
}

/**
 * Validate a flat set of fields against their values in `data`. Shared by
 * top-level document validation and, recursively, by array-item/nested-object
 * validation — `context.document` carries the full top-level document through
 * either way, since it's set once by the top-level caller and left untouched on
 * recursive calls (so cross-field `Rule.custom((v, { document }) => ...)`
 * validators still see the whole document, not just the nested item).
 */
async function validateFieldSet(
	fields: Field[],
	data: Record<string, any>,
	context: any
): Promise<FieldErrors[]> {
	const validationErrors: FieldErrors[] = [];

	// Keys present in the data but absent from the schema.
	//
	// Everything below walks the *schema's* fields and reads `data[field.name]`,
	// so without this pass an undeclared key is never looked at — it validates
	// clean and is persisted verbatim. That's how an agent writing invented field
	// names silently corrupts a document.
	//
	// Underscore-prefixed keys are structural metadata (`_type`, `_key`, `_ref`),
	// not content, so they're never "unknown".
	/*
	 * Fields hidden by their `hidden` condition are skipped entirely — not
	 * validated, and not counted as undeclared below.
	 *
	 * A hidden required field would otherwise block the save with an error
	 * pointing at a control the editor cannot see, which is unfixable from the UI.
	 * Their stored values are still declared keys, so switching a choice back and
	 * forth doesn't destroy what was typed under the other branch.
	 *
	 * `data` is the sibling scope here — `validateFieldSet` is called once per
	 * object — and `context.document` is the root, matching what the admin
	 * renderer passes. Both go through the same `isFieldVisible`, because two
	 * implementations of "is this field on?" drift into "won't save, won't say
	 * why".
	 */
	const visible = fields.filter((field) => isFieldVisible(field, data, context?.document ?? data));

	const declared = new Set(fields.map((field) => field.name));
	for (const key of Object.keys(data ?? {})) {
		if (key.startsWith('_')) continue;
		if (declared.has(key)) continue;
		// Empty holds nothing to lose, and is what a removed field often leaves behind.
		if (isEmpty(data[key])) continue;
		validationErrors.push({
			field: key,
			errors: [`Unknown field "${key}" — not declared in the schema`],
			kind: 'structural'
		});
	}

	for (const field of visible) {
		const value = data[field.name];

		const result = await validateField(field, value, {
			...context,
			document: context.document !== undefined ? context.document : data,
			// The object this field sits in, so a rule can depend on its siblings
			// ("an account number or an IBAN"). At the top level that's the document.
			parent: data
		});

		if (!result.isValid) {
			const errorEntries = result.errors.filter((e) => e.level === 'error');
			const errorMessages = errorEntries.map((e) => e.message);

			if (errorMessages.length > 0) {
				validationErrors.push({
					field: field.name,
					errors: errorMessages,
					// One structural error makes the whole field structural: the value
					// can't be interpreted, so any content rules reported alongside it
					// are noise anyway.
					kind: errorEntries.some((e) => e.kind === 'structural') ? 'structural' : 'content'
				});
			}
		}
	}

	return validationErrors;
}

/**
 * Validate an entire document's data against a schema
 * This function:
 * 1. Normalizes date fields (converts user format to ISO for storage)
 * 2. Converts ISO dates to user format for validation
 * 3. Validates all fields and returns errors
 * 4. Returns normalized data (with ISO dates) for storage
 *
 * @param schema - The schema type containing field definitions
 * @param data - The document data to validate
 * @param context - Optional context to pass to field validators; pass `schemas`
 *   so items of named array types are validated against their registered schema
 * @returns Validation result with isValid flag, errors, and normalized data
 */
/**
 * Items that are a skim's summary (get_document with `skim`), not the item: saved,
 * one would replace a block's content with its label. Refused on every write.
 */
function skimmedCopies(value: unknown, path = ''): FieldErrors[] {
	if (Array.isArray(value))
		return value.flatMap((item, index) => skimmedCopies(item, `${path}[${index}]`));
	if (!isPlainObject(value)) return [];
	if (SKIM_MARK in value)
		return [
			{
				field: path || 'document',
				errors: [
					`is a skimmed summary (it has "${SKIM_MARK}"), not the item: read it in full with get_document path and write from that`
				],
				kind: 'structural'
			}
		];
	return Object.entries(value).flatMap(([key, item]) =>
		skimmedCopies(item, path ? `${path}.${key}` : key)
	);
}

/** Whether a validator message says a field isn't in the schema, at whatever depth. */
export function isUnknownFieldMessage(message: string): boolean {
	return splitFieldMessage(message).reason.startsWith('Unknown field "');
}

/** The errors, less those about undeclared fields at the given paths. */
function withoutLeftovers(errors: FieldErrors[], leftovers: ReadonlySet<string>): FieldErrors[] {
	if (leftovers.size === 0) return errors;
	return errors.flatMap((error) => {
		const messages = error.errors.filter(
			(message) =>
				!isUnknownFieldMessage(message) ||
				!leftovers.has(splitFieldMessage(message).path ?? error.field)
		);
		return messages.length > 0 ? [{ ...error, errors: messages }] : [];
	});
}

export async function validateDocumentData(
	schema: SchemaType,
	data: Record<string, any>,
	context: DocumentValidationContext = {}
): Promise<DocumentValidationResult> {
	cmsLogger.debug('[validateDocumentData]', 'Starting validation', {
		schemaName: schema.name,
		data
	});

	// Normalize date fields: convert to ISO for storage, user format for validation
	const { normalizedData, dataForValidation } = normalizeDateFields(data, schema);

	cmsLogger.debug('[validateDocumentData]', 'After normalization', {
		normalizedData,
		dataForValidation
	});

	const { stored, ...fieldContext } = context;
	const fieldErrors = await validateFieldSet(schema.fields, dataForValidation, fieldContext);
	const validationErrors = [
		...skimmedCopies(data),
		...(stored?.length
			? withoutLeftovers(fieldErrors, leftoverPaths(schema, data, stored, context.schemas))
			: fieldErrors)
	];

	cmsLogger.debug('[validateDocumentData]', 'Final result', {
		isValid: validationErrors.length === 0,
		errors: validationErrors
	});

	return {
		isValid: validationErrors.length === 0,
		errors: validationErrors,
		structuralErrors: validationErrors.filter((e) => e.kind === 'structural'),
		normalizedData
	};
}
