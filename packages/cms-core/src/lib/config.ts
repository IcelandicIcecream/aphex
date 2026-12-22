// Aphex CMS Configuration System
import type { CMSConfig, CMSConfigInput, DatabaseDescriptor } from './types/index';
import type { SchemaType } from './types/schemas';
import type { CMSPlugin } from './plugins/types';
import { cmsLogger } from './utils/logger';
import { createPartResolver } from './plugins/resolver';
import { resolveMaxUploadBytes } from './api/limits';
import { validateGlobalAllowedMimeTypes } from './utils/file-accept';

/** A config whose database is declared inline, keeping that database's Drizzle type. */
export type CMSConfigWithDatabase<TDrizzle, TClient> = Omit<CMSConfigInput, 'database'> & {
	database: DatabaseDescriptor<TDrizzle, TClient>;
};

/** Names that are in one list and not the other, for the warning below. */
function difference(a: string[], b: string[]): string[] {
	const other = new Set(b);
	return a.filter((name) => !other.has(name));
}

/**
 * The schemas and plugins to run: the config's own when it lists them, else the
 * client file's. A config that lists them as well as `client` is warned about when
 * the two differ, as the admin and the engine would then disagree.
 */
function listsOf(config: CMSConfigInput): { schemaTypes: SchemaType[]; plugins: CMSPlugin[] } {
	const client = config.client;
	const schemaTypes = config.schemaTypes ?? client?.schemas;
	if (!schemaTypes) {
		throw new Error(
			'aphex.config.ts gives no schemas. Pass `client: aphexClient` (from src/lib/aphex.client.ts) to createCMSConfig.'
		);
	}
	const plugins = config.plugins ?? client?.plugins ?? [];
	if (client) {
		const drift: string[] = [];
		if (config.schemaTypes) {
			const server = config.schemaTypes.map((schema) => schema.name);
			const browser = client.schemas.map((schema) => schema.name);
			const onlyServer = difference(server, browser);
			const onlyBrowser = difference(browser, server);
			if (onlyServer.length)
				drift.push(`schemas only in aphex.config.ts: ${onlyServer.join(', ')}`);
			if (onlyBrowser.length)
				drift.push(`schemas only in aphex.client.ts: ${onlyBrowser.join(', ')}`);
		}
		if (config.plugins) {
			const server = config.plugins.map((plugin) => plugin.name);
			const browser = (client.plugins ?? []).map((plugin) => plugin.name);
			const onlyServer = difference(server, browser);
			const onlyBrowser = difference(browser, server);
			if (onlyServer.length)
				drift.push(`plugins only in aphex.config.ts: ${onlyServer.join(', ')}`);
			if (onlyBrowser.length)
				drift.push(`plugins only in aphex.client.ts: ${onlyBrowser.join(', ')}`);
		}
		if (drift.length) {
			cmsLogger.warn(
				`[aphex] aphex.config.ts and aphex.client.ts disagree (${drift.join('; ')}). ` +
					"aphex.config.ts's own `schemaTypes` and `plugins` win; remove them, as `client` gives both."
			);
		}
	}
	return { schemaTypes, plugins };
}

// A declared database keeps its type, so `getAphex(config).database.drizzleDb` is
// typed for queries on your own tables. Already-built adapters stay a `CMSConfig`, so
// existing hosts and anything reading `config.database` directly are unaffected.
export function createCMSConfig<TDrizzle, TClient>(
	config: CMSConfigWithDatabase<TDrizzle, TClient>
): CMSConfigWithDatabase<TDrizzle, TClient>;
export function createCMSConfig(config: CMSConfig): CMSConfig;
export function createCMSConfig(config: CMSConfigInput): CMSConfigInput;
export function createCMSConfig(config: CMSConfigInput): CMSConfigInput {
	validateGlobalAllowedMimeTypes(config.upload?.allowedMimeTypes);
	const { schemaTypes, plugins } = listsOf(config);
	// Resolve plugin parts once (also runs duplicate-part-id validation) and fold
	// schema contributions into `schemaTypes` so the engine, GraphQL, and typegen
	// treat plugin schemas identically to app schemas. Non-schema parts are indexed
	// by a resolver rebuilt at hook-init and exposed on locals.aphexCMS.partResolver.
	const resolver = createPartResolver(plugins);
	const pluginSchemas = resolver.schemaTypes();
	// Merge plugin schemas, then let schema-transform parts decorate the full list
	// (e.g. inject an SEO field group into chosen collections).
	const mergedSchemas = resolver.applySchemaTransforms([...schemaTypes, ...pluginSchemas]);

	// One upload ceiling, resolved here and pushed into the storage adapter.
	//
	// `upload.maxFileSize` already backed all three request-side checks — the
	// `bodyLimit` middleware, the direct-upload grant, and the limit the admin
	// reads back — but the adapter carried its own independent number, which is
	// how the reference app ended up allowing 100MB requests into an adapter
	// capped at 10MB. Nothing reported the disagreement; uploads in that band
	// simply failed inside `store()`.
	//
	// The request-body value is pushed down as-is rather than the multipart-
	// adjusted one: a Local API or MCP caller has no multipart framing and should
	// be able to store a file of the full configured size.
	config.storage?.setMaxFileSize?.(resolveMaxUploadBytes({ config }));

	return {
		// Start with the user's config and apply defaults for missing properties
		...config,
		schemaTypes: mergedSchemas,
		plugins,
		storage: config.storage ?? null, // Default to null if not provided
		customization: {
			branding: {
				title: 'Aphex CMS',
				...config.customization?.branding
			},
			...config.customization
		}
	};
}
