/**
 * Type generator for Aphex CMS
 * Generates TypeScript types from schema definitions with module augmentation
 */
import type { SchemaType, Field } from './types/schemas';
import type { CMSPlugin } from './plugins/types';
import { createPartResolver } from './plugins/resolver';
import { isFieldRequired } from './field-validation/utils';
import { toPascalCase } from './utils/string-case';
import { expandObjectTypeFields, objectTypeOf } from './schema-utils/object-type-fields';
import { VALID_FIELD_TYPES } from './schema-utils/validator';

interface MapOptions {
	inArray?: boolean;
	/**
	 * When true, emit the depth=1 resolved shape: singular refs become the
	 * target's raw interface, array-of-refs become `Target[]`, and named
	 * object schemas reference their `*Resolved` variant (since refs inside
	 * the same document tree all resolve at depth=1).
	 */
	resolved?: boolean;
	/** Parent schema name — used to look up block content field info. */
	parentSchemaName?: string;
	/** Collected block content field info for union typing. */
	blockContentFields?: BlockContentFieldInfo[];
	/**
	 * The `_type` an inline object array item is stored with (its `name`, else its
	 * `type`), emitted as a literal so a union of items narrows on `_type`.
	 */
	arrayItemTag?: string;
}

/**
 * The `_type` an inline object array entry's items are stored with, or null when
 * the entry isn't an inline object. Mirrors how ArrayField and validation pick an
 * entry for an item (`ref.name === item._type || ref.type === item._type`): an
 * entry written `{ type: 'hero', fields }` stores `hero`, one written
 * `{ type: 'object', name: 'linkItem', fields }` stores `linkItem`.
 */
function inlineObjectTag(item: { type: string; name?: string; fields?: unknown }): string | null {
	if (!Array.isArray(item.fields)) return null;
	return item.name ?? item.type;
}

/** A string as a TypeScript string literal type. */
function literal(value: string): string {
	return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/**
 * The values a string field's `list` allows, for a union of literals: every
 * option, and with a `DependentList` every option of every branch. Null when
 * the field has no list (or an empty one), which stays `string`.
 */
function listValues(field: Field): string[] | null {
	const list = (field as { list?: unknown }).list;
	const flat = Array.isArray(list)
		? list
		: list && typeof list === 'object' && 'options' in list
			? Object.values((list as { options: Record<string, unknown[]> }).options).flat()
			: [];
	const values = [
		...new Set(
			flat
				.map((item) => (typeof item === 'string' ? item : (item as { value?: unknown })?.value))
				.filter((value): value is string => typeof value === 'string')
		)
	];
	return values.length > 0 ? values : null;
}

/**
 * Map Aphex field types to TypeScript types
 */
function mapFieldTypeToTS(
	field: Field,
	schemaMap: Map<string, SchemaType>,
	opts: MapOptions = {}
): string {
	const {
		inArray = false,
		resolved = false,
		parentSchemaName,
		blockContentFields,
		arrayItemTag
	} = opts;
	switch (field.type) {
		case 'string': {
			const values = listValues(field);
			if (values) return values.map(literal).join(' | ');
			return 'string';
		}
		case 'text':
		case 'slug':
		case 'url':
			return 'string';
		case 'number':
			return 'number';
		case 'boolean':
			return 'boolean';
		case 'date':
			// Dates are stored as ISO date strings (YYYY-MM-DD)
			return 'string';
		case 'datetime':
			// Datetimes are stored as ISO datetime strings in UTC (YYYY-MM-DDTHH:mm:ssZ)
			return 'string';
		case 'image':
			// Image fields store a Sanity-style value: { _type: 'image', asset: { _type: 'reference', _ref } }
			return 'ImageValue';
		case 'file':
			// File fields mirror image: { _type: 'file', asset: { _type: 'reference', _ref } }
			return 'FileValue';
		case 'array': {
			if (!('of' in field) || !field.of || field.of.length === 0) {
				return 'unknown[]';
			}
			if (field.of.some((item) => item.type === 'block')) {
				if (parentSchemaName && blockContentFields) {
					const info = blockContentFields.find(
						(f) => f.schemaName === parentSchemaName && f.fieldName === field.name
					);
					if (info) return getBlockContentArrayType(info);
				}
				return 'PortableTextBlock[]';
			}
			// Map each array item type. Items get `_key?` injected at runtime by
			// ArrayField for stable DnD ordering; reflect that in the type.
			const types = field.of
				.map((item) => {
					// Reference array item: stored as { _type: 'reference', _ref, _key }.
					// Raw mode → Reference<Target>; resolved mode → Target (the raw
					// target — at depth=1 the resolver doesn't recurse into the
					// fetched docs, so their inner refs stay raw).
					if (item.type === 'reference') {
						const to = (item as any).to as Array<{ type: string }> | undefined;
						const targets =
							to
								?.map((t) => {
									const target = schemaMap.get(t.type);
									return target ? toPascalCase(t.type) : null;
								})
								.filter((s): s is string => !!s) ?? [];
						if (targets.length === 0) {
							return resolved ? 'unknown' : 'Reference<unknown>';
						}
						const union = targets.join(' | ');
						if (resolved) {
							return targets.length === 1 ? targets[0]! : `(${union})`;
						}
						return targets.length === 1 ? `Reference<${targets[0]}>` : `Reference<${union}>`;
					}
					// Inline object: `{ type: 'object', name, fields }`, or a page-builder
					// block declared in place as `{ type: 'hero', fields }`. The second used
					// to fall through to `unknown` (its `type` is neither a field type nor a
					// schema), which dropped it and typed the whole array `unknown[]`.
					// Checked before the registry, as `getArrayTypes` does: an entry with
					// its own `fields` is that object, whatever its `type` also names.
					const tag = inlineObjectTag(item);
					if (tag !== null) {
						return mapFieldTypeToTS({ ...(item as Field), type: 'object' } as Field, schemaMap, {
							inArray: true,
							resolved,
							arrayItemTag: tag
						});
					}
					// Named object schema — refs inside it are part of the same
					// document tree, so in resolved mode point at the *Resolved
					// variant (only if it actually has refs; otherwise no Resolved
					// variant was emitted). Items are stored with the schema's name.
					const refSchema = schemaMap.get(item.type);
					if (refSchema && refSchema.type === 'object') {
						const useResolved = resolved && hasReferences(refSchema, schemaMap);
						const name = toPascalCase(item.type) + (useResolved ? 'Resolved' : '');
						return `(${name} & { _type: ${literal(item.type)}; _key?: string })`;
					}
					// Primitive — recurse, propagating resolved.
					return mapFieldTypeToTS(item as Field, schemaMap, { inArray: true, resolved });
				})
				.filter((t) => t !== 'unknown');
			if (types.length === 0) {
				return 'unknown[]';
			}
			return types.length === 1 ? `${types[0]}[]` : `Array<${types.join(' | ')}>`;
		}
		case 'object': {
			if (!('fields' in field) || !field.fields) {
				return 'Record<string, unknown>';
			}
			// Written as a registered object type (`type: 'button'`): its interface, not a copy.
			const named = !inArray ? objectTypeOf(field) : undefined;
			const namedSchema = named ? schemaMap.get(named) : undefined;
			if (namedSchema && namedSchema.type === 'object') {
				const useResolved = resolved && hasReferences(namedSchema, schemaMap);
				return toPascalCase(namedSchema.name) + (useResolved ? 'Resolved' : '');
			}
			// Generate inline interface for object fields. When this object is
			// itself an array item, prepend `_key?` (added by the editor) and its
			// `_type`, which validation requires on every object item.
			const arrayMeta = inArray
				? arrayItemTag
					? `  _type: ${literal(arrayItemTag)};\n  _key?: string;\n`
					: '  _key?: string;\n  _type?: string;\n'
				: '';
			const props = field.fields
				.map((f) => {
					const tsType = mapFieldTypeToTS(f, schemaMap, { resolved });
					const optional = isFieldOptional(f) ? '?' : '';
					return `  ${f.name}${optional}: ${tsType};`;
				})
				.join('\n');
			return `{\n${arrayMeta}${props}\n}`;
		}
		case 'reference': {
			const to = (field as any).to as Array<{ type: string }> | undefined;
			const targets =
				to
					?.map((t) => (schemaMap.get(t.type) ? toPascalCase(t.type) : null))
					.filter((s): s is string => !!s) ?? [];
			if (resolved) {
				// At depth=1 the ref is replaced with the target as a direct read returns it.
				if (targets.length === 0) return 'unknown';
				return targets.length === 1 ? targets[0]! : targets.join(' | ');
			}
			// Raw: stored as { _type: 'reference', _ref } — same shape as array items.
			if (targets.length === 0) return 'Reference<unknown>';
			const union = targets.join(' | ');
			return targets.length === 1 ? `Reference<${targets[0]!}>` : `Reference<${union}>`;
		}
		default:
			return 'unknown';
	}
}

/**
 * The depth=0 write shape (TypeScript type string) for a single field, e.g.
 * `string` for a slug, `Reference<author>` for a reference, `ImageValue` for an
 * image. Same mapping `generate-types` uses to emit `generated-types.ts`, so
 * agent-facing schema introspection (MCP `get_schema`) can derive value shapes
 * from the one source of truth instead of hand-authoring a parallel list.
 */
export function fieldWriteShape(field: Field, schemas: SchemaType[]): string {
	const schemaMap = new Map<string, SchemaType>(schemas.map((s) => [s.name, s]));
	return mapFieldTypeToTS(field, schemaMap, {});
}

/**
 * Whether a field may be absent from stored data. A required field is optional
 * too when it can be hidden: validation skips a hidden field (`isFieldVisible`),
 * so a document saved while it was hidden doesn't have it.
 */
function isFieldOptional(field: Field): boolean {
	return !isFieldRequired(field) || (field.hidden !== undefined && field.hidden !== false);
}

// ============================================================================
// Block Content (Portable Text) type generation
// ============================================================================

interface BlockTypeInfo {
	name: string;
	interfaceName: string;
	fields: Field[];
}

interface BlockContentFieldInfo {
	schemaName: string;
	fieldName: string;
	mapTypeName: string;
	blockTypes: BlockTypeInfo[];
	inlineTypes: BlockTypeInfo[];
	annotations: BlockTypeInfo[];
	hasImage: boolean;
}

function generateBlockTypeInterface(info: BlockTypeInfo): string {
	const props = info.fields
		.map((f) => {
			const tsType = mapFieldTypeToTS(f, new Map(), {});
			const optional = isFieldOptional(f) ? '?' : '';
			return `  ${f.name}${optional}: ${tsType};`;
		})
		.join('\n');
	return `export interface ${info.interfaceName} {\n  _type: '${info.name}';\n  _key: string;\n${props}\n}`;
}

function collectBlockContentFields(
	schemas: SchemaType[],
	schemaMap: Map<string, SchemaType>
): {
	fields: BlockContentFieldInfo[];
	allBlockTypes: Map<string, BlockTypeInfo>;
} {
	const allBlockTypes = new Map<string, BlockTypeInfo>();
	const fields: BlockContentFieldInfo[] = [];

	for (const schema of schemas) {
		for (const field of schema.fields) {
			if (field.type !== 'array' || !('of' in field) || !field.of) continue;
			const blockDef = field.of.find((item) => item.type === 'block');
			if (!blockDef) continue;

			const mapTypeName = `${toPascalCase(schema.name)}${toPascalCase(field.name)}Types`;
			const blockTypes: BlockTypeInfo[] = [];
			const inlineTypes: BlockTypeInfo[] = [];
			const annotations: BlockTypeInfo[] = [];
			let hasImage = false;

			for (const item of field.of) {
				if (item.type === 'block') continue;
				if (item.type === 'image') {
					hasImage = true;
					continue;
				}

				const existing = schemaMap.get(item.type);
				const itemFields = (item as any).fields || existing?.fields || [];
				const interfaceName = toPascalCase(item.type) + 'Block';

				const info: BlockTypeInfo = {
					name: item.type,
					interfaceName,
					fields: itemFields
				};

				if (!allBlockTypes.has(item.type)) {
					allBlockTypes.set(item.type, info);
				}
				blockTypes.push(info);
			}

			const blockOfItems = (blockDef as any).of as
				| Array<{ type: string; title?: string; fields?: Field[] }>
				| undefined;
			if (blockOfItems) {
				for (const item of blockOfItems) {
					const existing = schemaMap.get(item.type);
					const itemFields = item.fields || existing?.fields || [];
					const interfaceName = toPascalCase(item.type) + 'Inline';

					const info: BlockTypeInfo = {
						name: item.type,
						interfaceName,
						fields: itemFields
					};

					if (!allBlockTypes.has(`inline:${item.type}`)) {
						allBlockTypes.set(`inline:${item.type}`, info);
					}
					inlineTypes.push(info);
				}
			}

			const markAnnotations = (blockDef as any).marks?.annotations as
				| Array<{ name: string; title?: string; fields?: Field[] }>
				| undefined;
			if (markAnnotations) {
				for (const ann of markAnnotations) {
					const interfaceName = toPascalCase(ann.name) + 'Annotation';
					const info: BlockTypeInfo = {
						name: ann.name,
						interfaceName,
						fields: ann.fields || []
					};

					if (!allBlockTypes.has(`annotation:${ann.name}`)) {
						allBlockTypes.set(`annotation:${ann.name}`, info);
					}
					annotations.push(info);
				}
			}

			fields.push({
				schemaName: schema.name,
				fieldName: field.name,
				mapTypeName,
				blockTypes,
				inlineTypes,
				annotations,
				hasImage
			});
		}
	}

	return { fields, allBlockTypes };
}

function generateBlockContentTypes(
	allBlockTypes: Map<string, BlockTypeInfo>,
	fields: BlockContentFieldInfo[]
): string {
	if (fields.length === 0) return '';

	const sections: string[] = [];

	// Standalone interfaces (deduped)
	const interfaces: string[] = [];
	for (const [, info] of allBlockTypes) {
		interfaces.push(generateBlockTypeInterface(info));
	}

	// Image block (built-in)
	const hasAnyImage = fields.some((f) => f.hasImage);
	if (hasAnyImage) {
		// `asset` borrows the document-level image field's type rather than restating
		// a bare `{ _ref, _type }`. They are the same value at runtime — asset
		// injection writes url/alt/width/height/srcset onto both — and spelling only
		// the reference here made `image.asset.srcset` a type error inside rich text
		// while the identical read compiled on a document field. The same fix was
		// already applied to `ImageValue` itself; this is the half that was missed.
		// (`ImageValue` in the body is what triggers its import below.)
		interfaces.push(`export interface PortableTextImageBlock {
  _type: 'image';
  _key: string;
  asset?: ImageValue['asset'];
  alt?: string;
}`);
	}

	if (interfaces.length > 0) {
		sections.push(interfaces.join('\n\n'));
	}

	// Per-field mapped types for indexed access
	for (const field of fields) {
		const entries: string[] = [];

		for (const bt of field.blockTypes) {
			entries.push(`  ${bt.name}: ${bt.interfaceName};`);
		}
		if (field.hasImage) {
			entries.push(`  image: PortableTextImageBlock;`);
		}
		for (const it of field.inlineTypes) {
			entries.push(`  ${it.name}: ${it.interfaceName};`);
		}
		for (const ann of field.annotations) {
			entries.push(`  ${ann.name}: ${ann.interfaceName};`);
		}

		if (entries.length > 0) {
			sections.push(`export interface ${field.mapTypeName} {\n${entries.join('\n')}\n}`);
		}
	}

	return sections.join('\n\n');
}

function getBlockContentArrayType(field: BlockContentFieldInfo): string {
	const types = ['PortableTextBlock'];
	for (const bt of field.blockTypes) {
		types.push(bt.interfaceName);
	}
	if (field.hasImage) {
		types.push('PortableTextImageBlock');
	}
	if (types.length === 1) return 'PortableTextBlock[]';
	return `Array<\n    | ${types.join('\n    | ')}\n  >`;
}

/**
 * Generate TypeScript interface for a schema type. When `resolved` is true,
 * emits the depth=1 shape (refs swapped for their targets) under the name
 * `<Name>Resolved`.
 */
function generateInterface(
	schema: SchemaType,
	schemaMap: Map<string, SchemaType>,
	resolved = false,
	blockContentFields?: BlockContentFieldInfo[]
): string {
	const interfaceName = toPascalCase(schema.name) + (resolved ? 'Resolved' : '');
	const fields = schema.fields
		.map((field) => {
			const tsType = mapFieldTypeToTS(field, schemaMap, {
				resolved,
				parentSchemaName: schema.name,
				blockContentFields
			});
			const optional = isFieldOptional(field) ? '?' : '';

			// Build comment with description and format information
			let comment = '';
			const needsComment = field.description || field.type === 'date' || field.type === 'datetime';
			if (needsComment) {
				const parts: string[] = [];

				if (field.description) {
					parts.push(field.description);
				}

				if (field.type === 'date') {
					const dateField = field as any;
					const format = dateField.options?.dateFormat || 'YYYY-MM-DD';
					parts.push(`@format ISO date string (YYYY-MM-DD) - displays as ${format}`);
				} else if (field.type === 'datetime') {
					const dateTimeField = field as any;
					const dateFormat = dateTimeField.options?.dateFormat || 'YYYY-MM-DD';
					const timeFormat = dateTimeField.options?.timeFormat || 'HH:mm';
					parts.push(
						`@format ISO datetime string in UTC (YYYY-MM-DDTHH:mm:ssZ) - displays as ${dateFormat} ${timeFormat}`
					);
				}

				if (parts.length > 0) {
					comment = `  /**\n   * ${parts.join('\n   * ')}\n   */\n`;
				}
			}

			return `${comment}  ${field.name}${optional}: ${tsType};`;
		})
		.join('\n');

	// Add id and _meta fields for document types, _type for object types
	const isDocument = schema.type === 'document';
	let finalFields: string;
	if (isDocument) {
		finalFields = `  /** Document ID */
  id: string;
${fields}
  /** Document metadata */
  _meta?: {
    type: string;
    status: 'draft' | 'published';
    organizationId: string;
    createdAt: Date | null;
    updatedAt: Date | null;
    createdBy?: string;
    updatedBy?: string;
    publishedAt?: Date | null;
    publishedHash?: string | null;
    /** Draft reads of a published document: the draft differs from what's live. */
    hasUnpublishedChanges?: boolean;
  };`;
	} else {
		// Object types include _type for array item discrimination
		finalFields = `  /** Object type discriminator */
  _type?: string;
${fields}`;
	}

	return `export interface ${interfaceName} {\n${finalFields}\n}`;
}

/**
 * True if the schema (or any object schema reachable from it) contains a
 * reference field. Used to skip emitting `*Resolved` variants for schemas
 * that have nothing to resolve.
 */
function hasReferences(
	schema: SchemaType,
	schemaMap: Map<string, SchemaType>,
	visited = new Set<string>()
): boolean {
	if (visited.has(schema.name)) return false;
	visited.add(schema.name);
	return schema.fields.some((f) => fieldHasReferences(f, schemaMap, visited));
}

function fieldHasReferences(
	field: Field,
	schemaMap: Map<string, SchemaType>,
	visited: Set<string>
): boolean {
	if (field.type === 'reference') return true;
	if (field.type === 'array' && 'of' in field && field.of) {
		return field.of.some((item) => {
			if (item.type === 'reference') return true;
			// An inline object (`{ type: 'hero', fields }` included), as in mapFieldTypeToTS.
			if (inlineObjectTag(item) !== null) {
				return (item.fields as Field[]).some((f) => fieldHasReferences(f, schemaMap, visited));
			}
			const named = schemaMap.get(item.type);
			if (named && named.type === 'object') return hasReferences(named, schemaMap, visited);
			return fieldHasReferences(item as Field, schemaMap, visited);
		});
	}
	if (field.type === 'object' && 'fields' in field && field.fields) {
		return field.fields.some((f) => fieldHasReferences(f, schemaMap, visited));
	}
	return false;
}

/**
 * Generate the Collections interface augmentation. Singleton-flagged schemas
 * are typed as `SingletonCollection<T>` (a narrowed pick exposing only
 * `get`/`update`/`publish`/`unpublish`/`singletonId`/`schema`) so consumers
 * can't accidentally call list/findByID/create/delete on them at compile
 * time. The runtime is still the same CollectionAPI instance.
 */
/**
 * Each object type as a field type, so a schema can write `{ name: 'cta', type: 'button' }`
 * and have it checked (a typo isn't a field type). Skips a name a field type already has.
 */
function generateFieldTypesAugmentation(objectSchemas: SchemaType[]): string {
	const builtIn = new Set(VALID_FIELD_TYPES);
	const named = objectSchemas.filter((schema) => !builtIn.has(schema.name));
	if (named.length === 0) return '';
	const mappings = named
		.map((schema) => `    ${schema.name}: ObjectTypeField<${literal(schema.name)}>;`)
		.join('\n');
	return `declare module '@aphexcms/cms-core' {
  interface FieldTypeMap {
${mappings}
  }
}`;
}

function generateCollectionsAugmentation(documentSchemas: SchemaType[]): string {
	const mappings = documentSchemas
		.map((schema) => {
			const interfaceName = toPascalCase(schema.name);
			const collectionType = schema.singleton
				? `SingletonCollection<${interfaceName}>`
				: `CollectionAPI<${interfaceName}>`;
			return `    ${schema.name}: ${collectionType};`;
		})
		.join('\n');

	return `declare module '@aphexcms/cms-core/server' {
  interface Collections {
${mappings}
  }
}`;
}

/**
 * Generate complete TypeScript types file with module augmentation
 */
export function generateTypes(input: SchemaType[]): string {
	// As the app runs them: fields typed with an object type expanded (and marked, so
	// they're named below). Already expanded schemas come back the same.
	const schemas = expandObjectTypeFields(input);
	// Create schema map for lookups
	const schemaMap = new Map<string, SchemaType>(schemas.map((s) => [s.name, s]));

	// Separate document and object types
	const documentSchemas = schemas.filter((s) => s.type === 'document');
	const objectSchemas = schemas.filter((s) => s.type === 'object');

	// Collect block content field info for typed unions
	const { fields: blockContentFields, allBlockTypes } = collectBlockContentFields(
		schemas,
		schemaMap
	);

	// Raw shape (storage / depth=0)
	const objectInterfaces = objectSchemas
		.map((s) => generateInterface(s, schemaMap, false, blockContentFields))
		.join('\n\n');
	const documentInterfaces = documentSchemas
		.map((s) => generateInterface(s, schemaMap, false, blockContentFields))
		.join('\n\n');

	// Resolved shape (depth=1) — only for schemas that actually contain refs.
	const objectResolvedInterfaces = objectSchemas
		.filter((s) => hasReferences(s, schemaMap))
		.map((s) => generateInterface(s, schemaMap, true, blockContentFields))
		.join('\n\n');
	const documentResolvedInterfaces = documentSchemas
		.filter((s) => hasReferences(s, schemaMap))
		.map((s) => generateInterface(s, schemaMap, true, blockContentFields))
		.join('\n\n');

	// Block content types (custom blocks, inline objects, annotations)
	const blockContentTypeDefs = generateBlockContentTypes(allBlockTypes, blockContentFields);

	const hasResolved = !!(objectResolvedInterfaces || documentResolvedInterfaces);

	// Generate Collections interface augmentation
	const hasSingletons = documentSchemas.some((s) => s.singleton);
	const collectionsAugmentation = generateCollectionsAugmentation(documentSchemas);
	const fieldTypesAugmentation = generateFieldTypesAugmentation(objectSchemas);

	const resolvedSection = hasResolved
		? `

// ============================================================================
// Resolved Types (depth=1) — refs swapped for their target docs
// ============================================================================
//
// Use these when reading with \`depth: 1\`. The local API and HTTP routes default
// to depth=0 (raw IDs); pass \`{ depth: 1 }\` to get the resolved shape:
//
//   const menu = (await cms.collections.menu.get(id, { depth: 1 })) as MenuResolved;
//
// At depth=1 only the outer document's refs resolve — refs inside the resolved
// targets stay raw, which is why \`MenuResolved.items\` is \`MenuItem[]\` (not
// \`MenuItemResolved[]\`).

${objectResolvedInterfaces ? objectResolvedInterfaces + '\n\n' : ''}${documentResolvedInterfaces}`
		: '';

	// Only import the asset value types the generated interfaces actually reference, so a
	// schema with no image (or no file) fields doesn't pull in an unused import.
	const generatedBody = [
		blockContentTypeDefs,
		objectInterfaces,
		documentInterfaces,
		resolvedSection,
		collectionsAugmentation
	].join('\n');
	const assetImports = [
		/\bImageValue\b/.test(generatedBody) ? 'ImageValue' : null,
		/\bFileValue\b/.test(generatedBody) ? 'FileValue' : null
	].filter((name): name is string => name !== null);

	const apiImports = hasSingletons ? 'CollectionAPI, SingletonCollection' : 'CollectionAPI';
	const importNames = [apiImports, ...assetImports].join(', ');
	const fieldTypeImport = fieldTypesAugmentation
		? "\nimport type { ObjectTypeField } from '@aphexcms/cms-core';"
		: '';

	// Build the complete file
	const output = `/**
 * Generated types for Aphex CMS
 * This file is auto-generated - DO NOT EDIT manually
 */
import type { ${importNames} } from '@aphexcms/cms-core/server';${fieldTypeImport}

/**
 * A reference to another document, stored as \`{ _type: 'reference', _ref }\`
 * inside arrays. At depth=0 (default) this is the raw shape; at depth=1 the
 * field is replaced with the target document — see the \`*Resolved\` variants.
 */
export interface Reference<T = unknown> {
	_type: 'reference';
	_ref: string;
	_key?: string;
	/** Phantom — present only in the type, used for inferring the target. */
	__targetType?: T;
}

export interface PortableTextBlock {
	_type: 'block';
	_key: string;
	style?: string;
	children: Array<{
		_type: 'span';
		_key: string;
		text: string;
		marks?: string[];
	}>;
	markDefs?: Array<{
		_type: string;
		_key: string;
		[key: string]: unknown;
	}>;
	listItem?: string;
	level?: number;
}

// ============================================================================
// Block Content Types (custom blocks, inline objects, annotations)
// ============================================================================

${blockContentTypeDefs}

// ============================================================================
// Object Types (nested in documents)
// ============================================================================

${objectInterfaces}

// ============================================================================
// Document Types (collections)
// ============================================================================

${documentInterfaces}${resolvedSection}

// ============================================================================
// Module Augmentation - Extends Collections interface globally
// ============================================================================

${collectionsAugmentation}
${fieldTypesAugmentation ? `\n${fieldTypesAugmentation}\n` : ''}`;

	return output;
}

/**
 * What an icon package or a `.svelte` file is while types are generated: one
 * empty component that is the module's default export and every named export.
 * CommonJS, because esbuild checks an ESM module's named imports against its
 * exports and these names are not known ahead. esbuild's interop reads a named
 * import off an object whose prototype is the module, so the proxy as the
 * component's prototype answers every name with the component itself (but not
 * `__esModule` or `then`, which interop and `await` look for).
 */
export const STUB_COMPONENTS = `
function Stub() {}
const names = new Proxy(Function.prototype, {
	get(target, key, receiver) {
		if (key in target || typeof key !== 'string' || key === '__esModule' || key === 'then') return Reflect.get(target, key, receiver);
		return Stub;
	}
});
Object.setPrototypeOf(Stub, names);
module.exports = Stub;
`;

/**
 * Compile a `.ts` module with esbuild (stubbing icons + Svelte components, which never
 * affect types) and dynamically import it, returning the module namespace. Used for both
 * the schema module and the optional plugins module.
 */
export async function compileAndImportModule(
	absolutePath: string,
	tempName: string,
	opts: { bundlePlugins?: boolean; cmsCoreDist?: string } = {}
): Promise<Record<string, unknown>> {
	const path = await import('path');
	const { pathToFileURL } = await import('url');
	const fs = await import('fs/promises');

	let modulePath = absolutePath;
	let tempFile: string | null = null;

	if (absolutePath.endsWith('.ts')) {
		const { build } = await import('esbuild');
		const { existsSync } = await import('fs');
		/** Does this dist file exist? Named so the resolver below reads cleanly. */
		const fsSyncFor = (candidate: string) => existsSync(candidate);
		const tempOutFile = path.join(path.dirname(absolutePath), tempName);

		// The plugins module imports plugin *main* entries (Svelte-laden) and cms-core
		// runtime utils — so bundle the plugins (the Svelte-stub strips their components)
		// and alias cms-core to its built dist (real JS; source `.ts` can't load in Node).
		// The schema module keeps `@aphexcms/*` external (its plugin imports use the
		// server-safe `/schema` subpath, which loads fine).
		/*
		 * cms-core's dist directory, when we were handed its entry file. Used by the
		 * resolver below to map subpath imports; `undefined` disables that mapping.
		 */
		const cmsCoreDistDir =
			opts.bundlePlugins && opts.cmsCoreDist ? path.dirname(opts.cmsCoreDist) : undefined;

		await build({
			entryPoints: [absolutePath],
			bundle: true,
			format: 'esm',
			platform: 'node',
			outfile: tempOutFile,
			external: opts.bundlePlugins ? ['sharp', 'graphql', 'graphql-yoga'] : ['@aphexcms/*'],
			plugins: [
				{
					name: 'stub-components',
					setup(build) {
						/*
						 * Map `@aphexcms/cms-core` — and its subpaths — onto the built dist.
						 * The source `.ts` entry can't run in Node, so plugins' cms-core
						 * runtime imports have to come from dist.
						 *
						 * This was esbuild's `alias` option, which matches on prefix and
						 * appends the remainder: with the package aliased to `dist/index.js`,
						 * `@aphexcms/cms-core/local-api/auth-helpers` became
						 * `dist/index.js/local-api/auth-helpers` and failed to resolve. That
						 * made *any* plugin importing a cms-core subpath break type
						 * generation, which is not something a plugin author could be
						 * expected to work out. dist mirrors src, so a subpath maps by
						 * appending `.js` (or `/index.js` for a directory).
						 */
						if (cmsCoreDistDir) {
							build.onResolve({ filter: /^@aphexcms\/cms-core(\/|$)/ }, (args) => {
								const subpath = args.path.slice('@aphexcms/cms-core'.length).replace(/^\//, '');
								if (!subpath) return { path: opts.cmsCoreDist };

								const asFile = path.join(cmsCoreDistDir, `${subpath}.js`);
								if (fsSyncFor(asFile)) return { path: asFile };

								const asDir = path.join(cmsCoreDistDir, subpath, 'index.js');
								if (fsSyncFor(asDir)) return { path: asDir };

								// Unknown subpath: fall through to esbuild's own resolution so
								// the error names the real import rather than a mangled path.
								return null;
							});
						}

						// `$lib` is SvelteKit's alias for `src/lib`, which `aphex.client.ts` (the
						// usual plugin list) imports through. Resolved from the working directory,
						// as `aphex generate:types` runs at the app's root. (Kit 3's `#lib` is a
						// package.json import, which esbuild resolves itself.)
						build.onResolve({ filter: /^\$lib(\/|$)/ }, (args) =>
							build.resolve(`./${args.path.slice('$lib'.length).replace(/^\//, '')}`, {
								kind: args.kind,
								resolveDir: path.join(process.cwd(), 'src/lib')
							})
						);
						// `$app/*` only exists under Vite either; what a client file reads from it
						// (`dev`, `browser`) never affects types.
						build.onResolve({ filter: /^\$app\// }, (args) => {
							return { path: args.path, namespace: 'app-stub' };
						});
						build.onLoad({ filter: /.*/, namespace: 'app-stub' }, () => {
							return {
								contents:
									'export const dev = false, browser = false, building = true, version = "";',
								loader: 'js'
							};
						});
						// SvelteKit's `$env/*` virtual modules (dynamic/static, public/private)
						// only exist inside Vite — plain esbuild can't resolve them. A
						// plugin/schema module may import one just to read a default config
						// value, which never affects the generated types, so stub it out to
						// an empty object rather than fail the whole build.
						build.onResolve({ filter: /^\$env\// }, (args) => {
							return { path: args.path, namespace: 'env-stub' };
						});
						build.onLoad({ filter: /.*/, namespace: 'env-stub' }, () => {
							return { contents: 'export const env = {};', loader: 'js' };
						});
						// Icons and Svelte components never affect types, and Svelte can't
						// load in Node: each import of one is a stub component (STUB_COMPONENTS),
						// so a schema can use them as values (`icon: Newspaper`, or a call
						// that wraps a component, `icon: picture(drawing)`) without its
						// source being rewritten.
						build.onResolve({ filter: /^(@lucide\/svelte|lucide-svelte)(\/|$)/ }, (args) => {
							return { path: args.path, namespace: 'component-stub' };
						});
						// Component parts a schema or plugin module can import transitively
						// (actions, tools, widgets), by default or by name.
						build.onResolve({ filter: /\.svelte(\?.*)?$/ }, (args) => {
							return { path: args.path, namespace: 'component-stub' };
						});
						build.onLoad({ filter: /.*/, namespace: 'component-stub' }, () => {
							return { contents: STUB_COMPONENTS, loader: 'js' };
						});
					}
				}
			]
		});

		modulePath = tempOutFile;
		tempFile = tempOutFile;
	}

	// @vite-ignore: path is resolved at CLI runtime, not statically analyzable.
	const mod = await import(/* @vite-ignore */ pathToFileURL(modulePath).href);
	if (tempFile) {
		try {
			await fs.unlink(tempFile);
		} catch {
			// Ignore cleanup errors
		}
	}
	return mod;
}

/**
 * The plugin list a module exports: `plugins` (a `src/lib/plugins.ts`), or the
 * `plugins` of an exported client config (`aphexClient` in `aphex.client.ts`).
 */
function pluginListOf(mod: Record<string, unknown>): CMSPlugin[] | undefined {
	for (const value of [mod.plugins, mod.default]) {
		if (Array.isArray(value)) return value as CMSPlugin[];
	}
	for (const value of Object.values(mod)) {
		const plugins = (value as { plugins?: unknown } | null)?.plugins;
		if (value && typeof value === 'object' && Array.isArray(plugins)) {
			return plugins as CMSPlugin[];
		}
	}
	return undefined;
}

export async function generateTypesFromConfig(
	schemaPath: string,
	outputPath: string,
	pluginsPath?: string
): Promise<void> {
	try {
		const path = await import('path');
		const fs = await import('fs/promises');
		const absoluteSchemaPath = path.resolve(process.cwd(), schemaPath);
		const absoluteOutputPath = path.resolve(process.cwd(), outputPath);

		const schemaModule = await compileAndImportModule(absoluteSchemaPath, '.temp-schema.mjs');
		let schemas = schemaModule.schemaTypes || schemaModule.default;

		if (!schemas || !Array.isArray(schemas)) {
			throw new Error('Invalid schema file: expected schemaTypes array export');
		}

		// Merge plugin-contributed document/object schemas (e.g. Plato's `calendar`) and
		// apply plugin schema-transforms (e.g. an SEO field group injected into chosen
		// collections, or a custom field type like `color` desugaring the way it does at
		// runtime) — same order as `createCMSConfig` in config.ts, so codegen sees exactly
		// the schema list the running app does. Without the merge step, any document type
		// that only exists via a plugin's `aphex/schema` part silently never gets a
		// generated interface. `pluginsPath` points at the app's client-safe plugin
		// registry (e.g. `src/lib/plugins.ts`, exporting `plugins`).
		if (pluginsPath) {
			const absolutePluginsPath = path.resolve(process.cwd(), pluginsPath);
			// Resolve cms-core's built dist so the plugins' cms-core runtime imports load
			// (the source `.ts` entry can't run in Node). Present in both the monorepo
			// (symlink) and real installs (published dist).
			const fsSync = await import('fs');
			const cmsCoreDistCandidate = path.join(
				process.cwd(),
				'node_modules/@aphexcms/cms-core/dist/index.js'
			);
			const cmsCoreDist = fsSync.existsSync(cmsCoreDistCandidate)
				? cmsCoreDistCandidate
				: undefined;

			const pluginsModule = await compileAndImportModule(absolutePluginsPath, '.temp-plugins.mjs', {
				bundlePlugins: true,
				cmsCoreDist
			});
			const plugins = pluginListOf(pluginsModule);
			if (Array.isArray(plugins)) {
				const resolver = createPartResolver(plugins);
				const pluginSchemas = resolver.schemaTypes();
				schemas = resolver.applySchemaTransforms([...(schemas as SchemaType[]), ...pluginSchemas]);
			}
		}

		const generatedTypes = generateTypes(schemas as SchemaType[]);

		// Write to output file
		await fs.writeFile(absoluteOutputPath, generatedTypes, 'utf-8');

		console.log(`✅ Types generated successfully at: ${absoluteOutputPath}`);
	} catch (error) {
		console.error('❌ Failed to generate types:', error);
		throw error;
	}
}
