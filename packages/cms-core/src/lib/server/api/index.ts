import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { CMSInstances } from '../../hooks';
import type { Auth } from '../../types/auth';
import { apiCallKind, callerLimits, tooManyCallsMessage } from './caller-limits';
import type { Organization } from '../../types/organization';
import type { StorageAdapter } from '../../storage/interfaces/storage';
import { formatMegabytes, resolveMaxUploadBytes } from '../../api/limits';
import { schemasRouter } from './routes/schemas';
import { documentsRouter } from './routes/documents';
import { documentsByIdRouter } from './routes/documents-by-id';
import { documentsPublishRouter } from './routes/documents-publish';
import { documentsQueryRouter } from './routes/documents-query';
import { documentVersionsRouter } from './routes/document-versions';
import { assetsRouter } from './routes/assets';
import { assetsByIdRouter } from './routes/assets-by-id';
import { assetsBulkRouter } from './routes/assets-bulk';
import { assetsDirectUploadRouter } from './routes/assets-direct-upload';
import { assetsPosterRouter } from './routes/assets-poster';
import { assetsReferencesRouter } from './routes/assets-references';
import { organizationsRouter } from './routes/organizations';
import { organizationsByIdRouter } from './routes/organizations-by-id';
import { organizationsInvitationsRouter } from './routes/organizations-invitations';
import { invitationsRouter } from './routes/invitations';
import { apiKeysRouter } from './routes/api-keys';
import { connectedAppsRouter, oauthRouter } from './routes/oauth';
import { instanceUsersRouter } from './routes/instance-users';
import { instanceSettingsRouter } from './routes/instance-settings';
import { organizationsMembersRouter } from './routes/organizations-members';
import { organizationsSwitchRouter } from './routes/organizations-switch';
import { organizationsTeamRouter } from './routes/organizations-team';
import { rolesRouter } from './routes/roles';
import { pluginSettingsRouter } from './routes/plugin-settings';
import { userPreferencesRouter } from './routes/user-preferences';
import { userRouter } from './routes/user';
import { workersRunRouter } from './routes/workers-run';
import { jobsRouter } from './routes/jobs';
import { agentChatRouter } from './routes/agent-chat';
import { agentChangeSetsRouter } from './routes/agent-change-sets';
import { openapiRouter, openapiDocsRouter } from './routes/openapi';

/**
 * Hono environment for the Aphex API.
 *
 * Variables on `c.var`:
 * - `aphexCMS` — the singleton CMS service container (db, storage, services).
 * - `auth` — the resolved auth principal for this request, or null if anonymous.
 * - `tenant` — the organization the request's URL names (`locals.aphexTenantOrganization`),
 *   or null when the host names none. A public route an anonymous visitor writes
 *   through (a form submission) checks what it writes to against this, so one
 *   tenant's address can't be used to write into another's.
 *
 * These are populated by the SvelteKit catch-all, which invokes
 * `app.fetch(request, { aphexCMS, auth })` and the bridge middleware below
 * lifts them onto `c.var`.
 */
export type AphexEnv = {
	Variables: {
		aphexCMS: CMSInstances;
		auth: Auth | null;
		tenant: Organization | null;
	};
	Bindings: {
		aphexCMS: CMSInstances;
		auth: Auth | null;
		/** Omitted by callers that predate tenants; read as no tenant. */
		tenant?: Organization | null;
		/** Set by the framework bridge from its trusted connection metadata. */
		clientAddress?: string;
	};
};

/**
 * Build the Aphex API Hono app shell.
 *
 * Returns a Hono app with `/api` basePath and the bridge middleware that
 * lifts `app.fetch(req, env)` values onto `c.var`. Built-in routes are NOT
 * mounted yet — call `mountAphexBuiltins(app)` after registering any user
 * middleware/overrides (Hono is registration-order-strict).
 */
export function createAphexApi() {
	const app = new Hono<AphexEnv>().basePath('/api');

	// Reject oversized request bodies before they're fully buffered.
	//
	// This applies to uploads as much as to JSON, and it is the *first* ceiling a
	// large upload meets — lower than the 50MB the assets route checks against,
	// which is why that check never fires. The admin UI pre-checks file sizes
	// against the same constant so an oversized file is refused before it's sent.
	// Read per-request rather than closing over a value at construction time:
	// `createAphexApi()` runs once at module scope, before any config exists, but
	// `c.env.aphexCMS` is supplied on every `app.fetch(req, env)` call. Building
	// the middleware per request is negligible next to handling the body.
	app.use('*', async (c, next) => {
		const maxSize = resolveMaxUploadBytes(c.env?.aphexCMS);
		return bodyLimit({
			maxSize,
			onError: (ctx) =>
				ctx.json(
					{
						success: false,
						error: `Request body too large (max ${formatMegabytes(maxSize)})`
					},
					413
				)
		})(c, next);
	});

	// Bridge: lift values passed via app.fetch(req, env) onto c.var so
	// handlers can read c.var.aphexCMS / c.var.auth directly.
	app.use('*', async (c, next) => {
		c.set('aphexCMS', c.env.aphexCMS);
		c.set('auth', c.env.auth);
		c.set('tenant', c.env.tenant ?? null);
		await next();
	});

	// Each caller's fair share (`config.rateLimit`, ./caller-limits.ts). Anonymous calls
	// (sign-in, a form post) have limits of their own, and the worker endpoint is the
	// instance's cron, not a caller.
	app.use('*', async (c, next) => {
		const auth = c.var.auth;
		// A test or tool driving the app with a bare stand-in has no config to read.
		const config = c.var.aphexCMS?.config;
		if (!auth || !config || c.req.path.startsWith('/api/internal/')) return next();
		const result = await callerLimits.consume(
			auth,
			apiCallKind(c.req.method, c.req.path),
			config.rateLimit,
			config.cache
		);
		if (result.allowed) return next();
		c.header('Retry-After', String(result.retryAfterSeconds));
		return c.json(
			{ success: false, error: 'Too many requests', message: tooManyCallsMessage(result) },
			429
		);
	});

	return app;
}

/**
 * Mount cms-core's built-in resource routes onto an Aphex API app.
 *
 * Called by `createCMSHook` after `config.api?.(app)` runs, so user-provided
 * middleware registers ahead of the built-in handler and gets the chance to wrap it.
 */
export function mountAphexBuiltins(app: Hono<AphexEnv>) {
	// Order matters: more-specific paths (`/documents/query`,
	// `/documents/:id/publish`, `/documents/:id/versions/...`) must be
	// registered before `/documents/:id` so Hono's first-match-wins
	// resolver doesn't capture them under the catch-all `:id` param.
	app.route('/schemas', schemasRouter);
	app.route('/documents', documentsQueryRouter);
	app.route('/documents', documentsPublishRouter);
	app.route('/documents', documentVersionsRouter);
	// documentsRouter has the literal `/by-ids` batch endpoint, which must
	// mount before documentsByIdRouter or `:id` will swallow it.
	app.route('/documents', documentsRouter);
	app.route('/documents', documentsByIdRouter);

	// Assets — same precedence rule: specific paths before parametric.
	// `/assets/bulk` and `/assets/references/counts` must register before
	// `/assets/:id` or Hono will capture them as `:id = "bulk"` etc.
	// Before assets-by-id: Hono matches in registration order, and `/:id` would
	// otherwise claim `/upload-url` and `/confirm`.
	app.route('/assets', assetsDirectUploadRouter);
	app.route('/assets', assetsBulkRouter);
	app.route('/assets', assetsPosterRouter);
	app.route('/assets', assetsReferencesRouter);
	app.route('/assets', assetsByIdRouter);
	app.route('/assets', assetsRouter);

	// Organizations — specifics (/switch, /invitations, /members) before /:id.
	app.route('/organizations', organizationsSwitchRouter);
	app.route('/organizations', organizationsInvitationsRouter);
	app.route('/organizations', organizationsMembersRouter);
	app.route('/organizations', organizationsTeamRouter);
	app.route('/organizations', organizationsByIdRouter);
	app.route('/organizations', organizationsRouter);

	// The signed-in user's own invitations.
	app.route('/invitations', invitationsRouter);

	// API keys, and the settings that apply to the whole instance.
	app.route('/settings/api-keys', apiKeysRouter);
	// Apps connected over OAuth (Claude, ChatGPT), and the steps of connecting one.
	app.route('/settings/connected-apps', connectedAppsRouter);
	app.route('/oauth', oauthRouter);
	app.route('/instance-settings', instanceSettingsRouter);
	app.route('/instance-users', instanceUsersRouter);

	// Roles — combined router covers /, /:name, no precedence concern.
	app.route('/roles', rolesRouter);

	// Plugin settings — the config plane. `/`, `/:pluginId`, no precedence concern.
	app.route('/plugin-settings', pluginSettingsRouter);

	// User account routes — register specifics first.
	// `/user/cms-preference`, `/user/request-password-reset`,
	// `/user/reset-password` need to win over `/user` PATCH otherwise
	// Hono would try to match them under the wrong handler chain.
	app.route('/user', userPreferencesRouter);
	app.route('/user', userRouter);

	// Internal worker endpoint — machine-to-machine, secret-gated (404 unless
	// jobs.workerSecret is set). Under /internal so it reads as clearly non-public.
	// → POST /api/internal/workers/run
	app.route('/internal/workers', workersRunRouter);

	// Read-only job/event history (observability). → GET /api/jobs, GET /api/events
	app.route('/', jobsRouter);

	// Machine-readable description of everything mounted above, generated from the
	// zod contracts and this instance's schema types. → GET /api/openapi.json
	app.route('/openapi.json', openapiRouter);
	// Rendered reference over that document. Static shell; it fetches the spec
	// client-side, so it needs no auth of its own. → GET /api/docs
	app.route('/docs', openapiDocsRouter);

	// In-admin agent streaming chat — 404s unless `aiProvider` is configured.
	// → POST /api/agent/chat
	app.route('/agent', agentChatRouter);

	// Agent audit/undo trail. → GET /api/agent/change-sets, GET /api/agent/change-sets/:id,
	// POST /api/agent/change-sets/:id/undo
	app.route('/agent', agentChangeSetsRouter);

	// Health check — unauthenticated, used by load balancers and uptime monitors.
	//
	// The database decides the status code: without it nothing can be served, so
	// a failure is a genuine 503 and the node should leave rotation. Storage is
	// reported but never fails the check — when object storage is down the site
	// still renders, only uploads and media break, and 503-ing would pull healthy
	// nodes out of the load balancer over a dependency they don't need to answer
	// a page request. That case surfaces as `status: 'degraded'` with HTTP 200,
	// which an uptime monitor can alert on without a proxy treating it as death.
	//
	// Storage is probed only when `config.storageHealthCheck` is enabled, since
	// the probe bills against metered object storage on an unauthenticated route.
	app.get('/aphex-health', async (c) => {
		try {
			const { databaseAdapter, storageAdapter, config } = c.var.aphexCMS;
			const probeStorage = config?.storageHealthCheck === true;

			const [dbHealthy, storageHealthy] = await Promise.all([
				databaseAdapter.isHealthy(),
				probeStorage ? checkStorageHealth(storageAdapter) : Promise.resolve(null)
			]);

			const status = dbHealthy ? (storageHealthy === false ? 'degraded' : 'healthy') : 'degraded';
			return c.json(
				{
					status,
					database: dbHealthy,
					// Omitted rather than reported false when not probed, so a monitor
					// can't mistake "not checked" for "storage is down".
					...(probeStorage ? { storage: storageHealthy } : {})
				},
				dbHealthy ? 200 : 503
			);
		} catch {
			return c.json({ status: 'unhealthy', database: false }, 503);
		}
	});
}

export type ApiRoutes = ReturnType<typeof createAphexApi>;

/**
 * How long a storage health result is reused before the adapter is probed again.
 */
const STORAGE_HEALTH_TTL_MS = 30_000;

let storageHealthCache: { healthy: boolean; checkedAt: number } | null = null;

/**
 * Probe storage health, at most once per {@link STORAGE_HEALTH_TTL_MS}.
 *
 * The cache is the point, not an optimization. `/aphex-health` is
 * unauthenticated by design, and a remote storage adapter answers `isHealthy()`
 * with a real network round-trip to the bucket — on S3/R2 a billable one. Probing
 * per request would let anyone turn an uptime endpoint into someone else's
 * storage bill, and would put load on the bucket proportional to how aggressively
 * the site is scraped. Thirty seconds is far below any useful alerting interval
 * while collapsing a flood of requests into one probe.
 *
 * A throwing adapter reads as unhealthy rather than propagating: storage must not
 * be able to turn a 200 into a 503 (see the route comment).
 */
async function checkStorageHealth(storageAdapter: StorageAdapter | undefined): Promise<boolean> {
	if (!storageAdapter) return false;

	const now = Date.now();
	if (storageHealthCache && now - storageHealthCache.checkedAt < STORAGE_HEALTH_TTL_MS) {
		return storageHealthCache.healthy;
	}

	let healthy: boolean;
	try {
		healthy = await storageAdapter.isHealthy();
	} catch {
		healthy = false;
	}

	storageHealthCache = { healthy, checkedAt: now };
	return healthy;
}

/**
 * Adapter: wrap a SvelteKit-style `RequestHandler` so it can be mounted
 * onto a Hono router.
 *
 * Used for handlers that already exist in SK form (e.g. the built-in
 * GraphQL Yoga app) and don't need to be rewritten just to flow through
 * the Hono catch-all. We synthesize the minimum `event` shape those
 * handlers actually read: `request` + `locals.{aphexCMS,auth}` + `params`
 * + `url`. If a future SK handler reaches for `cookies`, `setHeaders`, or
 * `getClientAddress`, extend the synthesized event accordingly.
 */
export function toHonoHandler(skHandler: (event: any) => Promise<Response> | Response) {
	return async (c: import('hono').Context<AphexEnv>) => {
		const fakeEvent = {
			request: c.req.raw,
			url: new URL(c.req.url),
			params: c.req.param() as Record<string, string>,
			locals: {
				aphexCMS: c.var.aphexCMS,
				aphexAuth: c.var.auth,
				aphexTenantOrganization: c.var.tenant
			},
			// No-op fallbacks — only used if a wrapped SK handler probes for them.
			setHeaders: () => undefined,
			getClientAddress: () => c.env.clientAddress ?? '127.0.0.1'
		};
		return skHandler(fakeEvent);
	};
}
