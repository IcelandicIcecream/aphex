// local-api/collection-api.ts
//
// Collection API - provides type-safe CRUD operations for a single collection

import type { DocumentCache } from '../cache/index';
import type { DatabaseAdapter, BackReferenceRow } from '../db/index';
import type { HierarchyService } from '../services/hierarchy-service';
import type { VersionService } from '../services/version-service';
import type { ReferencesService } from '../services/references-service';
import { AssetReferencesService } from '../services/asset-references-service';
import type { Where, WhereTyped, FindOptions, FindResult } from '../types/filters';
import type { Document } from '../types/document';
import type { DocumentVersion, DocumentVersionList } from '../types/version';
import type { LocalAPIContext } from './types';
import type { SchemaType } from '../types/schemas';
import { PermissionChecker, PermissionError } from './permissions';
import { singletonId } from '../schema-utils/singleton';
import { resolveSearchPaths, buildSearchText } from '../schema-utils/utils';
import {
	toFieldIssues,
	validateDocumentData,
	type DocumentValidationResult,
	type FieldErrors,
	type FieldIssue
} from '../field-validation/utils';
import { newUnusableFields } from '../field-validation/new-fields';
import { runDocumentHooks } from './hooks';
import type { DocumentHookReader } from './hook-reader';
import type { DocumentLimitGuard } from './limits';
import { collectStrongReferenceIds } from '../utils/reference-walk';
import { expandReferences } from './expand-references';
import { emitDocumentPublished } from '../events/emit';
import { hasUnpublishedChanges } from '../utils/content-hash';
import type { AppendEventInput, Job } from '../types/events';
import { DOCUMENT_PUBLISH_JOB, DOCUMENT_UNPUBLISH_JOB } from '../jobs/document-jobs';
import {
	hiddenReadFields,
	hiddenWriteFields,
	dropLockedWrites,
	stripHiddenFields
} from '../field-access';

/**
 * Result from create/update operations that includes validation
 */
export interface DocumentResult<T> {
	document: T;
	validation: DocumentValidationResult;
}

const EMPTY_SET: ReadonlySet<string> = new Set<string>();

/**
 * Re-project a FindResult through a hidden-fields filter without mutating
 * the shared (potentially cached) original.
 */
function applyHiddenToResult<T>(result: FindResult<T>, hidden: ReadonlySet<string>): FindResult<T> {
	if (hidden.size === 0) return result;
	return {
		...result,
		docs: result.docs.map((d) => applyHiddenToDoc(d, hidden))
	};
}

function applyHiddenToDoc<T>(doc: T, hidden: ReadonlySet<string>): T {
	if (!doc || typeof doc !== 'object') return doc;
	const copy: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(doc as Record<string, unknown>)) {
		if (hidden.has(key)) continue;
		copy[key] = value;
	}
	return copy as T;
}

const PUBLIC_STRIPPED_META_FIELDS = [
	'organizationId',
	'createdBy',
	'updatedBy',
	'publishedHash'
] as const;

/**
 * Re-project a FindResult's `_meta` for public reads without mutating the
 * shared (potentially cached) original — same shape as `applyHiddenToResult`,
 * applied after the cache read/write for the same reason: the cached payload
 * must stay the full, unfiltered one so a later admin-context read of the
 * same document isn't served the stripped version.
 */
function applyPublicMetaToResult<T>(
	result: FindResult<T>,
	isPublic: boolean | undefined
): FindResult<T> {
	if (!isPublic) return result;
	return { ...result, docs: result.docs.map((d) => applyPublicMetaToDoc(d, isPublic)) };
}

function applyPublicMetaToDoc<T>(doc: T, isPublic: boolean | undefined): T {
	if (!isPublic || !doc || typeof doc !== 'object' || !('_meta' in doc)) return doc;
	const meta = { ...(doc as { _meta: Record<string, unknown> })._meta };
	for (const field of PUBLIC_STRIPPED_META_FIELDS) delete meta[field];
	return { ...doc, _meta: meta };
}

/**
 * Transform a raw database document into a typed document with data extracted
 * based on perspective (draft or published). Optionally strips field-level
 * read-restricted fields from the data payload.
 */
function transformDocument<T>(
	doc: Document,
	perspective: 'draft' | 'published' = 'draft',
	hiddenFields?: ReadonlySet<string>
): T {
	const raw = perspective === 'draft' ? doc.draftData : doc.publishedData;
	const data =
		hiddenFields && hiddenFields.size > 0
			? stripHiddenFields(raw as Record<string, unknown> | null | undefined, hiddenFields)
			: raw;

	// Merge document metadata with the content data
	return {
		id: doc.id,
		...data,
		// Include metadata fields
		_meta: {
			type: doc.type,
			status: doc.status,
			organizationId: doc.organizationId,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt,
			createdBy: doc.createdBy,
			updatedBy: doc.updatedBy,
			publishedAt: doc.publishedAt,
			publishedHash: doc.publishedHash,
			// On a draft read of a document that's live: whether the draft differs
			// from what the site shows. `status` stays 'published' after an edit, so
			// this is the only signal a reader without the editor (an agent) gets.
			// Hashed from the stored draft, never the field-stripped copy above.
			...(perspective === 'draft' && doc.status === 'published'
				? { hasUnpublishedChanges: hasUnpublishedChanges(doc.draftData, doc.publishedHash) }
				: {}),
			// CAS guard — callers echo this back as `expectedRevision` on their next
			// write so a stale save (second tab, an agent) surfaces as a conflict
			// instead of silently overwriting a change made after this read.
			revision: doc.revision
		}
	} as T;
}

/**
 * Thrown when a caller tries to perform an operation that's invalid for a
 * singleton schema (e.g. delete the canonical row, or call `get()` on a
 * non-singleton collection). Route handlers translate this to HTTP 400.
 */
export class SingletonOperationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'SingletonOperationError';
	}
}

/**
 * Thrown when a write is rejected as *malformed* — a field the schema never
 * declared, or a value of the wrong shape. The caller sent bad data, so this is
 * a 400, not a 500.
 *
 * It exists as a type because the alternative was route handlers sniffing
 * `error.message.includes('validation errors')`, which the structural message
 * ("Invalid document data - …") doesn't match — so every rejected payload was
 * reported to HTTP and MCP clients as a server error. Carries the structured
 * `errors` so a handler (or an agent) can name the offending fields without
 * parsing prose.
 */
export class DocumentValidationError extends Error {
	constructor(
		message: string,
		readonly errors: FieldErrors[]
	) {
		super(message);
		this.name = 'DocumentValidationError';
	}
}

/**
 * A publish refused because the document isn't finished. Carries one issue per
 * failure with its full path (`issues`), so the editor can name the field in words
 * and an API client can place each error without parsing `message`.
 */
export class PublishValidationError extends Error {
	constructor(
		message: string,
		readonly issues: FieldIssue[]
	) {
		super(message);
		this.name = 'PublishValidationError';
	}
}

/**
 * A delete refused because other documents still reference this one: deleting
 * it would leave each of them pointing at nothing (an invoice whose client is
 * gone). Carries those documents so the caller can name them; pass
 * `{ force: true }` to `delete` to go ahead anyway. HTTP answers it with 409.
 */
export class ReferencedDocumentError extends Error {
	constructor(
		message: string,
		readonly referencedBy: BackReferenceRow[]
	) {
		super(message);
		this.name = 'ReferencedDocumentError';
	}
}

/**
 * A publish refused because documents it references aren't published: the live
 * page would point at something the public can't see. Carries those documents so
 * the caller can name them or publish them first. HTTP answers it with 409.
 */
export class UnpublishedReferencesError extends Error {
	constructor(
		message: string,
		readonly unpublished: Array<{ id: string; type: string; title: string }>
	) {
		super(message);
		this.name = 'UnpublishedReferencesError';
	}
}

/**
 * Subset of CollectionAPI methods that are valid on a singleton schema.
 * Codegen emits this type for singleton entries in the Collections interface
 * so consumers can't accidentally call list/findByID/create/delete on them.
 *
 * The runtime is still a regular CollectionAPI — this is purely a TS narrow.
 */
/**
 * Reads documents of any type by id as the caller, dropping the ones it may not
 * read: `LocalAPI.findDocumentsByIds`. What `depth` expands references through.
 */
export type CallerDocumentReader = (
	context: LocalAPIContext,
	ids: string[],
	options: Pick<FindOptions, 'perspective' | 'public' | 'includeChildOrganizations'>
) => Promise<Array<Record<string, unknown>>>;

/**
 * Gives the images and files in documents their URLs (see `services/asset-urls.ts`),
 * returning copies: the documents may be the cache's own objects.
 * `LocalAPI.fillAssetUrls`; what `depth` 1 or more does after following references.
 */
export type AssetUrlFiller = <D>(
	context: LocalAPIContext,
	docs: D[],
	options: Pick<FindOptions, 'includeChildOrganizations'>
) => Promise<D[]>;

export type SingletonCollection<T = Document> = Pick<
	CollectionAPI<T>,
	'get' | 'getSingletonId' | 'update' | 'publish' | 'unpublish' | 'schema'
>;

/**
 * Collection API - provides type-safe operations for a single collection
 * Generic type T represents the document type for this collection
 */
export class CollectionAPI<T = Document> {
	constructor(
		private collectionName: string,
		private databaseAdapter: DatabaseAdapter,
		private _schema: SchemaType,
		private permissions: PermissionChecker,
		private documentCache?: DocumentCache | null,
		private hierarchyService?: HierarchyService,
		private versionService?: VersionService,
		private referencesService?: ReferencesService,
		private schemaRegistry?: SchemaType[],
		/** What a schema hook reads through, bound to the writer's context. */
		private hookReader?: (context: LocalAPIContext) => DocumentHookReader,
		/** `config.documentLimits`, checked before every create. */
		private limitGuard?: DocumentLimitGuard,
		/** How `depth` reads the documents a reference points at. */
		private referenceReader?: CallerDocumentReader,
		/** How `depth` gives images their URLs. */
		private assetUrlFiller?: AssetUrlFiller
	) {
		// Validate collection exists
		this.permissions.validateCollection(collectionName);
	}

	/**
	 * Refresh the back-reference index for this doc using the freshly-saved
	 * draftData.
	 *
	 * Takes the adapter to write through — always a `withTransaction` handle on
	 * the write paths, so the index rows commit or roll back with the document
	 * itself. It throws now, which is the point: this index backs the publish and
	 * unpublish guards, and a guard that quietly weakens when its write failed is
	 * more dangerous than no guard.
	 */
	private async syncReferences(
		db: DatabaseAdapter,
		organizationId: string,
		documentId: string,
		data: unknown
	): Promise<void> {
		if (!this.referencesService) return;
		await this.referencesService.syncReferencesFor(
			db,
			organizationId,
			documentId,
			data,
			this._schema,
			this.schemaRegistry ?? []
		);
	}

	/**
	 * Refresh the asset-reference index for this doc — which assets its draft and
	 * published data use. Same contract as {@link syncReferences}: written through
	 * the caller's transaction handle, and throws.
	 *
	 * Built here rather than injected: it needs nothing but the adapter this class
	 * already holds, and threading a tenth constructor argument through every call
	 * site would be the only other option.
	 */
	private get assetReferencesService(): AssetReferencesService {
		this._assetReferencesService ??= new AssetReferencesService(this.databaseAdapter);
		return this._assetReferencesService;
	}
	private _assetReferencesService?: AssetReferencesService;

	private async syncAssetReferences(
		db: DatabaseAdapter,
		organizationId: string,
		documentId: string,
		draftData: unknown,
		publishedData: unknown
	): Promise<void> {
		await this.assetReferencesService.syncAssetReferencesFor(
			db,
			organizationId,
			documentId,
			this.collectionName,
			draftData,
			publishedData
		);
	}

	/**
	 * Re-index both asset planes from a document as it stands after a publish. A
	 * publish rewrites only the published data, and nothing else recorded it: until
	 * the next draft save, the index went on naming the assets of the version the
	 * publish replaced, so an asset it dropped still counted as in use and the
	 * "Unused" filter never offered it. Pass it as the publish's in-transaction step.
	 *
	 * Unpublish needs none: it is soft, keeping `publishedData`, and the index
	 * mirrors the stored data whatever the status (see the delete guard).
	 */
	private indexPlanesInTx(organizationId: string) {
		return async (tx: DatabaseAdapter, saved: Document) => {
			await this.syncAssetReferences(
				tx,
				organizationId,
				saved.id,
				saved.draftData ?? null,
				saved.publishedData ?? null
			);
		};
	}

	/**
	 * Recompute the document's full-text search index from freshly-saved
	 * draftData. Best-effort, same shape as {@link syncReferences}: not part
	 * of the write transaction, self-healing on the next edit if missed.
	 */
	private async syncSearchText(
		organizationId: string,
		documentId: string,
		data: Record<string, unknown> | null | undefined
	): Promise<void> {
		const searchText = buildSearchText(resolveSearchPaths(this._schema), data);
		await this.databaseAdapter.updateSearchText?.(organizationId, documentId, searchText);
	}

	/**
	 * Get the schema for this collection
	 */
	get schema(): SchemaType {
		return this._schema;
	}

	/** The reader a hook gets. A collection built without one (tests) gives hooks a reader that refuses. */
	private readerFor(context: LocalAPIContext): DocumentHookReader {
		if (this.hookReader) return this.hookReader(context);
		const refuse = (): never => {
			throw new Error('This collection was built without a Local API, so its hooks cannot read');
		};
		return { find: refuse, findByID: refuse, count: refuse, singleton: refuse };
	}

	/**
	 * Compute the deterministic id of the canonical row for this singleton
	 * collection within a specific organization. Returns `undefined` for
	 * regular (non-singleton) schemas. Surfaced for migrations and tests;
	 * normal usage should prefer `get()`.
	 */
	getSingletonId(context: LocalAPIContext): string | undefined {
		return this._schema.singleton
			? singletonId(this._schema.name, context.organizationId)
			: undefined;
	}

	/**
	 * Resolve the singleton document. Lazy-creates an empty draft on first
	 * call so callers always get a row back. Only valid for schemas marked
	 * `singleton: true`; throws on regular collections.
	 */
	async get(context: LocalAPIContext, options?: Partial<FindOptions<T>>): Promise<T> {
		if (!this._schema.singleton) {
			throw new SingletonOperationError(
				`get() is only valid on singleton schemas. '${this.collectionName}' is not a singleton.`
			);
		}
		const id = singletonId(this._schema.name, context.organizationId);
		const existing = await this.findByID(context, id, options);
		if (existing) return existing;
		// First-touch path: `create` returns the writer's view of the row, so it
		// carries full `_meta`. A public caller must get the same projection here
		// as on every later call, or the singleton leaks tenant metadata exactly
		// once — on the request that happens to be the first one.
		const created = await this.create(context, {} as Omit<T, 'id' | '_meta'>, { id });
		return applyPublicMetaToDoc(
			applyHiddenToDoc(created.document, this.resolveHiddenReadFields(context)),
			options?.public
		);
	}

	/**
	 * Find multiple documents with advanced filtering and pagination
	 *
	 * @example
	 * ```typescript
	 * const result = await api.collections.pages.find(
	 *   { organizationId: 'org_123', user },
	 *   {
	 *     where: {
	 *       status: { equals: 'published' },
	 *       'author.name': { contains: 'John' }
	 *     },
	 *     limit: 20,
	 *     sort: '-publishedAt'
	 *   }
	 * );
	 * ```
	 */
	async find(context: LocalAPIContext, options: FindOptions<T> = {}): Promise<FindResult<T>> {
		// Singleton schemas always resolve to a single canonical row regardless
		// of the supplied filters/pagination. Lazy-create on first access so
		// callers always get one document back. Filters are intentionally
		// ignored — there is at most one row by definition.
		if (this._schema.singleton) {
			// `public` has to travel with the read, not just `perspective`/`depth`.
			// Dropping it here made `find({ public: true })` on a singleton the one
			// query shape that returned tenant `_meta` in full, because this branch
			// returns before the projection applied at the end of the method.
			const doc = await this.get(context, {
				perspective: options.perspective,
				depth: options.depth,
				public: options.public
			});
			return {
				docs: [doc],
				totalDocs: 1,
				limit: 1,
				offset: 0,
				page: 1,
				totalPages: 1,
				hasNextPage: false,
				hasPrevPage: false
			};
		}

		// Permission check (unless overrideAccess)
		await this.permissions.canRead(context, this.collectionName);

		// Call option wins; else the context's default perspective; else 'draft'.
		const perspective = options.perspective || context.perspective || 'draft';
		// Field-level access: compute per-request so two users with different
		// roles see different projections even when the underlying cache hit
		// is shared. Cached payloads are stored unfiltered for this reason.
		const hidden = this.resolveHiddenReadFields(context);

		// The resolved perspective has to travel *in the options*, not just be used
		// for `transformDocument` below. The adapter reads `options.perspective`
		// (defaulting to 'draft') to pick which JSONB column `where`/`sort` compile
		// against and — for 'published' — to exclude never-published rows. A
		// perspective that only came from the context would otherwise be dropped
		// on the way to the adapter: the query would run against every document
		// and its draft data, then `transformDocument` would read the published
		// side, so a draft-only document came back as an empty shell.
		//
		// The cache is keyed on the same resolved options — before the hierarchy
		// org ids are added below, so the get and set keys agree — because the
		// perspective changes the result set, not just its projection.
		//
		// `depth` is left out of both: references are expanded per caller after the
		// read (`withReferences`), so the cached and adapter results never hold
		// another document.
		const { depth, ...query } = options;
		const queryKey: FindOptions<T> = { ...query, perspective };
		const findOptions: FindOptions<T> = { ...queryKey };

		// Check cache for published queries
		if (perspective === 'published' && this.documentCache) {
			const cached = await this.documentCache.getQuery<FindResult<T>>(
				context.organizationId,
				this.collectionName,
				queryKey
			);
			// Both projections, in the same order as the uncached return below. A
			// cache hit must not be a weaker projection than a miss: `public` strips
			// `_meta` fields that identify the tenant and its users, so applying it
			// on one path only means the same public query leaks organizationId /
			// createdBy / updatedBy / publishedHash for as long as the entry is warm,
			// and stops leaking when it expires — which is why it reads as
			// intermittent rather than as a bug.
			if (cached)
				return this.withReferences(
					context,
					applyPublicMetaToResult(applyHiddenToResult(cached, hidden), options.public),
					depth,
					{ ...options, perspective }
				);
		}

		// Resolve org IDs via hierarchy service (cached) and pass directly —
		// this avoids the adapter opening a transaction just to set RLS context.
		// Child organizations are opt-in (`includeChildOrganizations`, documented
		// `@default false`); a plain read is scoped to the context's org only.
		if (this.hierarchyService && !findOptions.filterOrganizationIds) {
			findOptions.filterOrganizationIds = options.includeChildOrganizations
				? await this.hierarchyService.getOrgIdsWithChildren(context.organizationId)
				: [context.organizationId];
		}

		const result = await this.databaseAdapter.findManyDocAdvanced(
			context.organizationId,
			this.collectionName,
			findOptions
		);

		// Transform documents to extract data based on perspective.
		// Cache the unfiltered version; return the filtered one.
		const unfilteredDocs = result.docs.map((doc) => transformDocument<T>(doc, perspective));

		const unfilteredResult: FindResult<T> = {
			...result,
			docs: unfilteredDocs
		};

		// Populate cache for published queries (unfiltered payload)
		if (perspective === 'published' && this.documentCache) {
			await this.documentCache.setQuery(
				context.organizationId,
				this.collectionName,
				queryKey,
				unfilteredResult
			);
		}

		return this.withReferences(
			context,
			applyPublicMetaToResult(applyHiddenToResult(unfilteredResult, hidden), options.public),
			depth,
			{ ...options, perspective }
		);
	}

	/**
	 * Expand references `depth` levels deep in a result already projected for the
	 * caller, each target read as that caller (see `expand-references.ts`).
	 */
	private async withReferences(
		context: LocalAPIContext,
		result: FindResult<T>,
		depth: number | undefined,
		options: Partial<FindOptions<T>>
	): Promise<FindResult<T>> {
		if (!depth || depth <= 0 || result.docs.length === 0) return result;
		return { ...result, docs: await this.expandDocs(context, result.docs, depth, options) };
	}

	private async expandDocs<D>(
		context: LocalAPIContext,
		docs: D[],
		depth: number,
		options: Partial<FindOptions<T>>
	): Promise<D[]> {
		const read = this.referenceReader;
		if (!read) {
			throw new Error(
				`${this.collectionName}: reading with \`depth\` needs a reference reader. Use the collection from createLocalAPI rather than constructing CollectionAPI yourself.`
			);
		}
		const expanded = await expandReferences(docs, depth, (ids) =>
			read(context, ids, {
				perspective: options.perspective,
				public: options.public,
				includeChildOrganizations: options.includeChildOrganizations
			})
		);
		// Images too, in the document and in every one it now holds, as Payload's
		// upload fields do at depth 1: `image.asset.url` (and srcset, width, height,
		// alt) without an `injectAssetUrls` call of the caller's own.
		return this.assetUrlFiller
			? this.assetUrlFiller(context, expanded, {
					includeChildOrganizations: options.includeChildOrganizations
				})
			: expanded;
	}

	private resolveHiddenReadFields(context: LocalAPIContext): ReadonlySet<string> {
		if (context.overrideAccess) return EMPTY_SET;
		return hiddenReadFields(this._schema, context.auth);
	}

	private resolveHiddenWriteFields(context: LocalAPIContext): ReadonlySet<string> {
		if (context.overrideAccess) return EMPTY_SET;
		return hiddenWriteFields(this._schema, context.auth);
	}

	/**
	 * Fetch a document by ID, scoped to this collection.
	 *
	 * Every permission check here is evaluated against `this.collectionName`, but
	 * document IDs are globally unique — so a lookup that matched on ID alone let a
	 * caller authorised for one collection read or mutate a known ID belonging to a
	 * restricted one, through the Local API, GraphQL, or MCP alike.
	 *
	 * A type mismatch is reported as "not found" rather than "forbidden" on purpose:
	 * the caller has no permission to learn that the ID exists elsewhere.
	 *
	 * Deliberately *not* used for reference lookups in `publish`, which resolve
	 * documents of arbitrary types by design.
	 */

	/**
	 * Reject a write whose payload is malformed, draft or not.
	 *
	 * Drafts skip *content* validation on purpose — you must be able to save
	 * half-finished work. But "incomplete" and "malformed" are different
	 * questions: a missing title is a draft, a string where an array belongs (or a
	 * field the schema never declared) is corruption, and letting it through means
	 * it's already in storage by the time anyone validates at publish.
	 */
	private assertStructurallyValid(result: DocumentValidationResult): void {
		if (result.structuralErrors.length === 0) return;

		const detail = result.structuralErrors
			.map((e) => `${e.field}: ${e.errors.join(', ')}`)
			.join('; ');
		throw new DocumentValidationError(`Invalid document data - ${detail}`, result.structuralErrors);
	}

	/**
	 * Refuse values newly written to fields that don't exist, from a writer that
	 * chooses field names itself: an API key, or one asking for `rejectNewUnknownFields`.
	 * The latter is refused `deprecated` fields too; for an API key those still work,
	 * so they come back as warnings. Checked on what the caller sent, before hooks.
	 */
	private checkNewFields(
		context: LocalAPIContext,
		data: unknown,
		previous: readonly unknown[],
		rejectAll: boolean | undefined
	): FieldErrors[] {
		if (!rejectAll && context.auth?.type !== 'api_key') return [];
		const { unknown, deprecated } = newUnusableFields(
			this._schema,
			data,
			previous,
			this.schemaRegistry
		);
		const errors = rejectAll ? [...unknown, ...deprecated] : unknown;
		if (errors.length > 0) {
			const detail = errors.map((e) => `${e.field} ${e.errors.join(', ')}`).join('; ');
			throw new DocumentValidationError(`Invalid document data - ${detail}`, errors);
		}
		return deprecated;
	}

	private async findOwnDocById(
		organizationId: string,
		id: string,
		options?: Partial<FindOptions<T>>
	): Promise<Document | null> {
		const doc = await this.databaseAdapter.findByDocIdAdvanced(organizationId, id, options);
		if (!doc || doc.type !== this.collectionName) return null;
		return doc;
	}

	/**
	 * Find a single document by ID
	 *
	 * @example
	 * ```typescript
	 * const page = await api.collections.pages.findByID(
	 *   { organizationId: 'org_123', user },
	 *   'doc_123',
	 *   { depth: 1, perspective: 'published' }
	 * );
	 * ```
	 */
	async findByID(
		context: LocalAPIContext,
		id: string,
		options?: Partial<FindOptions<T>>
	): Promise<T | null> {
		// Permission check (unless overrideAccess)
		await this.permissions.canRead(context, this.collectionName);

		// Call option wins; else the context's default perspective; else 'draft'.
		const perspective = options?.perspective || context.perspective || 'draft';
		const hidden = this.resolveHiddenReadFields(context);
		// `depth` never reaches the adapter or the cache, which is keyed on the id
		// alone: references are expanded per caller, last.
		const { depth, ...rest } = options ?? {};
		const expand = async (doc: T): Promise<T> =>
			depth && depth > 0
				? ((await this.expandDocs(context, [doc], depth, { ...rest, perspective }))[0] as T)
				: doc;

		// Check cache for published lookups
		if (perspective === 'published' && this.documentCache) {
			const cached = await this.documentCache.getDocument<T>(context.organizationId, id);
			if (cached)
				return expand(applyPublicMetaToDoc(applyHiddenToDoc(cached, hidden), options?.public));
		}

		// Resolve org IDs via hierarchy service (cached) — avoids RLS transaction.
		// Same as `find`: the resolved perspective must reach the adapter.
		// Unlike `find`, child organizations are included unless the caller passes
		// `false`. An id names one document, writes already reach a child's document
		// through the adapter's fallback, and a list showing child documents would
		// otherwise link to ones that can't be opened.
		const findOptions: Partial<FindOptions<T>> = { ...rest, perspective };
		if (this.hierarchyService && !findOptions.filterOrganizationIds) {
			findOptions.filterOrganizationIds =
				(options?.includeChildOrganizations ?? true)
					? await this.hierarchyService.getOrgIdsWithChildren(context.organizationId)
					: [context.organizationId];
		}

		const result = await this.findOwnDocById(context.organizationId, id, findOptions);

		// A by-id read is the one path the adapter doesn't gate on status, so a
		// never-published (or unpublished) document would come back as a shell:
		// `id` and `_meta`, no fields. Match `find`, which excludes such rows.
		if (!result || (perspective === 'published' && result.status !== 'published')) {
			return null;
		}

		// Cache the unfiltered projection; apply hidden fields per-caller.
		const unfiltered = transformDocument<T>(result, perspective);

		// Populate cache for published lookups (unfiltered payload)
		if (perspective === 'published' && this.documentCache) {
			await this.documentCache.setDocument(context.organizationId, id, unfiltered);
		}

		return expand(applyPublicMetaToDoc(applyHiddenToDoc(unfiltered, hidden), options?.public));
	}

	/**
	 * Count documents matching a where clause
	 *
	 * @example
	 * ```typescript
	 * const count = await api.collections.pages.count(
	 *   { organizationId: 'org_123', user },
	 *   { where: { status: { equals: 'published' } } }
	 * );
	 * ```
	 */
	async count(
		context: LocalAPIContext,
		options?: { where?: WhereTyped<T> | Where }
	): Promise<number> {
		// Permission check (unless overrideAccess)
		await this.permissions.canRead(context, this.collectionName);

		return this.databaseAdapter.countDocuments(
			context.organizationId,
			this.collectionName,
			options?.where
		);
	}

	/**
	 * Create a new document
	 *
	 * @example
	 * ```typescript
	 * const result = await api.collections.pages.create(
	 *   { organizationId: 'org_123', user },
	 *   {
	 *     title: 'New Page',
	 *     slug: 'new-page',
	 *     content: []
	 *   }
	 * );
	 * // result.document - the created document
	 * // result.validation - validation results
	 * ```
	 *
	 * On a `liveEdit` schema the new document is also published. See `publishIfLive`.
	 */
	async create(
		context: LocalAPIContext,
		data: Omit<T, 'id' | '_meta'>,
		options?: Parameters<CollectionAPI<T>['createDocument']>[2]
	): Promise<DocumentResult<T>> {
		const result = await this.createDocument(context, data, options);
		return (await this.publishIfLive(context, result, options?.publish)) ?? result;
	}

	/**
	 * A `liveEdit` schema has no drafts: a record such as a client or a settings
	 * page is live as soon as it's saved, so documents referencing it can always be
	 * published. After a create or update, publish it.
	 *
	 * A save whose content wouldn't pass publish validation, or by a role that may
	 * edit but not publish, stays a draft rather than failing: the person's work
	 * is saved either way, and the editor shows what's missing.
	 */
	private async publishIfLive(
		context: LocalAPIContext,
		result: DocumentResult<T> | null,
		alreadyPublished: boolean | undefined
	): Promise<DocumentResult<T> | null> {
		if (!result || !this._schema.liveEdit || alreadyPublished) return result;
		const document: unknown = result.document;
		const id =
			typeof document === 'object' && document !== null && 'id' in document
				? String(document.id)
				: null;
		if (!id) return result;
		try {
			const published = await this.publish(context, id);
			return published ? { ...result, document: published } : result;
		} catch (error) {
			if (error instanceof PublishValidationError || error instanceof PermissionError)
				return result;
			throw error;
		}
	}

	private async createDocument(
		context: LocalAPIContext,
		data: Omit<T, 'id' | '_meta'>,
		options?: {
			publish?: boolean;
			skipVersioning?: boolean;
			id?: string;
			/** Domain events that must commit atomically with the new document. */
			outboxEvents?: Array<Omit<AppendEventInput, 'organizationId'>>;
			/** See `update`. */
			rejectNewUnknownFields?: boolean;
		}
	): Promise<DocumentResult<T>> {
		// Singleton schemas: create is idempotent — if the canonical row
		// already exists, return it; otherwise create with the deterministic
		// id. Caller-supplied `options.id` is ignored to keep the contract.
		if (this._schema.singleton) {
			const id = singletonId(this._schema.name, context.organizationId);
			const existing = await this.findByID(context, id, { perspective: 'draft' });
			if (existing) {
				return {
					document: existing,
					validation: {
						isValid: true,
						errors: [],
						structuralErrors: [],
						normalizedData: existing as Record<string, any>
					}
				};
			}
			options = { ...options, id };
		}

		// Permission check (unless overrideAccess)
		await this.permissions.canCreate(context, this.collectionName);

		// The organization's limit for this type, such as its plan's. A singleton has
		// one row by definition, so it's never limited.
		if (this.limitGuard && !this._schema.singleton) {
			await this.limitGuard(context, this.collectionName, this.databaseAdapter);
		}

		// Drop any writes targeting field-locked names before validation.
		// A caller with collection-level update may still lack write access on
		// a specific field; silently dropping keeps the server authoritative.
		const locked = this.resolveHiddenWriteFields(context);
		const filteredData = dropLockedWrites(
			data as unknown as Record<string, unknown>,
			locked
		) as Omit<T, 'id' | '_meta'>;
		const warnings = this.checkNewFields(
			context,
			filteredData,
			[],
			options?.rejectNewUnknownFields
		);

		// beforeValidate hooks: normalize/derive input before validation runs.
		const hookedData = await runDocumentHooks(this._schema.hooks?.beforeValidate, {
			data: filteredData as Record<string, unknown>,
			operation: 'create',
			originalDoc: null,
			context: { organizationId: context.organizationId, userId: context.user?.id },
			schema: this._schema,
			read: this.readerFor(context)
		});

		// Validate and normalize data (dates converted to ISO). The document context
		// for cross-field validators is built inside validateDocumentData.
		const validationResult = await validateDocumentData(this._schema, hookedData, {
			schemas: this.schemaRegistry
		});
		this.assertStructurallyValid(validationResult);
		if (warnings.length > 0) validationResult.warnings = warnings;
		this.permissions.assertCanInsertItems(
			context,
			this.collectionName,
			validationResult.normalizedData,
			null
		);

		if (options?.publish) {
			await this.permissions.canPublish(context, this.collectionName);

			// Block publish if validation fails
			if (!validationResult.isValid) {
				const errorMessage = validationResult.errors
					.map((e) => `${e.field}: ${e.errors.join(', ')}`)
					.join('; ');
				throw new PublishValidationError(
					`Cannot publish: validation errors - ${errorMessage}`,
					toFieldIssues(validationResult.errors)
				);
			}
		}

		// versionService present unless the caller opted out of versioning; capturing it
		// here narrows the type so the tx callbacks don't need non-null assertions.
		const versionService = options?.skipVersioning ? undefined : this.versionService;

		// Publish path: create + draft-version + publish + publish-version must commit
		// together, or a crash between them leaves an inconsistent document (a draft that
		// was meant to be published, or a published doc with no version row). Run all of
		// it in one transaction. Validation already passed the block-check above, so we
		// never enter the tx with invalid data.
		if (options?.publish) {
			const { document, published } = await this.databaseAdapter.withTransaction(async (tx) => {
				const document = await tx.createDocument({
					organizationId: context.organizationId,
					type: this.collectionName,
					draftData: validationResult.normalizedData,
					createdBy: context.user?.id,
					id: options?.id
				});
				if (versionService) {
					await versionService.snapshotTx(
						tx,
						context.organizationId,
						document.id,
						'draft',
						validationResult.normalizedData,
						context.user?.id
					);
				}
				// Either branch emits `document.published` in this same tx: the versioned path
				// from publishTx, the non-versioned path via emitDocumentPublished here.
				let published: Document | null;
				if (versionService) {
					published = await versionService.publishTx(tx, context.organizationId, document.id);
				} else {
					published = await tx.publishDoc(context.organizationId, document.id);
					if (published) await emitDocumentPublished(tx, context.organizationId, published);
				}

				// Both reference indexes commit with the document. They used to run
				// after the transaction, best-effort, which meant a document could
				// exist with no record of what it points at — and the "Unused" asset
				// filter and the publish guards both read those records as fact.
				await this.syncReferences(
					tx,
					context.organizationId,
					document.id,
					validationResult.normalizedData
				);
				// Created and published in one call, so both planes hold this same data.
				await this.syncAssetReferences(
					tx,
					context.organizationId,
					document.id,
					validationResult.normalizedData,
					published ? validationResult.normalizedData : null
				);
				for (const event of options?.outboxEvents ?? []) {
					await tx.appendEvent({ ...event, organizationId: context.organizationId });
				}

				return { document, published };
			});

			// Post-commit: search text is genuinely best-effort — a missed row costs a
			// search result, never a deletion decision — and retention is one pass
			// covering both the draft and publish snapshots written inside the tx.
			await this.syncSearchText(
				context.organizationId,
				document.id,
				validationResult.normalizedData
			);
			if (versionService) {
				await versionService.enforceRetentionFor(
					this.databaseAdapter,
					context.organizationId,
					document.id
				);
			}

			if (published) {
				if (this.documentCache) {
					await this.documentCache.invalidateDocument(context.organizationId, document.id);
					await this.documentCache.invalidateCollection(
						context.organizationId,
						this.collectionName
					);
				}
				return {
					document: transformDocument<T>(published, 'published'),
					validation: validationResult
				};
			}
			// publishDoc returned null (unexpected): fall back to returning the draft.
			if (this.documentCache) {
				await this.documentCache.invalidateCollection(context.organizationId, this.collectionName);
			}
			return {
				document: transformDocument<T>(document, 'draft'),
				validation: validationResult
			};
		}

		// Draft-only path. Wrapped in a transaction it did not previously need, so
		// the row and its reference index arrive together — the alternative is a
		// document that exists while the index insists it references nothing.
		const document = await this.databaseAdapter.withTransaction(async (tx) => {
			const document = await tx.createDocument({
				organizationId: context.organizationId,
				type: this.collectionName,
				draftData: validationResult.normalizedData,
				createdBy: context.user?.id,
				id: options?.id
			});

			await this.syncReferences(
				tx,
				context.organizationId,
				document.id,
				validationResult.normalizedData
			);
			// Freshly created — draft only, nothing published yet.
			await this.syncAssetReferences(
				tx,
				context.organizationId,
				document.id,
				validationResult.normalizedData,
				null
			);
			for (const event of options?.outboxEvents ?? []) {
				await tx.appendEvent({ ...event, organizationId: context.organizationId });
			}

			return document;
		});

		await this.syncSearchText(context.organizationId, document.id, validationResult.normalizedData);

		// Create initial draft version
		if (versionService) {
			await versionService.createVersion(
				this.databaseAdapter,
				context.organizationId,
				document.id,
				'draft',
				validationResult.normalizedData,
				context.user?.id
			);
		}

		if (this.documentCache) {
			await this.documentCache.invalidateCollection(context.organizationId, this.collectionName);
		}

		return {
			document: transformDocument<T>(document, 'draft'),
			validation: validationResult
		};
	}

	/**
	 * Update an existing document
	 *
	 * @example
	 * ```typescript
	 * const result = await api.collections.pages.update(
	 *   { organizationId: 'org_123', user },
	 *   'doc_123',
	 *   { title: 'Updated Title' },
	 *   { publish: true }
	 * );
	 * // result.document - the updated document
	 * // result.validation - validation results
	 * ```
	 *
	 * On a `liveEdit` schema the change is also published. See `publishIfLive`.
	 */
	async update(
		context: LocalAPIContext,
		id: string,
		data: Partial<Omit<T, 'id' | '_meta'>>,
		options?: {
			publish?: boolean;
			skipVersioning?: boolean;
			expectedRevision?: number;
			/**
			 * Refuse a value written to a field that doesn't exist, or that the schema
			 * marks `deprecated`, unless it was already stored. For writers that choose
			 * field names themselves, such as an AI agent; a form can't get one wrong.
			 */
			rejectNewUnknownFields?: boolean;
		}
	): Promise<DocumentResult<T> | null> {
		const result = await this.updateDocument(context, id, data, options);
		return this.publishIfLive(context, result, options?.publish);
	}

	private async updateDocument(
		context: LocalAPIContext,
		id: string,
		data: Partial<Omit<T, 'id' | '_meta'>>,
		options?: {
			publish?: boolean;
			skipVersioning?: boolean;
			expectedRevision?: number;
			/**
			 * The data is the whole draft, not a patch: a field it leaves out is
			 * cleared rather than kept (a version restore). Field-locked values
			 * still keep what is stored, since this caller can't write them.
			 */
			replace?: boolean;
			rejectNewUnknownFields?: boolean;
		}
	): Promise<DocumentResult<T> | null> {
		// Fetch the doc first so ownership policies have access to the target.
		// A missing doc still returns null below; capability/role rules stay
		// unaffected by the reorder.
		const existingDoc = await this.findOwnDocById(context.organizationId, id);
		if (!existingDoc) {
			return null;
		}

		await this.permissions.canUpdate(context, this.collectionName, existingDoc);

		// Drop writes targeting field-locked names so a caller with
		// collection-level update can't bypass field-level restrictions.
		// Field-locked values stay at their existing stored value via the merge.
		const locked = this.resolveHiddenWriteFields(context);
		const filteredData = dropLockedWrites(data as unknown as Record<string, unknown>, locked);

		// Merge existing data with updates, but only keep fields defined in schema
		// This prevents orphaned fields from persisting when schema changes
		const schemaFieldNames = new Set(this._schema.fields.map((f) => f.name));
		const cleanedExisting: Record<string, any> = {};

		// Only copy fields from existing doc that are still in the schema
		for (const [key, value] of Object.entries(existingDoc.draftData || {})) {
			if (schemaFieldNames.has(key) && (!options?.replace || locked.has(key))) {
				cleanedExisting[key] = value;
			}
		}

		// Merge cleaned existing data with filtered updates
		const mergedData = { ...cleanedExisting, ...filteredData };
		// Both versions count as already there, so undoing a removal still saves, and
		// a version being restored was saved once: a field removed since doesn't stop it.
		const stored = [existingDoc.draftData, existingDoc.publishedData];
		if (options?.replace) stored.push(data as Document['draftData']);
		const warnings = this.checkNewFields(
			context,
			mergedData,
			stored,
			options?.rejectNewUnknownFields
		);

		// beforeValidate hooks: normalize/derive input before validation runs.
		const hookedData = await runDocumentHooks(this._schema.hooks?.beforeValidate, {
			data: mergedData,
			operation: 'update',
			originalDoc: existingDoc.draftData ?? null,
			context: { organizationId: context.organizationId, userId: context.user?.id },
			schema: this._schema,
			read: this.readerFor(context)
		});

		// Validate and normalize the merged data
		const validationResult = await validateDocumentData(this._schema, hookedData, {
			schemas: this.schemaRegistry,
			stored
		});
		this.assertStructurallyValid(validationResult);
		if (warnings.length > 0) validationResult.warnings = warnings;
		// Both versions count as already there, so undoing a removal still saves.
		this.permissions.assertCanInsertItems(
			context,
			this.collectionName,
			validationResult.normalizedData,
			[existingDoc.draftData, existingDoc.publishedData]
		);

		// Update draft with normalized data (dates in ISO format)
		// Use VersionService for atomic save + version creation if available
		// RevisionConflictError propagates un-swallowed — a stale caller (a second
		// tab, an agent that read the doc seconds ago) gets a surfaced conflict
		// instead of silently overwriting a change made after it read the document.
		// Both indexes are refreshed inside whichever transaction does the write, so
		// a saved draft can never disagree with the record of what it references.
		const indexInTx = async (tx: DatabaseAdapter, saved: Document) => {
			await this.syncReferences(tx, context.organizationId, id, validationResult.normalizedData);
			// The published plane is whatever is currently live — untouched by a draft save.
			await this.syncAssetReferences(
				tx,
				context.organizationId,
				id,
				validationResult.normalizedData,
				saved.publishedData ?? null
			);
		};

		const document =
			this.versionService && !options?.skipVersioning
				? await this.versionService.saveWithVersion(
						this.databaseAdapter,
						context.organizationId,
						id,
						validationResult.normalizedData,
						context.user?.id,
						options?.expectedRevision,
						indexInTx
					)
				: await this.databaseAdapter.withTransaction(async (tx) => {
						const saved = await tx.updateDocDraft(
							context.organizationId,
							id,
							validationResult.normalizedData,
							context.user?.id,
							options?.expectedRevision
						);
						if (saved) await indexInTx(tx, saved);
						return saved;
					});

		if (!document) {
			return null;
		}

		await this.syncSearchText(context.organizationId, id, validationResult.normalizedData);

		if (options?.publish) {
			await this.permissions.canPublish(context, this.collectionName, document);

			// Block publish if validation fails
			if (!validationResult.isValid) {
				const errorMessage = validationResult.errors
					.map((e) => `${e.field}: ${e.errors.join(', ')}`)
					.join('; ');
				throw new PublishValidationError(
					`Cannot publish: validation errors - ${errorMessage}`,
					toFieldIssues(validationResult.errors)
				);
			}

			const published =
				this.versionService && !options?.skipVersioning
					? await this.versionService.publishWithVersion(
							this.databaseAdapter,
							context.organizationId,
							document.id,
							undefined,
							this.indexPlanesInTx(context.organizationId)
						)
					: await this.publishWithoutVersion(context.organizationId, document.id);
			if (published) {
				// Invalidate cache
				if (this.documentCache) {
					await this.documentCache.invalidateDocument(context.organizationId, id);
					await this.documentCache.invalidateCollection(
						context.organizationId,
						this.collectionName
					);
				}
				return {
					document: transformDocument<T>(published, 'published'),
					validation: validationResult
				};
			}
		}

		return {
			document: transformDocument<T>(document, 'draft'),
			validation: validationResult
		};
	}

	/**
	 * Delete a document
	 *
	 * @example
	 * ```typescript
	 * const deleted = await api.collections.pages.delete(
	 *   { organizationId: 'org_123', user },
	 *   'doc_123'
	 * );
	 * ```
	 */
	async delete(
		context: LocalAPIContext,
		id: string,
		options: {
			/** Delete even though other documents still reference this one. */
			force?: boolean;
		} = {}
	): Promise<boolean> {
		// Protect the canonical singleton row. In-limbo random-uuid docs of
		// the same type (left over from before the schema was flipped to
		// singleton) remain deletable — only the deterministic id is locked.
		if (this._schema.singleton && id === singletonId(this._schema.name, context.organizationId)) {
			throw new SingletonOperationError(
				`Cannot delete the singleton document for '${this._schema.name}'. Remove the singleton flag from the schema first.`
			);
		}

		// Fetch the target so ownership policies have a doc to inspect. For
		// role/capability rules this extra read is a small cost; ergonomic
		// wins outweigh it for operations that are rare by nature.
		const existing = await this.findOwnDocById(context.organizationId, id);
		if (!existing) return false;

		await this.permissions.canDelete(context, this.collectionName, existing);

		// Refuse to strand the documents that point here. The back-reference index
		// covers drafts as well as published data, so a draft invoice still holding
		// a client blocks that client's deletion. A document referencing itself
		// doesn't count: it goes with it.
		if (!options.force) {
			const referencedBy = (
				await this.databaseAdapter.findBackReferences(context.organizationId, id)
			).filter((ref) => ref.id !== id);
			if (referencedBy.length > 0) {
				const count = referencedBy.length;
				throw new ReferencedDocumentError(
					`Cannot delete: ${count} document${count === 1 ? '' : 's'} still reference${count === 1 ? 's' : ''} it. Remove those references first, or delete with force.`,
					referencedBy
				);
			}
		}

		const result = await this.databaseAdapter.deleteDocById(context.organizationId, id);

		// Invalidate cache for deleted document
		if (result && this.documentCache) {
			await this.documentCache.invalidateDocument(context.organizationId, id);
			await this.documentCache.invalidateCollection(context.organizationId, this.collectionName);
		}

		return result;
	}

	/**
	 * Publish a document
	 *
	 * @example
	 * ```typescript
	 * const published = await api.collections.pages.publish(
	 *   { organizationId: 'org_123', user },
	 *   'doc_123'
	 * );
	 * ```
	 */
	/**
	 * Publish without a version snapshot — the branch taken when there's no version service or
	 * the caller passed `skipVersioning`. Still emits `document.published` (and its outbox row)
	 * atomically with the publish, so the domain fact fires on EVERY publish path, not only the
	 * versioned one. The versioned branch emits the same event from `versionService.publishTx`.
	 */
	private async publishWithoutVersion(
		organizationId: string,
		id: string,
		expectedRevision?: number
	): Promise<Document | null> {
		return this.databaseAdapter.withTransaction(async (tx) => {
			const published = await tx.publishDoc(organizationId, id, expectedRevision);
			if (published) {
				await emitDocumentPublished(tx, organizationId, published);
				await this.indexPlanesInTx(organizationId)(tx, published);
			}
			return published;
		});
	}

	async publish(
		context: LocalAPIContext,
		id: string,
		options?: { expectedRevision?: number }
	): Promise<T | null> {
		// Fetch first so policies can inspect the target. Order matters here:
		// 404s beat 403s for missing docs.
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document || !document.draftData) {
			throw new Error('Document not found or has no draft content to publish');
		}

		await this.permissions.canPublish(context, this.collectionName, document);

		// Validate draft data (dates already in ISO, will be converted for validation)
		const validationResult = await validateDocumentData(this._schema, document.draftData, {
			schemas: this.schemaRegistry,
			stored: [document.draftData]
		});

		if (!validationResult.isValid) {
			const errorMessage = validationResult.errors
				.map((e) => `${e.field}: ${e.errors.join(', ')}`)
				.join('; ');
			throw new PublishValidationError(
				`Cannot publish: validation errors - ${errorMessage}`,
				toFieldIssues(validationResult.errors)
			);
		}

		// Guard: block publish if any referenced document is not published. A weak
		// reference (a link) may point at a draft, as in Sanity.
		const refIds = collectStrongReferenceIds(document.draftData, this._schema, this.schemaRegistry);
		if (refIds.length > 0) {
			const unpublished: Array<{ id: string; type: string; title: string }> = [];
			for (const refId of refIds) {
				const refDoc = await this.databaseAdapter.findByDocIdAdvanced(
					context.organizationId,
					refId
				);
				if (refDoc && !refDoc.publishedData) {
					const data = refDoc.draftData as Record<string, unknown> | null;
					const title = (data?.title as string) || (data?.name as string) || refDoc.id;
					unpublished.push({ id: refDoc.id, type: refDoc.type, title });
				}
			}
			if (unpublished.length > 0) {
				const names = unpublished.map((d) => `"${d.title}" (${d.type})`).join(', ');
				throw new UnpublishedReferencesError(
					`Cannot publish — ${unpublished.length} referenced document(s) are not published: ${names}`,
					unpublished
				);
			}
		}

		// Validation passed - proceed with publish (with version if service available). Either
		// branch emits `document.published`: the versioned path from publishTx, the non-versioned
		// path from publishWithoutVersion.
		const publishedDocument = this.versionService
			? await this.versionService.publishWithVersion(
					this.databaseAdapter,
					context.organizationId,
					id,
					options?.expectedRevision,
					this.indexPlanesInTx(context.organizationId)
				)
			: await this.publishWithoutVersion(context.organizationId, id, options?.expectedRevision);
		if (!publishedDocument) {
			return null;
		}

		// Invalidate cache for this document and all collection queries
		if (this.documentCache) {
			await this.documentCache.invalidateDocument(context.organizationId, id);
			await this.documentCache.invalidateCollection(context.organizationId, this.collectionName);
		}

		// This manual publish supersedes any pending scheduled publish — cancel it so the queued
		// job doesn't fire later and re-emit `document.published` (a pending unpublish is left as-is).
		await this.cancelPendingScheduleOfType(context.organizationId, id, DOCUMENT_PUBLISH_JOB);

		return transformDocument<T>(publishedDocument, 'published');
	}

	/**
	 * Unpublish a document
	 *
	 * @example
	 * ```typescript
	 * const unpublished = await api.collections.pages.unpublish(
	 *   { organizationId: 'org_123', user },
	 *   'doc_123'
	 * );
	 * ```
	 */
	async unpublish(
		context: LocalAPIContext,
		id: string,
		options?: { expectedRevision?: number }
	): Promise<T | null> {
		// Fetch target for policy inspection before mutating.
		const existing = await this.findOwnDocById(context.organizationId, id);
		if (!existing) return null;

		await this.permissions.canUnpublish(context, this.collectionName, existing);

		const document = await this.databaseAdapter.unpublishDoc(
			context.organizationId,
			id,
			options?.expectedRevision
		);
		if (!document) {
			return null;
		}

		// Invalidate cache — document is no longer published
		if (this.documentCache) {
			await this.documentCache.invalidateDocument(context.organizationId, id);
			await this.documentCache.invalidateCollection(context.organizationId, this.collectionName);
		}

		// This manual unpublish supersedes any pending scheduled unpublish — cancel it so the
		// queued job doesn't fire later (a pending publish is left as-is: "unpublish now,
		// republish Monday" is a legitimate transition).
		await this.cancelPendingScheduleOfType(context.organizationId, id, DOCUMENT_UNPUBLISH_JOB);

		return transformDocument<T>(document, 'draft');
	}

	/**
	 * Pending scheduled publish/unpublish jobs for one document. Scheduled jobs are few
	 * and `pending` is a small set, so filtering the org's pending jobs by documentId in
	 * memory is cheap and avoids a dialect-specific JSON query on the hot editor path.
	 */
	private async pendingScheduledFor(organizationId: string, documentId: string): Promise<Job[]> {
		const page = await this.databaseAdapter.listJobs({
			organizationId,
			status: 'pending',
			limit: 200
		});
		return page.items.filter(
			(j) =>
				(j.type === DOCUMENT_PUBLISH_JOB || j.type === DOCUMENT_UNPUBLISH_JOB) &&
				j.payload.documentId === documentId
		);
	}

	/**
	 * Cancel any pending schedule of ONE direction for a document — used when a manual
	 * publish/unpublish supersedes a schedule of the same kind. Only same-direction is
	 * cancelled on purpose: "publish now, auto-unpublish Friday" and "unpublish now,
	 * republish Monday" are legitimate future transitions, so a manual publish leaves a
	 * pending unpublish (and vice versa) alone. Without this, the queued job would fire at
	 * `runAt` and re-run the same transition — re-emitting `document.published`/`unpublished`
	 * and firing every consumer a second time (duplicate notifications, webhooks, cache busts).
	 */
	private async cancelPendingScheduleOfType(
		organizationId: string,
		documentId: string,
		jobType: typeof DOCUMENT_PUBLISH_JOB | typeof DOCUMENT_UNPUBLISH_JOB
	): Promise<void> {
		const pending = await this.pendingScheduledFor(organizationId, documentId);
		for (const job of pending) {
			if (job.type === jobType) {
				await this.databaseAdapter.cancelJob(organizationId, job.id);
			}
		}
	}

	/**
	 * Schedule a publish for a future `runAt`. Enqueues a `document.publish` job; the
	 * worker runs `publish()` at that time (re-validating, guarding references, emitting
	 * `document.published`). The permission check happens NOW — you must be able to publish
	 * to schedule one — so an unauthorized caller can't queue work to run later as the system.
	 * Actual publish-time validation still runs then, so a doc that goes invalid before
	 * `runAt` simply fails/retries rather than publishing bad content.
	 *
	 * Replace semantics: any existing pending schedule for this document is cancelled first,
	 * so a document has at most one pending schedule (rescheduling can't double-publish).
	 */
	async schedulePublish(context: LocalAPIContext, id: string, runAt: Date): Promise<Job> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document) throw new Error('Document not found');
		await this.permissions.canPublish(context, this.collectionName, document);
		for (const existing of await this.pendingScheduledFor(context.organizationId, id)) {
			await this.databaseAdapter.cancelJob(context.organizationId, existing.id);
		}
		return this.databaseAdapter.scheduleJob({
			organizationId: context.organizationId,
			type: DOCUMENT_PUBLISH_JOB,
			payload: { documentId: id, documentType: this.collectionName },
			runAt,
			createdBy: context.user?.id ?? null
		});
	}

	/** Schedule an unpublish for a future `runAt`. Permission-checked now; replaces any existing pending schedule. */
	async scheduleUnpublish(context: LocalAPIContext, id: string, runAt: Date): Promise<Job> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document) throw new Error('Document not found');
		await this.permissions.canUnpublish(context, this.collectionName, document);
		for (const existing of await this.pendingScheduledFor(context.organizationId, id)) {
			await this.databaseAdapter.cancelJob(context.organizationId, existing.id);
		}
		return this.databaseAdapter.scheduleJob({
			organizationId: context.organizationId,
			type: DOCUMENT_UNPUBLISH_JOB,
			payload: { documentId: id, documentType: this.collectionName },
			runAt,
			createdBy: context.user?.id ?? null
		});
	}

	/** Pending scheduled publish/unpublish jobs for a document (read-gated) — for the editor's schedule indicator. */
	async getScheduled(context: LocalAPIContext, id: string): Promise<Job[]> {
		await this.permissions.canRead(context, this.collectionName);
		return this.pendingScheduledFor(context.organizationId, id);
	}

	/**
	 * A document's saved versions, newest first. Gated like reading the document
	 * itself (a version is the document as it was), with the same read-hidden
	 * fields left out. Null when the document isn't in this collection.
	 */
	async listVersions(
		context: LocalAPIContext,
		id: string,
		options?: { limit?: number; offset?: number }
	): Promise<DocumentVersionList | null> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document) return null;
		await this.permissions.canRead(context, this.collectionName, document);
		if (!this.versionService) return { versions: [], total: 0 };
		const result = await this.versionService.listVersions(
			this.databaseAdapter,
			context.organizationId,
			id,
			options
		);
		const hidden = this.resolveHiddenReadFields(context);
		return { ...result, versions: result.versions.map((v) => this.withoutHidden(v, hidden)) };
	}

	/** One saved version, gated as {@link listVersions}. */
	async getVersion(
		context: LocalAPIContext,
		id: string,
		versionNumber: number
	): Promise<DocumentVersion | null> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document) return null;
		await this.permissions.canRead(context, this.collectionName, document);
		const version = await this.versionService?.getVersion(
			this.databaseAdapter,
			context.organizationId,
			id,
			versionNumber
		);
		return version ? this.withoutHidden(version, this.resolveHiddenReadFields(context)) : null;
	}

	/**
	 * Put a saved version back as the draft. It is a draft save like any other,
	 * so it goes through `update`: the same permission and feature checks, hooks,
	 * structural validation, reference/asset/search indexes, revision guard and,
	 * on a `liveEdit` schema, publish. The version replaces the draft rather than
	 * merging into it, so a field added since comes back empty, as it was then.
	 * Null when the document or the version doesn't exist.
	 */
	async restoreVersion(
		context: LocalAPIContext,
		id: string,
		versionNumber: number,
		options?: { expectedRevision?: number }
	): Promise<DocumentResult<T> | null> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document || !this.versionService) return null;
		await this.permissions.canUpdate(context, this.collectionName, document);
		const version = await this.versionService.getVersion(
			this.databaseAdapter,
			context.organizationId,
			id,
			versionNumber
		);
		if (!version) return null;
		const result = await this.updateDocument(context, id, version.data ?? {}, {
			expectedRevision: options?.expectedRevision,
			replace: true
		});
		return this.publishIfLive(context, result, false);
	}

	private withoutHidden(version: DocumentVersion, hidden: ReadonlySet<string>): DocumentVersion {
		return hidden.size ? { ...version, data: stripHiddenFields(version.data, hidden) } : version;
	}

	/** Cancel all pending scheduled publish/unpublish jobs for a document. Returns how many were cancelled. */
	async cancelScheduled(context: LocalAPIContext, id: string): Promise<number> {
		const document = await this.findOwnDocById(context.organizationId, id);
		if (!document) throw new Error('Document not found');
		await this.permissions.canPublish(context, this.collectionName, document);
		const pending = await this.pendingScheduledFor(context.organizationId, id);
		for (const job of pending) {
			await this.databaseAdapter.cancelJob(context.organizationId, job.id);
		}
		return pending.length;
	}
}
