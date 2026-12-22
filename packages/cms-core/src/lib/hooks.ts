import type { Handle } from '@sveltejs/kit';
import type { Context, Hono } from 'hono';
import type { CMSConfig, CMSConfigInput } from './types/index';
import { isBuilding, resolveCMSConfig } from './resolve-config';
import type { DatabaseAdapter } from './db/index';
import type { AssetService } from './services/asset-service';
import type { StorageAdapter } from './storage/interfaces/storage';
import type { EmailAdapter } from './email/index';
import type { AIProviderAdapter } from './ai/index';
import type { AuthProvider } from './auth/provider';
import type { AuthFeatures } from './types/auth';
import type { GraphQLSettings } from './graphql/index';
import type { Logger } from './utils/logger';
import { eraseAccount } from './auth/erase';
import { handleAuthHook } from './auth/auth-hooks';
import { resolveTenant } from './auth/tenant';
import { serveCoreRoute } from './server/core-routes';
import { refuseCrossSiteForm } from './server/csrf';
import { getPreviewPerspective } from './preview/perspective';
import { resolveCapabilities } from './types/capabilities';
import { cmsLogger, setLogLevel, setLogger } from './utils/logger';
import { createStorageAdapter as createStorageAdapterProvider } from './storage/providers/storage';
import { AssetService as AssetServiceClass } from './services/asset-service';
import { resolveImageConfig } from './images/variants';
import { invalidImageCrops, resolveImageCrops } from './image/crops';
import { resolveGlobalAllowedMimeTypes } from './utils/file-accept';
import { RolesService } from './services/roles-service';
import { PluginSettingsService } from './services/plugin-settings-service';
import { createCMS, CMSEngine } from './engine';
import { createLocalAPI, type LocalAPI } from './local-api/index';
import { createPartResolver, type PartResolver } from './plugins/resolver';
import { startEmbeddedJobRunner, type EmbeddedJobRunner } from './jobs/embedded-runner';
import {
	createAphexApi,
	mountAphexBuiltins,
	toHonoHandler,
	type AphexEnv
} from './server/api/index';
import { resolveMaxUploadBytes } from './api/limits';

// Singleton instances - created once per application lifecycle
export interface CMSInstances {
	config: CMSConfig;
	assetService: AssetService;
	storageAdapter: StorageAdapter;
	databaseAdapter: DatabaseAdapter;
	emailAdapter?: EmailAdapter | null;
	aiProvider?: AIProviderAdapter | null;
	cmsEngine: CMSEngine;
	localAPI: LocalAPI;
	rolesService: RolesService;
	/** Per-(org, plugin) settings store — the config plane for plugins. */
	pluginSettingsService: PluginSettingsService;
	logger: Logger;
	auth?: AuthProvider;
	/** Auth feature flags the admin UI branches on, from `config.auth.features`. */
	authFeatures?: AuthFeatures;
	graphqlSettings?: GraphQLSettings | null;
	apiApp: Hono<AphexEnv>;
	/** Indexed plugin parts (routes, document actions, admin tools, field components). */
	partResolver: PartResolver;
}

/**
 * Wrap a plugin route handler so it enforces `requiredCapabilities` before running.
 * 401 when there's no authenticated principal at all; 403 when authenticated but
 * missing a required capability. Uses the same server-resolved capability set every
 * core resource checks — the client can't forge it.
 */
function gateHandler(
	handler: (c: Context<AphexEnv>) => Response | Promise<Response>,
	required: readonly string[]
): (c: Context<AphexEnv>) => Response | Promise<Response> {
	return (c) => {
		const auth = c.var.auth;
		if (!auth || auth.type === 'partial_session') {
			return c.json({ success: false, error: 'Authentication required' }, 401);
		}
		const caps = resolveCapabilities(auth);
		const missing = required.filter((cap) => !caps.has(cap));
		if (missing.length > 0) {
			return c.json(
				{ success: false, error: 'Insufficient permissions', missingCapabilities: missing },
				403
			);
		}
		return handler(c);
	};
}

let cmsInstances: CMSInstances | null = null;
let schemaError: Error | null = null;
let initPromise: Promise<void> | null = null;
let activeConfig: CMSConfigInput | null = null;
let configDirty = false;
// Started once per process (not per request, and not restarted on schema-HMR re-init): the loop
// resolves the live `cmsInstances` at each tick, so a rebuilt instance is picked up automatically.
let embeddedRunner: EmbeddedJobRunner | null = null;

/**
 * Called by the Vite HMR plugin (`@aphexcms/cms-core/vite`) when schema
 * files or `aphex.config.ts` change. Replaces the captured config with the
 * freshly re-evaluated module and marks instances for re-initialization on
 * the next request — no Vite dev-server restart required.
 *
 * Module-level state means the Vite plugin and the running SvelteKit hook
 * share the same cms-core instance through Vite's module graph, so this
 * setter mutates the same `activeConfig` the hook reads on each request.
 */
export function __notifyAphexConfigChanged(newConfig: CMSConfigInput): void {
	activeConfig = newConfig;
	configDirty = true;
}

function checkSchemasDirty(): boolean {
	if (!configDirty) return false;
	configDirty = false;
	return true;
}

// Factory function to create the default local storage adapter
/**
 * The local adapter used when the config names none, held to `upload.maxFileSize` like a
 * configured one (createCMSConfig only reaches an adapter it was given).
 */
function createDefaultStorageAdapter(maxFileSize: number): StorageAdapter {
	const adapter = createStorageAdapterProvider('local', {
		basePath: './storage/assets', // Private storage - not in static/, not served in production
		baseUrl: '' // No direct URL - all access through /assets/{id}/{filename}
	});
	adapter.setMaxFileSize?.(maxFileSize);
	return adapter;
}

let devMode: Promise<boolean> | null = null;
/** SvelteKit's `dev`, or false outside SvelteKit (tests, scripts), where checks should hold. */
function isDev(): Promise<boolean> {
	devMode ??= import('$app/environment').then(
		(env) => env.dev,
		() => false
	);
	return devMode;
}

export function createCMSHook(config: CMSConfigInput): Handle {
	if (!config) {
		throw new Error(
			'[CMS] createCMSHook received an undefined config. ' +
				'If this happens during HMR, the config module may not have re-executed yet.'
		);
	}
	if (config.logger) setLogger(config.logger);
	if (config.logLevel) setLogLevel(config.logLevel);

	// Stash the config in module scope so the HMR plugin can replace it via
	// __notifyAphexConfigChanged() without going through this factory again.
	activeConfig = config;

	return async ({ event, resolve }) => {
		// Use the latest config that the HMR plugin handed us; falls back to
		// the one captured at hook construction time.
		const declaredConfig = activeConfig ?? config;
		// Note: In dev mode, /storage/ might be accessible via Vite dev server
		// In production, only /static/ folder is served - /storage/ is private

		// Initialize CMS instances once at application startup
		// Use a promise lock to prevent concurrent requests from racing initialization.
		// Also reset before the init check so a schema HMR or a sticky schemaError
		// falls through into fresh init on THIS request (not next one) — otherwise
		// locals.aphexCMS would be null for the requesting handler.
		if (cmsInstances && (checkSchemasDirty() || schemaError)) {
			cmsLogger.info('[CMS]', 'Schema change detected, re-initializing...');
			if (cmsInstances.config.cache) {
				cmsInstances.config.cache.flush();
			}
			cmsInstances = null;
			schemaError = null;
			initPromise = null;
		}
		if (initPromise) {
			await initPromise;
		}
		if (!cmsInstances) {
			let resolveInit: () => void;
			initPromise = new Promise<void>((r) => (resolveInit = r));

			cmsLogger.info('[CMS]', 'Initializing...');
			let currentConfig: CMSConfig;
			try {
				currentConfig = await resolveCMSConfig(declaredConfig);
			} catch (error) {
				// Release the lock, or every later request waits on it forever instead of
				// retrying once the database is reachable.
				initPromise = null;
				resolveInit!();
				throw error;
			}
			const databaseAdapter = currentConfig.database;
			// Use the storage adapter from config, or create the default local one.
			const storageAdapter =
				currentConfig.storage ??
				createDefaultStorageAdapter(resolveMaxUploadBytes({ config: currentConfig }));
			const emailAdapter = currentConfig.email ?? null;
			const aiProvider = currentConfig.aiProvider ?? null;
			const badCrops = invalidImageCrops(currentConfig.images);
			if (badCrops.length > 0) {
				cmsLogger.warn(
					`[images] Ignoring crops without a whole width and height (like { width: 1200, height: 630 }): ${badCrops.join(', ')}`
				);
			}
			const assetService = new AssetServiceClass(
				storageAdapter,
				databaseAdapter,
				resolveImageConfig(currentConfig.images),
				resolveGlobalAllowedMimeTypes({ config: currentConfig }),
				currentConfig.storageLimits,
				resolveImageCrops(currentConfig.images)
			);
			const cmsEngine = createCMS(currentConfig, databaseAdapter);
			const rolesService = new RolesService(databaseAdapter, currentConfig.cache ?? null);

			// Initialize Local API (unified operations layer)
			const localAPI = createLocalAPI(currentConfig, databaseAdapter);

			// Build the Hono API app shell. User middleware/overrides register
			// FIRST (so they sit ahead of built-ins in the chain), then we mount
			// the built-in routes, then GraphQL.
			// Index plugin parts (validates duplicate part ids). Mount plugin server
			// routes after the user's `api` hook and before built-ins, so a plugin's
			// `POST /bookings` becomes `POST /api/bookings`, overridable by the app.
			const partResolver = createPartResolver(currentConfig.plugins ?? []);

			// Per-(org, plugin) config store — merges declared defaults with stored
			// values and writes edits back, scoped to the org. The encryption key gates
			// `secret` fields (absent → secrets disabled, fail safe).
			const pluginSettingsService = new PluginSettingsService(
				databaseAdapter,
				partResolver,
				currentConfig.security?.secretEncryptionKey ?? null,
				currentConfig.pluginSettings
			);

			const apiApp = createAphexApi();
			currentConfig.api?.(apiApp);
			for (const route of partResolver.serverRoutes()) {
				// Gate every plugin route by its declared `requiredCapabilities` before the
				// handler runs, so a declared capability is ENFORCED rather than merely
				// documented. `'public'` is the single ungated path and the author had to
				// write it: an empty list still requires authentication, and omitting the
				// field entirely doesn't type-check. Ungated is therefore always a choice,
				// never an oversight.
				const handler =
					route.requiredCapabilities === 'public'
						? route.handler
						: gateHandler(route.handler, route.requiredCapabilities);
				apiApp.on(route.method, route.path, handler);
			}
			mountAphexBuiltins(apiApp);

			// Initialize schemas with validation
			try {
				await cmsEngine.initialize();
			} catch (error) {
				// The build doesn't migrate, so a page prerendered without a provisioned
				// database lands here. That's fine unless the page reads content.
				if (await isBuilding()) {
					cmsLogger.warn(
						'[CMS]',
						'No provisioned database during this build, so prerendered pages cannot read content.'
					);
				} else {
					cmsLogger.error('[CMS]', 'Failed to initialize:', error);
				}
				schemaError = error instanceof Error ? error : new Error(String(error));
			}

			// Initialize built-in GraphQL (enabled by default, opt-out with graphql: false)
			let graphqlSettings: GraphQLSettings | null = null;

			if (currentConfig.graphql !== false) {
				try {
					const { createGraphQLHandler } = await import('./graphql/index');
					const graphqlConfig =
						typeof currentConfig.graphql === 'object' ? currentConfig.graphql : {};
					const result = await createGraphQLHandler(
						{
							config: currentConfig,
							databaseAdapter,
							assetService,
							storageAdapter,
							emailAdapter,
							cmsEngine,
							localAPI,
							rolesService,
							pluginSettingsService,
							logger: cmsLogger,
							auth: currentConfig.auth?.provider,
							apiApp,
							partResolver
						},
						currentConfig.schemaTypes,
						graphqlConfig
					);

					// Register GraphQL directly on the Hono app. The Yoga handler
					// internally distinguishes GET (GraphiQL UI) from POST (queries),
					// so we mount with `app.all()` and let it route by method.
					//
					// Path is normalized to be relative to the `/api` basePath:
					// e.g. config path "/api/graphql" → mount at "/graphql".
					const rawPath = graphqlConfig.path ?? '/api/graphql';
					const fullPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
					const honoPath = fullPath.startsWith('/api')
						? fullPath.slice('/api'.length) || '/'
						: fullPath;
					apiApp.all(honoPath, toHonoHandler(result.handler));
					graphqlSettings = result.settings;
				} catch (error) {
					cmsLogger.error('[CMS]', 'Failed to initialize GraphQL:', error);
					// Non-fatal: CMS works without GraphQL
				}
			}

			cmsInstances = {
				config: currentConfig,
				databaseAdapter: databaseAdapter,
				assetService: assetService,
				storageAdapter: storageAdapter,
				emailAdapter: emailAdapter,
				aiProvider: aiProvider,
				cmsEngine: cmsEngine,
				localAPI: localAPI,
				rolesService,
				pluginSettingsService,
				logger: cmsLogger,
				auth: currentConfig.auth?.provider,
				authFeatures: currentConfig.auth?.features,
				graphqlSettings,
				apiApp,
				partResolver
			};

			// Read live, so a rebuilt instance is the one used.
			currentConfig.auth?.provider?.onAccountDelete?.(async (user) => {
				if (!cmsInstances) throw new Error('The CMS is restarting. Try again.');
				await eraseAccount(cmsInstances, user);
			});

			// Start the embedded in-process job loop once, if opted in. It drives the queue
			// directly (no HTTP, no worker secret) so scheduled publishes and event consumers
			// run with zero setup — ideal for dev and single-instance self-hosting. It reads
			// the live `cmsInstances` at each tick, so it survives schema-HMR re-init.
			if (currentConfig.jobs?.embedded && !embeddedRunner) {
				embeddedRunner = startEmbeddedJobRunner({
					intervalMs: currentConfig.jobs.embeddedIntervalMs,
					logger: cmsLogger,
					getServices: () => cmsInstances
				});
			}

			resolveInit!();
		}

		// Attach schema error to instances so it can be accessed in load functions
		if (cmsInstances) {
			(cmsInstances as any).schemaError = schemaError;
		}

		// Inject shared CMS services into locals (reuse singleton instances)
		event.locals.aphexCMS = cmsInstances;

		// A prerendered page has no visitor: nobody to authenticate, and SvelteKit throws if
		// the URL's query string is read. It renders published content only.
		if (await isBuilding()) {
			event.locals.previewPerspective = 'published';
			return resolve(event);
		}

		const instances = cmsInstances;
		const runCMS: Parameters<Handle>[0]['resolve'] = async (event, options) => {
			// The organization the host's hook took from the URL, if any. Looked up even
			// without auth, so the host's pages can read `locals.aphexTenantOrganization`.
			const tenant = await resolveTenant(event, instances.databaseAdapter);

			// Auth protection if configured
			if (instances.auth) {
				const authResponse = await handleAuthHook(
					event,
					instances.config,
					instances.auth,
					instances.databaseAdapter,
					instances.rolesService,
					tenant
				);
				if (authResponse) return authResponse;
			}

			// Resolve the read perspective once per request so site loads inherit it
			// (published normally / draft in an authenticated `?aphex-preview` session)
			// via `locals.previewPerspective` — no per-load wiring. Apps can override the
			// policy with `config.preview.resolvePerspective`.
			event.locals.previewPerspective =
				instances.config.preview?.resolvePerspective?.({
					auth: event.locals.aphexAuth,
					url: event.url
				}) ?? getPreviewPerspective(event.locals.aphexAuth, event.url);

			return (await serveCoreRoute(event)) ?? resolve(event, options);
		};

		// SvelteKit's cross-site form check, run here so OAuth's server-to-server
		// endpoints can be exempt (see `server/csrf.ts`). Before the auth provider,
		// which answers those endpoints itself. Production only, as SvelteKit's is.
		if (!(await isDev())) {
			const refused = refuseCrossSiteForm(event.request, event.url, {
				trustedOrigins: instances.config.csrf?.trustedOrigins,
				exemptPaths: instances.auth?.oauth?.serverEndpoints
			});
			if (refused) return refused;
		}

		// Let the auth provider answer its own routes first. Those requests never
		// reach the CMS's auth checks, which is what lets an unauthenticated sign-in
		// through.
		return instances.auth?.handle
			? instances.auth.handle({ event, resolve: runCMS })
			: runCMS(event);
	};
}
