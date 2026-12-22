// local-api/index.ts
//
// Main Local API singleton and factory function

import type { CMSConfig } from '../types/config';
import { DocumentCache } from '../cache/index';
import type { DatabaseAdapter } from '../db/index';
import { HierarchyService } from '../services/hierarchy-service';
import { VersionService } from '../services/version-service';
import { ReferencesService } from '../services/references-service';
import type { FindOptions } from '../types/filters';
import type { SchemaType } from '../types/schemas';
import { CollectionAPI, type AssetUrlFiller, type CallerDocumentReader } from './collection-api';
import { collectAssetRefs, injectAssetData } from '../preview/assets';
import { resolveAssetRefs } from '../services/asset-urls';
import { resolveImageConfig, type ImageConfig } from '../images/variants';
import { resolveImageCrops, type ImageCrops } from '../image/crops';
import { createDocumentHookReader } from './hook-reader';
import { createDocumentLimitGuard, type DocumentLimitGuard } from './limits';

/**
 * CollectionAPI methods that compute synchronously and don't touch the DB.
 * The LocalAPI proxy bypasses its async-adapter-swap wrapper for these so
 * callers get the real sync return value back instead of a Promise.
 *
 * Keep this list opt-in (by name) so we never accidentally bypass an actual
 * DB-touching method.
 */
const SYNC_COLLECTION_METHODS = new Set<string>(['getSingletonId']);
import { PermissionChecker } from './permissions';
import type { LocalAPIContext } from './types';

/**
 * Collections map - provides type-safe access to all collections
 * This interface is meant to be augmented by generated types
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Collections {}

/**
 * Local API - provides a unified, type-safe interface for all CMS operations
 *
 * This is the single source of truth for data operations in Aphex CMS.
 * GraphQL and REST APIs should be thin wrappers around this Local API.
 *
 * @example
 * ```typescript
 * // Initialize
 * const api = await getLocalAPI(config);
 *
 * // Query documents
 * const pages = await api.collections.pages.find(
 *   { organizationId: 'org_123', user },
 *   { where: { status: { equals: 'published' } } }
 * );
 *
 * // Create document
 * const newPage = await api.collections.pages.create(
 *   { organizationId: 'org_123', user },
 *   { title: 'Hello', slug: 'hello' }
 * );
 *
 * // System operation (bypasses RLS)
 * const allPages = await api.collections.pages.find(
 *   { organizationId: 'org_123', overrideAccess: true },
 *   { limit: 100 }
 * );
 * ```
 */
export class LocalAPI {
	public collections: Collections = {} as Collections;
	private _collections = new Map<string, CollectionAPI<unknown>>();
	private userAdapter: DatabaseAdapter;
	private systemAdapter: DatabaseAdapter | null;
	private documentCache: DocumentCache | null;
	private hierarchyService: HierarchyService;
	public versionService: VersionService;
	public referencesService: ReferencesService;
	private permissions: PermissionChecker;
	private schemas: Map<string, SchemaType>;

	constructor(
		private config: CMSConfig,
		userAdapter: DatabaseAdapter,
		systemAdapter?: DatabaseAdapter
	) {
		this.userAdapter = userAdapter;
		this.systemAdapter = systemAdapter || null;
		this.documentCache = config.cache ? new DocumentCache(config.cache) : null;
		this.hierarchyService = new HierarchyService(userAdapter, config.cache);
		this.versionService = new VersionService({
			maxVersions: config.versioning?.maxVersions ?? 25
		});
		this.referencesService = new ReferencesService(userAdapter);

		// Build schema map for quick lookups
		this.schemas = new Map(
			config.schemaTypes
				.filter((schema) => schema.type === 'document')
				.map((schema) => [schema.name, schema])
		);

		// Initialize permission checker
		this.permissions = new PermissionChecker(config, this.schemas);

		this.limitGuard = config.documentLimits
			? createDocumentLimitGuard(config.documentLimits)
			: undefined;

		// Initialize collection APIs for all document types
		this.initializeCollections();
	}

	/**
	 * Initialize collection APIs for all document schema types
	 */
	private initializeCollections(): void {
		const documentSchemas = this.config.schemaTypes.filter((s) => s.type === 'document');

		for (const schema of documentSchemas) {
			// Create a proxy that selects the correct adapter based on context
			const collectionAPI = new Proxy(
				new CollectionAPI(
					schema.name,
					this.userAdapter,
					schema,
					this.permissions,
					this.documentCache,
					this.hierarchyService,
					this.versionService,
					this.referencesService,
					this.config.schemaTypes,
					this.hookReader,
					this.limitGuard,
					this.readReferences,
					this.fillAssetUrls
				),
				{
					get: (target, prop) => {
						const method = target[prop as keyof CollectionAPI];
						// Sync, pure-computation methods bypass the adapter-swap
						// wrapper. They don't touch the database, so wrapping
						// would force callers to `await` what is actually a
						// synchronous compute (and break their return types).
						if (typeof method === 'function' && SYNC_COLLECTION_METHODS.has(prop as string)) {
							return (method as Function).bind(target);
						}
						if (typeof method === 'function') {
							// Wrap method to dynamically select adapter
							return async (...args: unknown[]) => {
								const context = args[0] as LocalAPIContext;
								const adapter = this.getAdapter(context);

								// Create new CollectionAPI with the correct adapter
								const api = new CollectionAPI(
									schema.name,
									adapter,
									schema,
									this.permissions,
									this.documentCache,
									this.hierarchyService,
									this.versionService,
									new ReferencesService(adapter),
									this.config.schemaTypes,
									this.hookReader,
									this.limitGuard,
									this.readReferences,
									this.fillAssetUrls
								);

								// Call the method on the new instance
								return (api[prop as keyof CollectionAPI] as Function).apply(api, args);
							};
						}
						return method;
					}
				}
			);

			this._collections.set(schema.name, collectionAPI);
			(this.collections as unknown as Record<string, CollectionAPI<unknown>>)[schema.name] =
				collectionAPI;
		}
	}

	/** `config.documentLimits`, checked before every create. Set in the constructor. */
	private limitGuard: DocumentLimitGuard | undefined;

	/**
	 * `config.documentLimits` for a create made for someone outside the
	 * organization, such as a visitor's form submission, which is written as the
	 * system and so isn't limited by itself. Throws `DocumentLimitError` at the limit.
	 */
	async checkDocumentLimit(organizationId: string, type: string): Promise<void> {
		await this.limitGuard?.({ organizationId }, type, this.systemAdapter ?? this.userAdapter);
	}

	/** Hooks read through the collections, so a hook sees what its writer may see, and nothing else. */
	private hookReader = (context: LocalAPIContext) =>
		createDocumentHookReader((name) => this.getCollection(name), context);

	/**
	 * `depth` reads each referenced document through its own collection, as the
	 * caller, so a reference never reaches what a direct read couldn't.
	 */
	private readReferences: CallerDocumentReader = (context, ids, options) =>
		this.findDocumentsByIds<Record<string, unknown>>(context, ids, options);

	/** `config.images`, resolved once, for the srcsets `fillAssetUrls` builds. */
	private imageConfig: ImageConfig | null | undefined;
	private imageCrops: ImageCrops | undefined;

	/**
	 * `depth` 1 or more gives every image and file in the result its URL, srcset,
	 * dimensions and alt, looked up in one batch. Works on copies, since a cached
	 * read hands back the cache's own objects. With `includeChildOrganizations`, a
	 * child organization's document can hold that organization's assets, so those
	 * are looked up there too.
	 */
	private fillAssetUrls: AssetUrlFiller = async (context, docs, options) => {
		const refs = new Set<string>();
		for (const doc of docs) collectAssetRefs(doc, refs);
		if (refs.size === 0) return docs;
		const organizationIds = options.includeChildOrganizations
			? await this.hierarchyService.getOrgIdsWithChildren(context.organizationId)
			: [context.organizationId];
		if (this.imageConfig === undefined) this.imageConfig = resolveImageConfig(this.config.images);
		const resolved = await resolveAssetRefs(
			this.getAdapter(context),
			organizationIds,
			refs,
			this.imageConfig,
			(this.imageCrops ??= resolveImageCrops(this.config.images))
		);
		if (resolved.size === 0) return docs;
		const copies = structuredClone(docs);
		for (const doc of copies) injectAssetData(doc, resolved);
		return copies;
	};

	/**
	 * Get the appropriate database adapter based on context
	 * Uses system adapter if overrideAccess is true, otherwise uses user adapter
	 */
	private getAdapter(context: LocalAPIContext): DatabaseAdapter {
		if (context.overrideAccess && this.systemAdapter) {
			return this.systemAdapter;
		}
		return this.userAdapter;
	}

	/**
	 * Get list of available collection names
	 */
	getCollectionNames(): string[] {
		return Array.from(this.schemas.keys());
	}

	/**
	 * Check if a collection exists
	 */
	hasCollection(name: string): boolean {
		return this.schemas.has(name);
	}

	/**
	 * Get a collection by name (for dynamic access in route handlers and resolvers).
	 *
	 * The document type is a parameter because the caller usually knows it and the
	 * registry cannot: `collections.page` is typed from the app's generated types,
	 * but anything reached by a runtime name — a route handler resolving
	 * `result.type`, or a plugin fetching a collection it contributed itself —
	 * lands here. Defaulting to `unknown` keeps every existing call site working,
	 * while `getCollection<Form>('form')` lets a caller that does know the shape
	 * say so, instead of casting the result of every read and write.
	 */
	getCollection<T = unknown>(name: string): CollectionAPI<T> | undefined {
		return this._collections.get(name) as CollectionAPI<T> | undefined;
	}

	/**
	 * Get schema for a collection
	 */
	getCollectionSchema(name: string): SchemaType | undefined {
		return this.schemas.get(name);
	}

	/**
	 * Find a document by ID without knowing its collection type.
	 * Resolves org hierarchy and passes filterOrganizationIds to avoid RLS transactions.
	 * Returns the raw document with its type, or null if not found.
	 */
	async findDocumentById(
		context: LocalAPIContext,
		id: string,
		options?: Partial<FindOptions<unknown>>
	): Promise<{ type: string; document: unknown } | null> {
		const adapter = this.getAdapter(context);
		const findOptions: Partial<FindOptions<unknown>> = { ...options };

		// Resolve org IDs via hierarchy service to avoid withOrgContext transaction.
		// Child organizations are included unless the caller passes `false`, as in
		// `CollectionAPI.findByID`: lists are opt-in, a lookup by id is not.
		if (this.hierarchyService && !findOptions.filterOrganizationIds) {
			findOptions.filterOrganizationIds =
				(options?.includeChildOrganizations ?? true)
					? await this.hierarchyService.getOrgIdsWithChildren(context.organizationId)
					: [context.organizationId];
		}

		const rawDoc = await adapter.findByDocIdAdvanced(context.organizationId, id, findOptions);
		if (!rawDoc) return null;

		return { type: rawDoc.type, document: rawDoc };
	}

	/**
	 * Find all documents that reference the given target — the back-reference
	 * lookup that powers the unpublish guard. Returns lightweight rows
	 * (id/type/status); callers fetch full docs separately if they need data.
	 */
	async getBackReferences(
		context: LocalAPIContext,
		refId: string
	): Promise<Array<{ id: string; type: string; status: string | null }>> {
		const adapter = this.getAdapter(context);
		return adapter.findBackReferences(context.organizationId, refId);
	}

	/**
	 * Batch lookup — fetch many documents by ID in one call. Routes through
	 * each doc's collection so the returned shape matches `collection.findByID`
	 * (perms applied, transformed, hidden fields stripped). Org hierarchy is
	 * resolved once for the whole batch and threaded into each per-collection
	 * call.
	 *
	 * Heterogeneous batches (mixed types) leave T as the default `unknown`;
	 * homogeneous callers (e.g. an array-of-references-to-one-type) can
	 * narrow it: `findDocumentsByIds<MenuItem>(ctx, ids)`.
	 *
	 * Missing/forbidden IDs are dropped from the result rather than thrown —
	 * callers compare result length to input length to detect gaps. If/when
	 * an adapter exposes a true `WHERE id IN (...)` batch we can short-circuit
	 * the per-id collection round-trips here without changing call sites.
	 */
	async findDocumentsByIds<T = unknown>(
		context: LocalAPIContext,
		ids: string[],
		options?: Partial<FindOptions<T>>
	): Promise<T[]> {
		if (ids.length === 0) return [];

		const adapter = this.getAdapter(context);

		// Resolve org hierarchy once for the whole batch; thread into each
		// per-id call so collection.findByID skips its own hierarchy lookup.
		let filterOrganizationIds = options?.filterOrganizationIds;
		if (!filterOrganizationIds && this.hierarchyService) {
			filterOrganizationIds = options?.includeChildOrganizations
				? await this.hierarchyService.getOrgIdsWithChildren(context.organizationId)
				: [context.organizationId];
		}

		// First: cheap type lookups so we know which collection to route through.
		const typeLookups = await Promise.all(
			ids.map((id) =>
				adapter
					.findByDocIdAdvanced(context.organizationId, id, { filterOrganizationIds })
					.then((row) => (row ? { id, type: row.type } : null))
			)
		);

		// Second: per-collection findByID for each resolved doc. Fan out in
		// parallel; collection.findByID enforces perms and applies the
		// standard processing pipeline.
		const docs: Array<T | null> = await Promise.all(
			typeLookups.map(async (lookup) => {
				if (!lookup) return null;
				const collection = this.getCollection(lookup.type);
				if (!collection) return null;
				try {
					return (await collection.findByID(context, lookup.id, {
						...options,
						filterOrganizationIds
					})) as T | null;
				} catch {
					// Permission denied or similar — drop silently per the contract.
					return null;
				}
			})
		);

		return docs.filter((d) => d != null) as T[];
	}
}

// Global Local API instance
let localAPIInstance: LocalAPI | null = null;

/**
 * Create and initialize the Local API
 *
 * @param config - CMS configuration
 * @param userAdapter - Standard database adapter (respects RLS)
 * @param systemAdapter - Optional system adapter (bypasses RLS) for system operations
 * @returns LocalAPI instance
 *
 * @example
 * ```typescript
 * // Basic usage (single adapter)
 * const api = createLocalAPI(config, userDb);
 *
 * // With system adapter for RLS bypass
 * const api = createLocalAPI(config, userDb, systemDb);
 * ```
 */
export function createLocalAPI(
	config: CMSConfig,
	userAdapter: DatabaseAdapter,
	systemAdapter?: DatabaseAdapter
): LocalAPI {
	localAPIInstance = new LocalAPI(config, userAdapter, systemAdapter);
	return localAPIInstance;
}

/**
 * Get the Local API instance
 * Throws if Local API hasn't been initialized yet
 *
 * @returns LocalAPI instance
 * @throws Error if Local API not initialized
 *
 * @example
 * ```typescript
 * const api = getLocalAPI();
 * const pages = await api.collections.pages.find(...);
 * ```
 */
export function getLocalAPI(): LocalAPI {
	if (!localAPIInstance) {
		throw new Error('Local API not initialized. Call createLocalAPI() first.');
	}
	return localAPIInstance;
}

// Re-export types and classes for convenience
export {
	CollectionAPI,
	SingletonOperationError,
	DocumentValidationError,
	PublishValidationError,
	ReferencedDocumentError,
	UnpublishedReferencesError,
	type DocumentResult,
	type SingletonCollection
} from './collection-api';
export { PermissionChecker, PermissionError } from './permissions';
export { DocumentLimitError, StorageLimitError, MemberLimitError, isLimitError } from './limits';
export type { LocalAPIContext, CreateOptions, UpdateOptions } from './types';
export { authToContext, requireAuth, systemContext } from './auth-helpers';
