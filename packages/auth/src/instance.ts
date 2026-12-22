import { betterAuth, type Auth, type BetterAuthOptions } from 'better-auth';
import { apiKey } from '@better-auth/api-key';
import { twoFactor as twoFactorPlugin } from 'better-auth/plugins';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { cmsLogger } from '@aphexcms/cms-core';
import {
	assertSignUpAllowed,
	createUserProfileWithBootstrap,
	eraseAccountRows,
	isDeletionBlocked,
	SignUpBlockedError,
	type CacheAdapter
} from '@aphexcms/cms-core/server';
import { resolveBootstrapPolicy } from './bootstrap-policy.js';
import type { AphexAuthConfig } from './types.js';
import { defaultTwoFactorOtpEmail } from './email/two-factor-otp.js';
import { defaultEmailVerification, defaultPasswordReset } from './email/link-emails.js';
import { createSecurityEmails, type SecurityContext, type SecurityEmails } from './security.js';
import { checkOAuthRequest, createOAuthPlugin } from './oauth.js';

const securityByInstance = new WeakMap<object, SecurityEmails>();

/** Per-address cooldown between verification emails, in seconds. */
const VERIFICATION_EMAIL_COOLDOWN = 60;

function buildCacheStorage(cache: CacheAdapter) {
	return {
		storage: 'secondary-storage' as const,
		fallbackToDatabase: true,
		customStorage: {
			get: async (key: string) => cache.get(key),
			set: async (key: string, value: string, ttl?: number) => cache.set(key, value, ttl),
			delete: async (key: string) => cache.delete(key),
			// better-auth 1.7's storage also takes these two. Atomic only as far as the
			// cache is: a cache without `increment` counts with a read and a write.
			getAndDelete: async (key: string) => {
				const value = await cache.get(key);
				await cache.delete(key);
				return value;
			},
			increment: async (key: string, ttl: number) => {
				if (cache.increment) return cache.increment(key, ttl);
				const count = ((await cache.get<number>(key)) ?? 0) + 1;
				await cache.set(key, count, ttl);
				return count;
			}
		}
	};
}

/** The `user` an endpoint returned, when it returned one (sign-up's `{ token, user }`). */
function returnedUser(
	returned: unknown
): { id: string; email: string; emailVerified?: boolean } | undefined {
	if (!returned || typeof returned !== 'object' || !('user' in returned)) return undefined;
	const user = (returned as { user: unknown }).user;
	if (!user || typeof user !== 'object') return undefined;
	const { id, email, emailVerified } = user as Record<string, unknown>;
	return typeof id === 'string' && typeof email === 'string'
		? { id, email, emailVerified: emailVerified === true }
		: undefined;
}

/**
 * Sign-in, sign-up and reset limits in the app's cache, so that behind several
 * instances they count together (better-auth keeps them in each process's memory
 * otherwise). Only the limits: sessions stay in the database. better-auth 1.7 asks
 * for one `consume` step: atomic with a cache that can count (`increment`), and a
 * read then a write with one that can't, which can let a burst of simultaneous
 * requests slightly over the limit.
 */
function rateLimitStorage(cache: CacheAdapter) {
	const key = (k: string) => `auth-ratelimit:${k}`;
	return {
		consume: async (k: string, rule: { window: number; max: number }) => {
			const window = Math.floor(Date.now() / 1000 / rule.window);
			const slot = `${key(k)}:${window}`;
			let count: number;
			if (cache.increment) {
				count = await cache.increment(slot, rule.window + 1);
			} else {
				count = ((await cache.get<number>(slot)) ?? 0) + 1;
				await cache.set(slot, count, rule.window + 1);
			}
			if (count <= rule.max) return { allowed: true, retryAfter: null };
			const retryAfter = (window + 1) * rule.window - Math.floor(Date.now() / 1000);
			return { allowed: false, retryAfter: Math.max(1, retryAfter) };
		}
	};
}

/**
 * Builds the better-auth instance from an app's adapters.
 *
 * Everything the studio used to configure by hand lives here — session cookie
 * cache, API-key plugin, rate limits, the CMS user-profile sync, and the
 * password-reset / verification email flows.
 */
/**
 * Platforms that terminate TLS in front of the container and overwrite
 * `x-forwarded-for` with the real client address. Each is identified by a
 * variable only that platform sets, which is what makes the header trustworthy:
 * the app is not reachable except through the proxy that wrote it.
 *
 * The same reasoning — and the same variables — drive `AUTH_URL` derivation in
 * the templates' `docker-entrypoint.sh`.
 *
 * Nothing is trusted when none of them is present. A forwarding header is
 * client-supplied on any request that arrives directly, so trusting one by
 * default would let a caller choose their own IP and bypass rate limiting
 * outright. A shared bucket throttles too much; a spoofable header throttles
 * nothing.
 */
const PROXIED_PLATFORM_VARS = [
	'RAILWAY_PUBLIC_DOMAIN',
	'RENDER_EXTERNAL_URL',
	'FLY_APP_NAME',
	'COOLIFY_URL'
] as const;

function detectIpAddressHeaders(): string[] {
	const env = globalThis.process?.env ?? {};
	const behindKnownProxy = PROXIED_PLATFORM_VARS.some((name) => !!env[name]);
	return behindKnownProxy ? ['x-forwarded-for'] : [];
}

/**
 * The plugins every instance registers, in order: the tuple better-auth types
 * `auth.api` from. Named, because better-auth 1.7's inferred instance type is too
 * large for TypeScript to write into a declaration file.
 */
type AphexAuthPlugins = [
	ReturnType<typeof apiKey>,
	ReturnType<typeof twoFactorPlugin>,
	ReturnType<typeof createOAuthPlugin>,
	SecurityEmails['plugin']
];

type AphexAuthOptions = BetterAuthOptions & { plugins: AphexAuthPlugins };

export type AphexAuthInstance = Auth<AphexAuthOptions>;

export function createAuthInstance(config: AphexAuthConfig): AphexAuthInstance {
	const {
		database: db,
		drizzleDb,
		dialect,
		building = false,
		emailAdapter,
		email: emailConfig,
		cache,
		socialProviders,
		twoFactor,
		appName,
		oauth,
		betterAuth: extend
	} = config;
	const oauthEnabled = oauth?.enabled === true;

	const {
		requireEmailVerification = false,
		inviteOnly = true,
		allowAccountDeletion = false,
		twoFactorMethods = ['totp', 'email'],
		securityEmails = false
	} = config.options ?? {};

	// betterAuth() throws without these, and SvelteKit's analyse pass imports every
	// server module without ever serving a request. Placeholders keep the build
	// green; at runtime `building` is false and a missing secret fails loudly.
	const secret = config.secret || (building ? 'build-placeholder-secret' : undefined);
	const baseURL = config.baseURL || (building ? 'http://localhost:3000' : undefined);
	const trustedOrigins = config.trustedOrigins?.length
		? config.trustedOrigins
		: baseURL
			? [baseURL]
			: [];

	const ipAddressHeaders = config.ipAddressHeaders?.length
		? config.ipAddressHeaders
		: detectIpAddressHeaders();

	/** Sends one auth email, tolerating an unconfigured adapter. */
	async function sendAuthEmail(
		template: 'passwordReset' | 'emailVerification' | 'twoFactorOtp',
		to: string,
		userName: string,
		// A link for the first two templates, a six-digit code for `twoFactorOtp`.
		url: string
	) {
		const from = emailConfig?.from ?? emailAdapter?.defaultFrom;
		if (!emailAdapter || !from) {
			cmsLogger.warn(
				'[Auth]',
				`${template} email not sent: ${emailAdapter ? 'set `from` on the email adapter' : 'no email adapter is configured'}.`
			);
			return;
		}
		const defaults = {
			passwordReset: defaultPasswordReset,
			emailVerification: defaultEmailVerification,
			twoFactorOtp: defaultTwoFactorOtpEmail
		};
		try {
			const { subject, render } = emailConfig?.[template] ?? defaults[template];
			const { html, text } = await render(userName, url);
			const result = await emailAdapter.send({ from, to, subject, html, text });
			if (result.error) {
				cmsLogger.error('[Auth]', `Failed to send ${template} email:`, result.error);
			} else {
				cmsLogger.info('[Auth]', `${template} email sent`);
			}
		} catch (error) {
			cmsLogger.error('[Auth]', `Error sending ${template} email:`, error);
		}
	}

	// Set once the instance exists, for the pieces that need it at request time.
	const built: { instance?: { $context: Promise<SecurityContext & { internalAdapter: any }> } } =
		{};

	const security = createSecurityEmails({
		enabled: securityEmails,
		baseURL,
		authPagesPath: config.authPagesPath ?? '',
		emailAdapter,
		email: emailConfig,
		cache,
		ipAddressHeaders,
		context: async () => {
			if (!built.instance) throw new Error('The auth instance is not built yet.');
			return built.instance.$context;
		}
	});
	if (securityEmails && !emailAdapter && !building) {
		cmsLogger.warn('[Auth]', 'securityEmails is on but no email adapter is configured.');
	}

	const bootstrapPolicy = resolveBootstrapPolicy(config.bootstrap);

	// Keeps the CMS's own user tables in step with better-auth's.
	const userSyncHooks = createAuthMiddleware(async (ctx) => {
		// The account sign-up made: what the endpoint returned (`{ token, user }`), or the
		// session it started. better-auth 1.7 no longer sets `ctx.context.user`.
		const signedUp =
			ctx.path === '/sign-up/email'
				? (ctx.context.newSession?.user ?? returnedUser(ctx.context.returned))
				: undefined;
		if (signedUp) {
			try {
				// Routed through the shared helper rather than writing the row here.
				// This used to insert a hard-coded `role: 'editor'`, which quietly
				// disabled the entire bootstrap policy: `AuthService.getSession` only
				// runs `createUserProfileWithBootstrap` when no profile exists, so a row
				// written at sign-up meant `openFirstUser`, `claimCode` and
				// `allowlistEmail` never got to promote anyone — a fresh instance ended
				// up with no administrator at all.
				//
				// Creating it *here* rather than leaving it to that lazy sync also keeps
				// the profile row — which is what `isInstanceEmpty` counts — in place
				// from the moment the account exists. Deferring it would leave the
				// instance reading as empty until the new user's first page load, and
				// `assertSignUpAllowed` treats an empty instance as the one case where
				// invite-only doesn't apply.
				await createUserProfileWithBootstrap({
					db,
					user: {
						id: signedUp.id,
						email: signedUp.email,
						emailVerified: signedUp.emailVerified === true
					},
					request: ctx.request,
					bootstrap: bootstrapPolicy
				});
			} catch (error) {
				cmsLogger.error('[Auth]', 'Error creating user profile:', error);
			}
		}
	});

	/**
	 * Closes better-auth's own API-key endpoints to the network.
	 *
	 * The api-key plugin mounts `/api-key/create`, `/update`, `/delete` and
	 * `/list` under the auth handler, and the CMS auth hook lets everything under
	 * `/api/auth` through untouched so better-auth can own its own routes. That
	 * combination meant any signed-in user — a viewer included — could mint or
	 * revoke keys by POSTing directly, bypassing the `apiKey.manage` capability
	 * check on the CMS's `/api/settings/api-keys` route, and could write whatever
	 * they liked into the client-writable metadata.
	 *
	 * `ctx.request` is only populated when a call arrived over HTTP; the CMS's own
	 * server-side `auth.api.createApiKey` / `verifyApiKey` calls pass just a body,
	 * so they keep working. That makes the CMS route the single authorized way in,
	 * which is where the capability check and the org binding already live.
	 */
	const blockDirectApiKeyEndpoints = createAuthMiddleware(async (ctx) => {
		if (ctx.path.startsWith('/api-key/') && ctx.request) {
			throw new APIError('NOT_FOUND', {
				message: 'API keys are managed through the CMS, not through the auth endpoint.'
			});
		}
		checkOAuthRequest(oauthEnabled, ctx);
	});

	// better-auth reads `appName` as the default TOTP issuer, so it's what shows up
	// beside the code in the user's authenticator app.
	// Defaults to `{}` rather than `undefined` on purpose: the plugin is registered
	// unconditionally (see the tuple note below), so `config.twoFactor` being unset
	// means "take the defaults", not "no 2FA". Gating anything on its presence
	// would skip that wiring for every app that never wrote a `twoFactor` block —
	// which is most of them, since 2FA works without one.
	const baseTwoFactorOptions = twoFactor === true || !twoFactor ? {} : twoFactor;

	/**
	 * Email delivery for the OTP second factor.
	 *
	 * Gated on the flag *and* on there being somewhere to send mail, because
	 * better-auth advertises `otp` in `twoFactorMethods` purely from whether
	 * `sendOTP` exists. Registering one that can't deliver would show users an
	 * "email me a code" button leading to a code that never arrives — the one
	 * failure mode that locks someone out of their own account.
	 *
	 * An explicit `otpOptions` in the app's config still wins, so this is a
	 * default rather than a ceiling.
	 */
	const wantsEmailOtp = twoFactorMethods.includes('email');
	const canSendOtpEmail =
		wantsEmailOtp && Boolean(emailAdapter && (emailConfig?.from ?? emailAdapter.defaultFrom));
	// Only when asked for by name: email is on by default, and a config with no email
	// adapter hasn't done anything to warn about.
	if (config.options?.twoFactorMethods?.includes('email') && !canSendOtpEmail && !building) {
		cmsLogger.warn(
			'[Auth]',
			"twoFactorMethods includes 'email' but no email adapter is configured — email codes are unavailable."
		);
	}

	// Falling back rather than honouring an empty list: a user who enabled 2FA
	// against a config that offers nothing could never sign in again.
	const offersTotp = twoFactorMethods.includes('totp') || !canSendOtpEmail;

	const twoFactorOptions = {
		...baseTwoFactorOptions,
		// Enrolment normally ends with the user proving they scanned the QR. With
		// no authenticator in the picture there is nothing to prove, so enabling
		// has to complete on its own or 2FA could never be turned on at all.
		...(offersTotp ? {} : { skipVerificationOnEnable: true }),
		...(canSendOtpEmail && !baseTwoFactorOptions.otpOptions
			? {
					otpOptions: {
						async sendOTP({ user, otp }: { user: { name?: string; email: string }; otp: string }) {
							await sendAuthEmail('twoFactorOtp', user.email, user.name || user.email, otp);
						}
					}
				}
			: {})
	};

	const base = {
		baseURL,
		secret,
		trustedOrigins,
		...(appName ? { appName } : {}),
		session: {
			// Verifies the cookie signature without a DB hit. The short maxAge keeps
			// revocation lag tight for role/membership changes, which the per-request
			// RBAC chain re-reads on top of this.
			cookieCache: { enabled: true, maxAge: 60 }
		},
		// Opt-in: mounting `/delete-user` makes account deletion reachable over HTTP for
		// anyone holding a session, and it's irreversible. The `user.deleted` erasure
		// events below only ever fire through this endpoint, so an app that wants
		// right-to-erasure has to turn it on deliberately.
		...(allowAccountDeletion
			? {
					user: {
						deleteUser: {
							enabled: true,
							// Runs before better-auth touches the user row (and after it checked the
							// password), so a refusal or a failure leaves the account able to retry.
							beforeDelete: async (user: { id: string; email: string; image?: string | null }) => {
								try {
									if (config.eraseAccount) await config.eraseAccount(user);
									else await eraseAccountRows(db, user);
								} catch (error) {
									if (isDeletionBlocked(error)) {
										throw new APIError('BAD_REQUEST', { message: error.message });
									}
									throw error;
								}
							}
						}
					}
				}
			: {}),
		advanced: {
			backgroundTasks: {
				handler: (task: unknown) => {
					Promise.resolve(typeof task === 'function' ? task() : task).catch(() => {});
				}
			},
			// Only set when we have a header we trust. Passing an empty list would
			// tell better-auth to look at nothing, which is the same shared-bucket
			// fallback but without the warning that explains it.
			...(ipAddressHeaders.length > 0 ? { ipAddress: { ipAddressHeaders } } : {}),
			...(config.cookieDomain
				? { crossSubDomainCookies: { enabled: true, domain: config.cookieDomain } }
				: {})
		},
		database: drizzleAdapter(drizzleDb as never, { provider: dialect }),
		databaseHooks: {
			user: {
				create: {
					// The rule itself lives in cms-core so every AuthProvider enforces the
					// same one. This hook only supplies Better Auth's lifecycle and error
					// type — running *before* the row is written, so a direct POST to the
					// sign-up endpoint is rejected exactly like a form submission.
					before: async (user: { email?: string }) => {
						try {
							await assertSignUpAllowed({ db, email: user.email, inviteOnly });
						} catch (error) {
							if (error instanceof SignUpBlockedError) {
								throw new APIError('FORBIDDEN', { message: error.message });
							}
							throw error;
						}

						return { data: user };
					}
				}
			},
			session: {
				create: {
					// Every way in (a password, Google, a magic link, after two-factor) makes a
					// session, so this is the one place a blocked account (God Mode) is refused.
					before: async (session: { userId: string }) => {
						const profile = await db.findUserProfileById(session.userId);
						if (profile?.blockedAt) {
							throw new APIError('FORBIDDEN', {
								message: 'This account is blocked. Contact the people who run this site.'
							});
						}
						return { data: session };
					}
				}
			}
		},
		emailAndPassword: {
			enabled: true,
			requireEmailVerification,
			revokeSessionsOnPasswordReset: true,
			onPasswordReset: async (
				{ user }: { user: { id: string; email: string; name?: string } },
				request?: Request
			) => {
				security.notify(user, 'password-changed', { headers: request?.headers });
			},
			sendResetPassword: async ({
				user,
				token
			}: {
				user: { name?: string; email: string };
				token: string;
			}) => {
				// better-auth's default link is /reset-password?token=…; the apps route
				// the token as a path segment instead.
				const resetUrl = `${baseURL || 'http://localhost:5173'}${config.authPagesPath ?? ''}/reset-password/${token}`;
				await sendAuthEmail('passwordReset', user.email, user.name || user.email, resetUrl);
			}
		},
		emailVerification: {
			enabled: true,
			sendOnSignUp: requireEmailVerification,
			autoSignInAfterVerification: true,
			sendVerificationEmail: async ({
				user,
				url
			}: {
				user: { name?: string; email: string };
				url: string;
			}) => {
				// Per-address throttle. The IP rate limit below stops scripted abuse;
				// this caps the damage once an attacker rotates IPs, so a victim's
				// inbox (and the email quota) can't be flooded.
				if (cache) {
					const throttleKey = `verify-email-throttle:${user.email.toLowerCase()}`;
					if (await cache.get<number>(throttleKey)) {
						cmsLogger.info('[Auth]', `Skipping verification email — throttled (${user.email})`);
						return;
					}
					await cache.set(throttleKey, Date.now(), VERIFICATION_EMAIL_COOLDOWN);
				}
				await sendAuthEmail('emailVerification', user.email, user.name || user.email, url);
			}
		},
		rateLimit: {
			// better-auth only rate-limits in production by default; enabled explicitly
			// so the per-endpoint rules below also apply in dev.
			enabled: true,
			window: 60,
			max: 100,
			...(cache ? { customStorage: rateLimitStorage(cache) } : {}),
			customRules: {
				'/send-verification-email': { window: 60, max: 2 },
				// The endpoint is `/request-password-reset`; `/forget-password` is the
				// legacy alias. Keying only on the alias — as this did — left the real
				// endpoint on the generic 100/minute allowance, which is no throttle at
				// all for an email-sending route.
				'/request-password-reset': { window: 60, max: 2 },
				'/forget-password': { window: 60, max: 2 },
				// Registration is open to anyone (that's how Claude and ChatGPT connect),
				// so it's the one OAuth endpoint worth a tight limit.
				'/oauth2/register': { window: 60, max: 10 }
			}
		},
		...(socialProviders ? { socialProviders } : {}),
		hooks: { before: blockDirectApiKeyEndpoints, after: userSyncHooks }
	};

	const apiKeyPlugin = apiKey({
		apiKeyHeaders: ['x-api-key'],
		deferUpdates: true,
		rateLimit: { enabled: true, timeWindow: 1000 * 60 * 60 * 24, maxRequests: 10000 },
		enableMetadata: true,
		...(cache ? buildCacheStorage(cache) : {})
	});

	// One call with a fixed plugin tuple, deliberately. better-auth derives the
	// whole `auth.api.*` surface from the exact tuple it's given: a conditional
	// spread widens it to `(A | B)[]`, and branching into two calls makes the
	// return type a union — both erase the typed endpoints, so `deleteApiKey()`
	// degrades to a bare `Response` and callers lose `.success`.
	//
	// So the 2FA plugin is always registered, and `config.twoFactor` decides its
	// options rather than its presence. Mounting /two-factor/* costs nothing on
	// its own: the behaviour that needs a verification screen only engages for a
	// user who has *enabled* 2FA, which requires the app to have built that UI to
	// call `twoFactor.enable` in the first place.
	// Always registered, like 2FA, so the tuple stays fixed; `oauth.enabled` decides
	// whether its endpoints answer (`checkOAuthRequest`). Its pieces that need the
	// built instance (the verification store) reach it through `built`, which is set
	// before any request can arrive.
	const oauthPlugin = createOAuthPlugin({
		database: db,
		verification: async () => {
			if (!built.instance) throw new Error('The auth instance is not built yet.');
			return (await built.instance.$context).internalAdapter;
		},
		// The MCP server's address, and `/mcp`, where it lived first.
		resources: ['/admin/mcp', '/mcp'].map(
			(path) => `${new URL(baseURL ?? 'http://localhost').origin}${path}`
		)
	});

	const plugins: AphexAuthPlugins = [
		apiKeyPlugin,
		twoFactorPlugin(twoFactorOptions ?? {}),
		oauthPlugin,
		security.plugin
	];
	const options: AphexAuthOptions = { ...base, plugins };

	const instance = betterAuth(extend ? (extend(options) as typeof options) : options);
	built.instance = instance;
	securityByInstance.set(instance, security);
	return instance;
}

/** The security emails built with an instance, for the service that shares it. */
export function securityEmailsOf(instance: AphexAuthInstance): SecurityEmails | undefined {
	return securityByInstance.get(instance);
}
