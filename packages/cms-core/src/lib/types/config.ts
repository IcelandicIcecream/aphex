// types/config.ts
import type { Hono } from 'hono';
import type { AuthProvider } from '../auth/provider';
import type { CacheAdapter } from '../cache/index';
import type { CallerLimitsConfig } from '../server/api/caller-limits';
import type { DatabaseAdapter } from '../db/index';
import type { StorageAdapter } from '../storage/interfaces/index';
import type { EmailAdapter } from '../email/index';
import type { AIProviderAdapter } from '../ai/index';
import type { GraphQLConfig } from '../graphql/index';
import type { AphexEnv } from '../server/api/index';
import type { Asset } from './asset';
import type { Organization } from './organization';
import type { SchemaType } from './schemas';
import type { Logger } from '../utils/logger';
import type { CMSPlugin } from '../plugins/types';
import type { Auth, AuthFeatures, LoginBranding, SessionAuth } from './auth';
import type { CMSInstances } from '../hooks';
import type { PreviewPerspective } from '../preview/perspective';
import type { JobHandlerMap } from '../jobs/types';
import type { McpInstructions } from '../mcp/instructions';
import type { McpGuide } from '../mcp/guides';
import type { McpPrompt } from '../mcp/prompts';

export type { GraphQLConfig };

/**
 * What a `loginBranding` resolver gets. Pre-auth, so there is no session — the
 * host derives the tenant from `url` (a subdomain, a path prefix) and reads its
 * branding via `databaseAdapter`.
 */
export interface LoginBrandingContext {
	/** The full request URL (host, path, query). */
	url: URL;
	/** Convenience: `url.host`. */
	host: string;
	/** For looking the tenant up (e.g. `findOrganizationBySlug`). */
	databaseAdapter: DatabaseAdapter;
	/**
	 * The organization `locals.aphexTenant` named, or `null` with no tenant. With one,
	 * there's nothing left to look up.
	 */
	organization: Organization | null;
}

/**
 * Capabilities an organization has, rather than a role: a plan's features, an add-on.
 * They gate the same things a role's capabilities do (plugin tools, document actions,
 * plugin routes, `usePermissions().can()`), but only `resolve` grants them.
 */
export interface OrganizationCapabilities {
	/**
	 * Every capability `resolve` can grant. No role, API key or admin bypass reaches
	 * these, so an organization's own admin can't give it a feature it doesn't have.
	 */
	ids: readonly string[];
	/**
	 * The ones this organization has. Runs on every authenticated request, so cache it
	 * if it's slow. Throwing grants none.
	 */
	resolve: (ctx: {
		organizationId: string;
		databaseAdapter: DatabaseAdapter;
	}) => readonly string[] | Promise<readonly string[]>;
	/**
	 * What each id is called in God Mode, e.g. `{ 'site.shop': { title: 'Shop' } }`.
	 * An id without a label shows as itself.
	 */
	labels?: Readonly<Record<string, OrganizationCapabilityLabel>>;
	/**
	 * Give an organization exactly these capabilities (each one of `ids`). With it,
	 * God Mode's organization list gets a switch per capability, so a super admin
	 * can turn a feature on or off for one organization. Leave it out when something
	 * else decides them, such as a billing webhook. Clear any cache `resolve` reads
	 * from, so the change shows on the next request.
	 */
	set?: (ctx: {
		organizationId: string;
		ids: string[];
		databaseAdapter: DatabaseAdapter;
	}) => void | Promise<void>;
}

/** How God Mode names one organization capability. */
export interface OrganizationCapabilityLabel {
	title: string;
	description?: string;
}

/** Finds the admin's favicon. The `null` and thrown cases both mean no favicon. */
export type AdminFaviconResolver = (ctx: {
	aphex: CMSInstances;
	auth: SessionAuth;
}) => string | null | undefined | Promise<string | null | undefined>;

/** A connected database: the CMS adapter plus the raw handle auth needs. */
export interface ResolvedDatabase<TDrizzle = unknown, TClient = unknown> {
	adapter: DatabaseAdapter;
	/** Raw Drizzle instance. Postgres and libsql share no base type, so each driver supplies its own. */
	drizzleDb: TDrizzle;
	/** Raw driver client, for lifecycle control. */
	client: TClient;
	dialect: 'pg' | 'sqlite';
}

/** What core hands a database descriptor when it connects it. */
export interface DatabaseConnectOptions {
	/** Tables another adapter needs alongside the CMS's own, such as auth's. */
	tables?: Record<string, unknown>;
	/** SvelteKit's build pass: no migrations, and a missing URL isn't an error. */
	building?: boolean;
}

/**
 * A database declared but not yet connected, so it can sit inline in
 * `aphex.config.ts`. Core connects it on the first request, never during
 * SvelteKit's build analysis.
 */
export interface DatabaseDescriptor<TDrizzle = unknown, TClient = unknown> {
	readonly kind: 'aphex/database';
	/**
	 * Identifies the connection. Descriptors with the same key share one, which is
	 * what stops schema hot reload opening a new pool per edit. Include whatever
	 * selects the database, such as its URL.
	 */
	readonly key: string;
	readonly dialect: 'pg' | 'sqlite';
	connect(options?: DatabaseConnectOptions): Promise<ResolvedDatabase<TDrizzle, TClient>>;
}

/** The resolved adapters an auth factory receives. */
export interface AuthFactoryContext {
	database: DatabaseAdapter;
	drizzleDb: unknown;
	dialect: 'pg' | 'sqlite';
	cache: CacheAdapter | null;
	email: EmailAdapter | null;
	/** SvelteKit's build pass, when secrets may legitimately be missing. */
	building: boolean;
}

/**
 * Builds the auth provider once the adapters exist. This is still the swap point
 * for a custom implementation such as SSO: core calls the function and never knows
 * what it returns beyond the `AuthProvider` port.
 */
export type AuthProviderFactory = (
	context: AuthFactoryContext
) => AuthProvider | Promise<AuthProvider>;

/**
 * What `aphex.config.ts` may declare: `CMSConfig`, except that `database` and
 * `auth.provider` can be deferred. `resolveCMSConfig` turns this into a `CMSConfig`.
 */
export type CMSConfigInput = Omit<CMSConfig, 'database' | 'auth' | 'schemaTypes'> & {
	/** Left out when `client` gives them, which is the usual way. */
	schemaTypes?: SchemaType[];
	database: DatabaseAdapter | DatabaseDescriptor;
	auth?: Omit<NonNullable<CMSConfig['auth']>, 'provider'> & {
		provider: AuthProvider | AuthProviderFactory;
		/** Tables this provider needs, per dialect. Core gives the matching set to the database. */
		tables?: Partial<Record<'pg' | 'sqlite', Record<string, unknown>>>;
	};
};

/** Any part left out uses the built-in plain template. */
/** A cap on how many documents of one type an organization may create. */
export interface DocumentLimit {
	/** Creates allowed. With `since`, counted from then; without, in total. */
	max: number;
	/** Count only documents created from this moment, for a per-month (or per-period) limit. */
	since?: Date;
	/** What the person sees when they reach it. Defaults to a plain sentence naming the limit. */
	message?: string;
}

/** Decides the limit for one organization and type; `null` for none. See `CMSConfig.documentLimits`. */
export type DocumentLimitResolver = (context: {
	organizationId: string;
	type: string;
}) => DocumentLimit | null | undefined | Promise<DocumentLimit | null | undefined>;

/** A cap on the bytes of media an organization may keep. See `CMSConfig.storageLimits`. */
export interface StorageLimit {
	/** Total size of every asset the organization keeps, in bytes. */
	maxBytes: number;
	/** What the person sees when an upload would go over it. */
	message?: string;
}

/** Decides the storage limit for one organization; `null` for none. */
export type StorageLimitResolver = (context: {
	organizationId: string;
}) => StorageLimit | null | undefined | Promise<StorageLimit | null | undefined>;

/** A cap on an organization's members, pending invitations included. See `CMSConfig.memberLimits`. */
export interface MemberLimit {
	/** Members allowed, the owner included. */
	max: number;
	/** What the person sees when they reach it. */
	message?: string;
}

/** Decides the member limit for one organization; `null` for none. */
export type MemberLimitResolver = (context: {
	organizationId: string;
}) => MemberLimit | null | undefined | Promise<MemberLimit | null | undefined>;

export interface InvitationEmailTemplate {
	from?: string;
	getSubject?: (organizationName: string) => string;
	render?: (
		organizationName: string,
		role: string,
		inviteUrl: string
	) => Promise<{ html: string; text: string }>;
}

/** Branding for the email that tells owners about a new owner or admin. */
export interface RoleNoticeEmailTemplate {
	from?: string;
	render: (notice: {
		organizationName: string;
		/** Who became it. */
		email: string;
		role: string;
		/** The organization's team page. */
		url: string;
	}) => Promise<{ subject: string; html: string; text: string }>;
}

/** What to run once the organization is gone, if anything. */
export type OrganizationDeleteCleanup = void | (() => Promise<void> | void);

/** The part of `aphex.client.ts` the server reads: the schemas and plugins it lists. */
export interface CMSClientLists {
	schemas: SchemaType[];
	plugins?: CMSPlugin[];
}

export interface CMSConfig {
	schemaTypes: SchemaType[];
	database: DatabaseAdapter;
	/**
	 * The app's `aphex.client.ts` (`client: aphexClient`), so its schemas and plugins
	 * are listed once, there. The admin needs them in the browser and the engine on
	 * the server; the server can import the client file, the browser can't import
	 * this one. `schemaTypes` and `plugins` here, when given, are used instead.
	 *
	 * Plugin options travel to the browser with the client file, so they are for
	 * settings that may be public. Keys and passwords go in a plugin's `secret`
	 * settings, which only its server code reads.
	 */
	client?: CMSClientLists;
	/**
	 * Plugin settings set for the whole deployment, by plugin id: the place for a
	 * key every organization shares. This file only runs on the server, so read
	 * them from the environment here, never write them into `aphex.client.ts`,
	 * which also loads in the browser. An organization's own saved value, from its
	 * plugin settings page, wins over these.
	 *
	 * @example
	 * pluginSettings: { stripe: { secretKey: env.STRIPE_SECRET_KEY } }
	 */
	pluginSettings?: Record<string, Record<string, unknown>>;
	/**
	 * Build-time plugins. Usually left out: `client` gives them. Each contributes typed "parts" (schemas, server routes,
	 * document actions, admin tools, field components, capabilities). Schema parts
	 * are merged into `schemaTypes` at config time; the rest are indexed by a part
	 * resolver on `event.locals.aphexCMS.partResolver`. See the plugins module.
	 */
	plugins?: CMSPlugin[];
	storage?: StorageAdapter | null;
	/**
	 * Include object storage in the `/aphex-health` response. Off by default.
	 *
	 * Opt-in because it costs money on metered storage: `isHealthy()` is a real
	 * network round-trip to the bucket, `/aphex-health` is unauthenticated, and
	 * the probe happens per process. The result is cached for 30s, which caps a
	 * single process at ~88k requests/month — inside R2's free tier and around
	 * $0.03/month past it — but that multiplies by instance count, so it is your
	 * decision to make rather than a default you inherit.
	 *
	 * Enabling it never changes the HTTP status code: unhealthy storage reports
	 * `status: 'degraded'` with a 200, so a bucket outage cannot pull healthy
	 * nodes out of a load balancer.
	 */
	storageHealthCheck?: boolean;
	/**
	 * Serve selected assets as a short-lived signed-URL redirect instead of
	 * proxying their bytes.
	 *
	 * `/media/:id/:filename` proxies by default, so its access checks actually
	 * decide whether the caller gets the file. That costs a round-trip through
	 * the app for every byte, which is the wrong trade for large files — a 200MB
	 * video download shouldn't occupy a server process. Return `true` for those
	 * and the route redirects to a signed URL from the storage adapter instead.
	 *
	 * The access checks run *before* the predicate either way: a signed URL is
	 * only ever minted for a request that was already allowed to read the file.
	 *
	 * Requires `getSignedUrl` on the storage adapter; without it the route
	 * proxies anyway rather than failing, since serving the file correctly beats
	 * refusing to serve it at all.
	 *
	 * Deliberately one predicate and one duration rather than a matrix of
	 * per-collection toggles — the whole surface is "which files skip the proxy,
	 * and for how long".
	 *
	 * @example
	 * signedDownloads: {
	 *   shouldUseSignedURL: (asset) => asset.size > 25 * 1024 * 1024
	 * }
	 */
	signedDownloads?: {
		shouldUseSignedURL: (asset: Asset) => boolean | Promise<boolean>;
		/** Signed-URL lifetime in seconds. Default 900 (15 minutes). */
		expiresIn?: number;
	};
	/**
	 * Responsive image derivatives.
	 *
	 * One width ladder and a quality, and that is deliberately the entire
	 * surface. Derivatives are generated **on first request**, not at upload:
	 * a width that nobody asks for is never produced, changing the ladder needs
	 * no migration or regeneration script, and assets uploaded before the
	 * pipeline existed are backfilled simply by being viewed.
	 *
	 * Enabled by default. Sharp is already a hard dependency, originals are kept
	 * byte-for-byte, and the admin's own thumbnails are the smallest rung — so an
	 * opt-in default would mean the admin grid keeps serving full-size originals
	 * to everyone who never found the flag.
	 *
	 * Set to `null` to disable: `/media` then always serves the original.
	 *
	 * @example
	 * images: { widths: [320, 640, 960, 1280, 1920], quality: 80 }
	 *
	 * `crops` names the sizes the site shows photos at, used as
	 * `<Image value={…} crop="card" />`.
	 */
	images?: {
		/**
		 * The widths that may be generated, in pixels. A closed set on purpose —
		 * it is the allowlist that stops a request for arbitrary dimensions
		 * turning into unbounded CPU and storage. A request for a width outside
		 * it serves the original rather than generating anything.
		 */
		widths?: number[];
		/** WebP quality, 1–100. Default 80. */
		quality?: number;
		/**
		 * Named sizes for `<Image crop="…">`, in pixels. `<Image>` fills that shape
		 * (width ÷ height) with the photo and keeps the focal point the editor set
		 * in view. Added to the built-in `square` (1000×1000), `landscape`
		 * (1200×900), `wide` (1600×900), `portrait` (800×1000), `banner`
		 * (2100×900) and `og` (1200×630); use one of those names to change it.
		 *
		 * @example
		 * crops: { card: { width: 800, height: 500 } }
		 */
		crops?: Record<string, { width: number; height: number }>;
	} | null;

	/**
	 * Upload constraints.
	 *
	 * @example
	 * upload: { maxFileSize: 100 * 1024 * 1024 } // 100MB
	 */
	upload?: {
		/**
		 * Largest accepted request body, in bytes. Defaults to
		 * {@link MAX_UPLOAD_BYTES} (10MB).
		 *
		 * This is one number rather than several because it's the *only* ceiling
		 * that matters: it's enforced by the `bodyLimit` middleware on `/api/*`,
		 * which rejects with 413 before the body is buffered, so nothing larger
		 * ever reaches a route or a storage adapter. The admin UI reads the
		 * effective value back from the assets endpoint and refuses oversized
		 * files before sending them.
		 *
		 * This is the *only* place to set it. `createCMSConfig` pushes the resolved
		 * value into the storage adapter, overriding whatever `maxFileSize` the
		 * adapter was constructed with — so the request check, the direct-upload
		 * grant, the limit the admin reads back, and the adapter's own backstop are
		 * all the same number and cannot disagree.
		 *
		 * The one thing it can't raise is a serverless host's own request cap.
		 * Vercel Functions reject a body over 4.5MB before the app is invoked, and
		 * unlike responses there's no streaming escape — large uploads there need
		 * direct-to-storage ({@link direct}).
		 */
		maxFileSize?: number;

		/**
		 * Installation-wide MIME allow-list. Exact MIME types and wildcards such as
		 * `application/pdf` and `image/*` are supported. Filename extensions are
		 * rejected here because this is a security policy, not a picker hint.
		 *
		 * A schema field's `accept` rule may narrow this list but never loosen it.
		 * When omitted, Aphex uses its conservative built-in safelist. Providing
		 * this option replaces that default list; dangerous-content checks still
		 * apply and cannot be disabled.
		 */
		allowedMimeTypes?: string[];

		/**
		 * Let the browser upload straight to object storage, bypassing this app.
		 *
		 * Off by default, and deliberately not inferred from "the adapter can
		 * sign": it additionally requires **CORS `PUT` on the bucket from your
		 * site's origin**, which nothing here can detect. Turning it on without
		 * that configured makes every upload fail in the browser, so it has to be
		 * a decision someone takes rather than a default they discover.
		 *
		 * Worth turning on when deploying somewhere that caps request bodies —
		 * Vercel Functions reject anything over 4.5MB before the app is invoked,
		 * and unlike responses there is no streaming escape, so this is the only
		 * way a larger file can be uploaded at all.
		 *
		 * Ignored when the storage adapter can't sign uploads or no
		 * `security.secretEncryptionKey` is set; the admin falls back to
		 * uploading through the app, which works everywhere.
		 */
		direct?: boolean;
	};
	email?: EmailAdapter | null;
	/**
	 * Customizes the email sent when someone is invited. Invitations go out whenever
	 * `email` is set; without this they use a plain template and the adapter's sender.
	 */
	invitationEmail?: InvitationEmailTemplate;
	/** Customizes the email telling owners about a new owner or admin (`securityEmails`). */
	roleNoticeEmail?: RoleNoticeEmailTemplate;
	/** Model backend for the in-admin agent. Omit to leave the agent panel disabled. */
	aiProvider?: AIProviderAdapter | null;
	/**
	 * Default provider-specific model id used by `/api/agent/chat`, e.g.
	 * `claude-sonnet-4-5` (Anthropic) or `gpt-4.1` (OpenAI/OpenRouter). A request may
	 * override it per-call. Required when `aiProvider` is set — the route 501s without it.
	 */
	agentModel?: string;
	/**
	 * System prompt injected ahead of every `/api/agent/chat` turn (fresh per request — never
	 * persisted into the conversation itself, so changing this takes effect immediately for
	 * open conversations too). Overrides the built-in default (`ai/default-system-prompt.ts`),
	 * which only covers behavioral guardrails (draft-first, confirm before broad changes) —
	 * schema/tool knowledge is already self-describing via the `describe_cms` tool, so it
	 * doesn't need to be repeated here. Useful for an agency giving a client's deployment its
	 * own tone or house rules.
	 */
	agentSystemPrompt?: string;
	/**
	 * How many tool-calling round trips one agent chat turn may make before it's stopped
	 * (default 8). Raise it for agents that do long jobs in one go, such as building a
	 * whole site; each round trip is a model call you pay for.
	 */
	agentMaxToolRoundtrips?: number;
	customization?: {
		branding?: {
			title?: string;
			logo?: string;
			/** A URL, or a function that finds one for the signed-in user's organization. */
			favicon?: string | AdminFaviconResolver;
		};
		theme?: {
			colors?: Record<string, string>;
			fonts?: Record<string, string>;
		};
	};
	/**
	 * GraphQL API configuration.
	 * - `true` or `undefined`: enabled with defaults (endpoint: /api/graphql, GraphiQL: on)
	 * - `false`: disabled entirely
	 * - `GraphQLConfig` object: enabled with custom options
	 */
	graphql?: boolean | GraphQLConfig;
	/**
	 * OpenAPI description of the HTTP API.
	 *
	 * `GET /api/openapi.json` is always mounted and always authenticated — the
	 * document enumerates this instance's whole content model.
	 *
	 * `docsUi` governs only the rendered reference at `GET /api/docs`, which is
	 * mounted by default and authenticated like the JSON. Set `false` to unmount
	 * it — the one thing the page does that the JSON endpoint doesn't is load
	 * Scalar from a public CDN, so this is the switch for an instance that
	 * shouldn't pull third-party scripts.
	 */
	openapi?: { docsUi?: boolean };
	/**
	 * Log level for the built-in console logger. Defaults to 'debug' in dev, 'warn' in production.
	 * Ignored when a custom `logger` is provided.
	 */
	logLevel?: 'debug' | 'info' | 'warn' | 'error' | 'none';
	/**
	 * Custom logger instance (e.g. pino). Must implement debug/info/warn/error.
	 * When provided, replaces the built-in console logger entirely.
	 *
	 * @example
	 * ```ts
	 * import pino from 'pino';
	 * export default createCMSConfig({
	 *   logger: pino({ level: 'info' }),
	 * });
	 * ```
	 */
	logger?: Logger;
	auth?: {
		provider: AuthProvider;
		loginUrl?: string;
		/**
		 * Auth feature flags the core admin UI branches on (which 2FA methods are
		 * offered, whether self-deletion is allowed, …). The host fills these from
		 * its own auth config; core reads them via `locals.aphexCMS.authFeatures` so
		 * settings panels need no app-only imports. Optional — panels fall back to
		 * safe defaults when absent.
		 */
		features?: AuthFeatures;
		/**
		 * Resolve per-tenant login branding before auth exists. The admin catch-all's
		 * login view calls this with the request URL; return branding (logo, title,
		 * accent) or `null` for the default. The host owns the policy — map a
		 * subdomain or path to an organization and read its branding — because the
		 * apex domain and tenant scheme are deployment-specific, not core's to assume.
		 *
		 * @example
		 * ```ts
		 * loginBranding: async ({ url, databaseAdapter }) => {
		 *   const sub = url.hostname.split('.')[0];
		 *   const org = await databaseAdapter.findOrganizationBySlug(sub);
		 *   if (!org) return null;
		 *   return { title: org.name, logoUrl: org.metadata?.theme?.logoUrl };
		 * }
		 * ```
		 */
		loginBranding?: (
			ctx: LoginBrandingContext
		) => LoginBranding | null | Promise<LoginBranding | null>;
	};
	/**
	 * Capabilities that come from the organization instead of a role, such as what its
	 * plan includes. A plugin tool or route that requires one is hidden from, and
	 * refused to, organizations without it.
	 *
	 * @example
	 * ```ts
	 * organizationCapabilities: {
	 *   ids: ['billing.reports'],
	 *   resolve: async ({ organizationId }) =>
	 *     (await planFor(organizationId)) === 'pro' ? ['billing.reports'] : []
	 * }
	 * ```
	 */
	organizationCapabilities?: OrganizationCapabilities;
	/**
	 * Cross-site form protection. Core runs SvelteKit's check itself, so the OAuth
	 * endpoints clients call from their servers can be exempt; an app offering OAuth
	 * turns SvelteKit's own off with `csrf: { trustedOrigins: ['*'] }` in
	 * `svelte.config.js`. List here any origin you'd have trusted there (a payment
	 * provider posting back), since this check now decides.
	 */
	csrf?: { trustedOrigins?: readonly string[] };
	/** The MCP server at `/admin/mcp` (and `/mcp`). */
	mcp?: {
		/**
		 * Serve the MCP server at all. On by default: it takes the same API keys as
		 * `/api` and adds no access they don't have. `false` leaves `/admin/mcp` and `/mcp`
		 * as ordinary paths (the admin's, and any page of your own) and drops their OAuth
		 * protected-resource metadata. The SDK is then never loaded.
		 */
		enabled?: boolean;
		/**
		 * Capabilities a caller must hold to use `/mcp` at all, usually a plan's from
		 * `organizationCapabilities` (`['billing.pro']`). Checked on every request, with
		 * an API key or a token from a connected app alike, so a downgrade cuts access
		 * off on the next call. Leave it out to let anyone with a key in.
		 */
		requiredCapabilities?: readonly string[];
		/**
		 * Your section of what an MCP client is told when it connects (Claude, ChatGPT,
		 * Cursor read it before calling a tool), after core's guide to drafts, schemas and
		 * images. Say what's particular to your app: how a good page is put together here,
		 * which blocks suit what, your domain's rules. A function gets the site and caller,
		 * so it can tailor the text to the site's plan or features.
		 */
		instructions?: McpInstructions;
		/**
		 * Longer guides a client reads when it's on that job, like skills: how to write a
		 * homepage, a restaurant's pages, SEO. The instructions list them a line each, and
		 * the `get_guide` tool returns one in full, so they cost nothing until needed.
		 * Keep `instructions` to the rules that apply every time and put the depth here.
		 */
		guides?: readonly McpGuide[];
		/**
		 * Ready-made requests a client offers its user, like "Make my site": Claude lists
		 * them in its "+" menu and asks for their arguments. Each becomes a message the user
		 * sends. Some clients never show prompts, so put what an agent must know in
		 * `instructions` or a guide, never only in a prompt.
		 */
		prompts?: readonly McpPrompt[];
	};
	/**
	 * How many calls a minute one caller may make to `/api` and the MCP server, counted
	 * per API key, per connected app and per signed-in person, as reads, changes and
	 * uploads. Over it, `/api` answers `429` with `Retry-After` and an MCP tool answers
	 * an error saying how long to wait. The defaults (`DEFAULT_CALLER_LIMITS`) suit a
	 * person or an agent at work; set any of them, or `false` to turn it off.
	 *
	 * Counted per process: behind several instances, put a limit in front of them too.
	 *
	 * @example
	 * ```ts
	 * rateLimit: { agent: { write: 30 } }
	 * ```
	 */
	rateLimit?: CallerLimitsConfig | false;
	/**
	 * How many documents of a type an organization may create, such as a plan's
	 * "5 invoices a month". Checked on every create, from the studio, the Local API,
	 * REST, GraphQL and MCP alike, so a limit can't be stepped around. Return `null`
	 * for no limit.
	 *
	 * System writes (`overrideAccess`, as in `systemContext`) aren't limited: seeds,
	 * migrations and jobs act for the instance, not on a plan. Singletons aren't
	 * limited either, as there's only ever one.
	 *
	 * @example
	 * ```ts
	 * documentLimits: async ({ organizationId, type }) =>
	 *   type === 'invoice' && (await planFor(organizationId)) === 'free'
	 *     ? { max: 5, since: startOfMonth(), message: 'The free plan includes 5 invoices a month.' }
	 *     : null
	 * ```
	 */
	documentLimits?: DocumentLimitResolver;
	/**
	 * How many bytes of media an organization may keep, such as a plan's "250 MB".
	 * Checked on every upload (the studio, REST, direct uploads and MCP): one that
	 * would take the organization's total over `maxBytes` is refused with a 413.
	 * Return `null` for no limit.
	 *
	 * @example
	 * ```ts
	 * storageLimits: async ({ organizationId }) =>
	 *   (await planFor(organizationId)) === 'free' ? { maxBytes: 250 * 1024 * 1024 } : null
	 * ```
	 */
	storageLimits?: StorageLimitResolver;
	/**
	 * How many members an organization may have, such as a plan's "3 people".
	 * Checked when an invitation is made (members plus invitations still pending)
	 * and when one is accepted, so a full organization can't be joined. Return
	 * `null` for no limit.
	 */
	memberLimits?: MemberLimitResolver;
	/**
	 * Says whether an organization may use a slug, when one is created and when it's
	 * renamed through the API or the settings page: return a reason to refuse it (the
	 * person sees it), or nothing to allow it. For an app that puts the slug in an
	 * address (`<slug>.example.site`): its own format, reserved names, blocked words.
	 * A rename that keeps the same slug isn't asked about.
	 */
	checkOrganizationSlug?: (
		slug: string,
		context: {
			/** The organization being renamed; absent when one is being created. */
			organizationId?: string;
		}
	) => string | null | undefined | Promise<string | null | undefined>;
	/**
	 * Says whether an organization may use a name, when one is created and when it's
	 * renamed through the API or the settings page: return a reason to refuse it (the
	 * person sees it), or nothing to allow it. The name arrives already cleaned (one
	 * line, trimmed, no invisible characters; `cleanOrganizationName`), so this is
	 * only the app's own rules: blocked words, names that pass for the app's staff, a
	 * shorter limit. A rename that keeps the same name isn't asked about.
	 */
	checkOrganizationName?: (
		name: string,
		context: {
			/** The organization being renamed; absent when one is being created. */
			organizationId?: string;
		}
	) => string | null | undefined | Promise<string | null | undefined>;
	/**
	 * Runs when an owner deletes an organization, after the permission check and
	 * before anything is erased. Throw to stop the delete: nothing is changed, and
	 * the owner sees the error's message. For what the app keeps outside the CMS,
	 * such as a billing subscription that would otherwise outlive its organization.
	 * Also runs when a super admin deletes it, and when its only member deletes their
	 * account. Return a function to run once it's gone (clearing a page cache).
	 *
	 * @example
	 * ```ts
	 * beforeOrganizationDelete: ({ organizationId }) => cancelSubscription(organizationId)
	 * ```
	 */
	beforeOrganizationDelete?: (args: {
		organizationId: string;
		/** Who is deleting it. */
		userId: string;
	}) => OrganizationDeleteCleanup | Promise<OrganizationDeleteCleanup>;
	/**
	 * Runs when an account is deleted, after the workspaces only it belonged to are gone
	 * and before its own rows are. For what the app's own tables hold about a person.
	 * Throw to stop the delete.
	 */
	beforeAccountDelete?: (args: { userId: string }) => Promise<void> | void;
	/**
	 * Whether organizations can be created after the first one. Default `true`.
	 *
	 * `false` is for an app that is one site or one workspace: the first sign-up still
	 * gets its organization, but nobody, super admins included, can add another. The
	 * admin hides "Create organization" (the switcher, God Mode, the invitations page)
	 * and `POST /api/organizations` answers 403. Members, roles and invitations work as
	 * before. With it on, who may create one is God Mode's setting.
	 */
	allowOrganizationCreation?: boolean;
	/**
	 * Where an organization's public site lives, for an app that gives each one a
	 * site. Opt-in: without it, nothing links out. With it, each row in the
	 * organization lists (yours, and God Mode's) gets a "View site" link that opens
	 * in a new tab, so a super admin can look at any site without being a member.
	 * Return nothing for an organization with no site; a resolver that throws
	 * leaves that row without a link rather than failing the list.
	 *
	 * @example
	 * ```ts
	 * organizationSiteUrl: ({ slug }) => `https://${slug}.example.site`
	 * ```
	 */
	organizationSiteUrl?: (organization: {
		id: string;
		slug: string;
	}) => string | null | undefined | Promise<string | null | undefined>;
	/**
	 * Cache adapter for published data queries.
	 * - `undefined` or `null`: no caching (default)
	 * - `CacheAdapter` instance: caches published-perspective reads, invalidated on publish/unpublish
	 */
	cache?: CacheAdapter | null;
	/**
	 * Version history configuration.
	 * - `maxVersions`: Maximum versions to keep per document (rolling). Default: 25. Set to 0 for unlimited.
	 */
	versioning?: {
		maxVersions?: number;
	};
	/**
	 * Background job execution (the DB-backed job queue). Jobs are scheduled via the
	 * database adapter (`scheduleJob`) and driven by `runDueJobs`, which the protected
	 * worker endpoint (`POST /api/internal/workers/run`) and any self-hosted worker loop
	 * both call. Events and scheduling work without this; only *executing* jobs needs it.
	 */
	jobs?: {
		/**
		 * Map of job `type` → handler. A claimed job whose type has no handler is
		 * dead-lettered (an unknown type can never become runnable).
		 */
		handlers?: JobHandlerMap;
		/**
		 * Shared secret authorizing `POST /api/internal/workers/run`
		 * (`Authorization: Bearer <secret>`). Machine-to-machine — platform cron or a
		 * self-hosted worker loop, NOT the user capability system. When unset the endpoint
		 * is disabled (404), so it's never an unauthenticated surface by default; jobs can
		 * still be scheduled, they just won't run until a secret (and a driver) exist.
		 */
		workerSecret?: string;
		/** Max jobs claimed per worker run. Default 10. */
		batchSize?: number;
		/** Lease duration (ms) per claimed job before it's reclaimable. Default 30000. */
		leaseMs?: number;
		/**
		 * Max outbox rows the relay drains per worker run (events fanned out to consumer
		 * delivery jobs). Runs at the top of the same tick as job execution. Default 100 —
		 * fan-out is cheap (a few inserts), so it can clear more per pass than it executes.
		 */
		relayBatchSize?: number;
		/**
		 * Run an in-process job loop inside the app itself — no separate worker process, no
		 * `workerSecret`, no cron. It calls `runJobsBatch` directly on `embeddedIntervalMs`, so
		 * scheduled publishes and event consumers "just work" the moment the app is running. Ideal
		 * for local dev and single-instance self-hosting; for horizontally-scaled prod prefer the
		 * dedicated worker loop / platform cron so N app replicas don't each run a loop. Ticks never
		 * overlap (a slow tick is skipped, not stacked). Default off.
		 */
		embedded?: boolean;
		/** Interval (ms) between embedded loop ticks when `embedded` is on. Default 3000. */
		embeddedIntervalMs?: number;
	};
	/**
	 * Live preview configuration.
	 * - `stega`: Enable stega encoding in preview data pushes so field overlays work
	 *   automatically. Default: true.
	 * - `resolvePerspective`: Decide the read perspective per request. The CMS hook
	 *   runs it and stores the result on `locals.previewPerspective`, which site loads
	 *   inherit via a preview-aware context (see `siteContext`). Defaults to
	 *   `getPreviewPerspective` — `'draft'` only for an authenticated session with
	 *   `?aphex-preview`; `'published'` otherwise. Override to change the signal
	 *   (e.g. a preview token, a different query param, or per-role rules).
	 */
	preview?: {
		stega?: boolean;
		resolvePerspective?: (args: { auth?: Auth; url: URL }) => PreviewPerspective;
	};
	security?: {
		/**
		 * Secret key for signing asset URLs (enables multi-tenant access without exposing API keys)
		 * Should be a long, random string (e.g., 32+ characters)
		 * Required for signed asset URLs to work
		 */
		assetSigningSecret?: string;
		/**
		 * Key used to encrypt plugin secret settings at rest (AES-256-GCM). A long,
		 * random string (32+ chars); keep it out of source and stable across deploys —
		 * rotating it makes existing encrypted secrets undecryptable. When absent,
		 * `type: 'secret'` settings fields are read-only and flagged in the UI (fail
		 * safe — core never stores a secret as plaintext).
		 */
		secretEncryptionKey?: string;
	};
	/**
	 * Register custom HTTP endpoints / middleware onto the Aphex API Hono app.
	 *
	 * Called once at hook init time, BEFORE built-in routes are mounted.
	 * Hono is registration-order-strict, so registering first means:
	 *   - `app.use(path, mw)` actually wraps subsequent built-in handlers
	 *   - `app.METHOD(path, handler)` overrides a built-in route at that path
	 *     (Hono is first-match-wins).
	 *
	 * @example
	 * ```ts
	 * export default defineConfig({
	 *   api: (app) => {
	 *     // Add a new endpoint
	 *     app.post('/send-email', sendEmailHandler);
	 *
	 *     // Wrap a built-in endpoint with side effects
	 *     app.use('/organizations/members', async (c, next) => {
	 *       await next();
	 *       if (c.req.method === 'DELETE' && c.res.ok) notifyRemoval(...);
	 *     });
	 *   }
	 * });
	 * ```
	 */
	api?: (app: Hono<AphexEnv>) => void;
}
