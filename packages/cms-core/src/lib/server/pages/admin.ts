import { error, redirect } from '@sveltejs/kit';
import { ownsEmail } from '../../auth/verified-email';
import { notifyOwnersOfRole } from '../../auth/team-notice';
import { isAccepted, isExpired } from '../../auth/invitation-status';
import { isGodModePath } from '../../auth/pages';
import { isViewer } from '../../types/auth';
import {
	hasCapability,
	isOAuthOptInCapability,
	resolveCapabilities
} from '../../types/capabilities';
import type { Auth, AuthFeatures, LoginBranding, SessionAuth } from '../../types/auth';
import type { Organization } from '../../types/organization';
import type { SidebarOrganization } from '../../types/sidebar';
import type { EmailAdapter } from '../../email/index';
import type { CMSUser } from '../../types/user';
import type {
	AdminPageData,
	AdminShellData,
	AdminOrganizationListItem,
	AdminOrganizationsData,
	AdminViewData,
	AdminStudioData,
	AdminLoginData,
	AdminInviteData,
	AdminInvitationsData,
	AdminTwoFactorData,
	AdminGodModeData,
	AdminGodModeFeatures
} from '../../admin/view-data';
import { grantedOrganizationCapabilities } from '../../auth/organization-capabilities';
import { getOrganizationTeam } from '../queries/organization-team';
import { getPendingInvitations } from '../queries/pending-invitations';
import { loadOAuthConsent, loadOAuthLogin, loadOAuthSite } from './oauth';
import { cmsLogger } from '../../utils/logger';
import type { CMSConfig } from '../../types/config';
import { isApiDocsEnabled, API_DOCS_PATH } from '../../api/docs-ui';
import { isInstanceUnclaimed } from '../../auth/bootstrap';
import { assertMemberLimit, isLimitError } from '../../local-api/limits';
import { resolveImageCrops } from '../../image/crops';

/**
 * The single SSR load behind the embedded `/admin/[...path]` catch-all. It
 * switches on the rest param and returns the payload for the matching view,
 * discriminated by `view` so `<AphexStudio>` knows what to mount.
 *
 * This is the "feed the routes" half of embedded Aphex: a host wires it in one
 * line (`export const load = createAdminLoad()`), and every admin view a release
 * adds is served without the host touching a file.
 *
 * It works as the catch-all's page load or, better, as the load of
 * `src/routes/admin/+layout.server.ts`: then a page the app adds under `/admin`
 * (`src/routes/admin/sessions/+page.svelte`) renders inside the studio, sidebar
 * included, and one under `/admin/god-mode/` inside God Mode. As a page load, an
 * app's own route under `/admin` wins over the catch-all and gets no sidebar.
 */
export function createAdminLoad() {
	return async function load(event: AdminLoadEvent): Promise<AdminPageData> {
		const view = await loadView(event);
		const standalone = STANDALONE_VIEWS.has(view.view);
		const auth = event.locals.aphexAuth;
		const hasShell = !standalone && auth?.type === 'session';
		return {
			...view,
			title: event.locals.aphexCMS.config.customization?.branding?.title,
			...(import.meta.env.DEV && {
				serverPlugins: (event.locals.aphexCMS.config.plugins ?? []).map((plugin) => plugin.name)
			}),
			standalone,
			shell: hasShell ? await loadShell(event.locals, auth) : null,
			rbac: hasShell
				? {
						role: auth.organizationRole ?? null,
						capabilities: auth.capabilities ?? [],
						organizationCapabilities: [
							...(event.locals.aphexCMS.config.organizationCapabilities?.ids ?? [])
						]
					}
				: undefined
		};
	};
}

interface AdminLoadEvent {
	locals: App.Locals;
	/** No `path` on an app's own page under `/admin`, which the layout load also runs for. */
	params: { path?: string };
	url: URL;
	request: Request;
}

const STANDALONE_VIEWS = new Set<AdminViewData['view']>([
	'login',
	'invitations',
	'invite',
	'reset-password',
	'secure-account',
	'two-factor',
	'oauth-site',
	'oauth-consent'
]);

/** Everything after `/admin/<prefix>/`, or null when the path is something else. */
function tokenAfter(path: string, prefix: string): string | null {
	return path.startsWith(`${prefix}/`) ? path.slice(prefix.length + 1) || null : null;
}

async function loadView(event: AdminLoadEvent): Promise<AdminViewData> {
	const auth = event.locals.aphexAuth;

	// In `src/routes/admin/+layout.server.ts`, this runs for the app's own pages too
	// (`/admin/sessions`), which have no `path` param. Those are the app's: the studio
	// draws the sidebar, or God Mode's header and tabs, around them. The hook has
	// already sent anyone signed out to sign in, and anyone else away from God Mode.
	if (event.params.path === undefined) {
		if (!auth) return loadLogin(event.locals, event.url);
		const godMode = isGodModePath(event.url.pathname);
		if (godMode) requireSuperAdmin(auth);
		return { view: 'app', godMode };
	}

	// `/admin` → path '' (rest param matches zero segments). Trim any trailing
	// slash so `/admin/activity/` and `/admin/activity` resolve the same view.
	const path = event.params.path.replace(/\/+$/, '');

	// The account pages come first: these are the paths the auth hook lets through
	// without a full session (`isPublicAdminPath`).
	const inviteToken = tokenAfter(path, 'invite');
	if (inviteToken) return loadInvite(event.locals, event.url, inviteToken);
	if (path === 'invitations') return loadInvitations(event.locals, event.url);

	const resetToken = tokenAfter(path, 'reset-password');
	if (resetToken) {
		if (auth) throw redirect(302, '/admin');
		return {
			view: 'reset-password',
			token: resetToken,
			branding: await resolveLoginBranding(event.locals, event.url)
		};
	}
	// Signed in or not: the one following it may be on the device they signed in with.
	const secureToken = tokenAfter(path, 'secure-account');
	if (secureToken && event.locals.aphexCMS.auth?.secureAccount) {
		return {
			view: 'secure-account',
			token: secureToken,
			branding: await resolveLoginBranding(event.locals, event.url)
		};
	}
	if (path === 'two-factor') return loadTwoFactor(event);
	// Connecting an app: signed out, sign in first and come back to the flow.
	if (path === 'oauth/login') loadOAuthLogin(event);

	// Login folds into the one admin catch-all (Payload-style). An
	// unauthenticated request to any `/admin/*` URL renders the login view in
	// place rather than redirecting to a host-owned route — so auth adds zero
	// host files. An authenticated user hitting `/admin/login` is sent on to the
	// studio. (The auth hook carries any `?error=` code here via a one-time
	// redirect to `/admin/login`; see `handleAuthHook`.)
	if (!auth) {
		return loadLogin(event.locals, event.url);
	}
	if (path === 'login') {
		throw redirect(302, '/admin');
	}

	if (path === 'oauth/site' || path === 'oauth/consent') {
		if (auth.type !== 'session') throw error(401, 'Session authentication required');
		const branding = await resolveLoginBranding(event.locals, event.url);
		return path === 'oauth/site'
			? loadOAuthSite(event, auth, branding)
			: loadOAuthConsent(event, auth, branding);
	}

	switch (path) {
		case '':
			return loadStudio(event.locals, auth);
		case 'activity':
			// ActivityView fetches /api/jobs and /api/events client-side; the
			// session + capability it needs come from the shell.
			return { view: 'activity' };
		case 'settings': {
			// General (organization identity + danger zone). Requires org.settings;
			// without it, send to the profile page (always available) so the default
			// settings URL never lands on a locked view.
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			if (!hasCapability(auth, 'org.settings')) {
				throw redirect(302, '/admin/settings/account');
			}
			const { databaseAdapter } = event.locals.aphexCMS;
			const [organization, memberRows] = await Promise.all([
				databaseAdapter.findOrganizationById(auth.organizationId),
				databaseAdapter.findOrganizationMembers(auth.organizationId)
			]);
			return {
				view: 'settings',
				tab: 'general',
				organization,
				memberCount: memberRows.length,
				canDelete: auth.organizationRole === 'owner'
			};
		}
		case 'settings/account': {
			// Profile + preferences + security. 2FA availability is derived from the
			// host's auth features (surfaced via config.auth.features) and whether an
			// email adapter exists — no app-only auth-config import.
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			const { databaseAdapter, authFeatures, emailAdapter, auth: provider } = event.locals.aphexCMS;

			// Name/image come from the user row, not the cached session cookie, so a
			// just-edited profile doesn't read back stale. The row wins wholesale
			// when present (an absent image means "removed", not "unchanged").
			const profile = provider ? await provider.getUserById(auth.user.id) : null;
			const user: CMSUser = profile
				? { ...auth.user, name: profile.name, image: profile.image }
				: auth.user;

			const userProfile = await databaseAdapter.findUserProfileById(auth.user.id);
			const userPreferences = userProfile?.preferences ?? null;

			let hasChildOrganizations = false;
			if (auth.organizationId && databaseAdapter.hierarchyEnabled) {
				const childOrgs = await databaseAdapter.getChildOrganizations(auth.organizationId);
				hasChildOrganizations = childOrgs.length > 0;
			}

			const { totpAvailable } = availableTwoFactorMethods(authFeatures, emailAdapter);
			const signInMethods = provider?.signInMethods
				? await provider.signInMethods(auth.user.id).catch(() => null)
				: null;
			const connectedApps = provider?.oauth
				? await provider.oauth.listConnections(auth.user.id, auth.organizationId)
				: null;

			return {
				view: 'settings',
				tab: 'account',
				user,
				userPreferences,
				hasChildOrganizations,
				totpAvailable,
				signInMethods,
				connectedApps,
				currentSessionId: auth.session.id,
				connectedAppOptIns: [...resolveCapabilities(auth)].filter(isOAuthOptInCapability)
			};
		}
		case 'settings/members': {
			// Members is SSR'd (not onMount-fetched) via the shared team query —
			// the same code the HTTP route serves.
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			const team = await getOrganizationTeam(event.locals.aphexCMS, auth, event.url.origin);
			return { view: 'settings', tab: 'members', team };
		}
		case 'settings/roles': {
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			const { rolesService, databaseAdapter, partResolver } = event.locals.aphexCMS;
			const [roles, memberRows] = await Promise.all([
				rolesService.listRoles(auth.organizationId),
				databaseAdapter.findOrganizationMembers(auth.organizationId)
			]);
			// Pre-compute per-role member counts so the panel needs no user/org join.
			const roleMemberCounts: Record<string, number> = {};
			for (const m of memberRows) {
				roleMemberCounts[m.role] = (roleMemberCounts[m.role] ?? 0) + 1;
			}
			return {
				view: 'settings',
				tab: 'roles',
				roles,
				// A role can't grant what only the organization grants, so don't offer it.
				capabilityCatalog: partResolver
					.capabilityCatalog()
					.filter(
						(definition) =>
							!event.locals.aphexCMS.config.organizationCapabilities?.ids.includes(definition.id)
					),
				roleMemberCounts
			};
		}
		case 'settings/api-keys': {
			// Personal + service tokens, scoped to the caller's organization. The
			// listing comes through the AuthProvider port (host owns better-auth);
			// the key secret is never returned — it exists once, at creation.
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			if (!hasCapability(auth, 'apiKey.manage')) {
				throw error(403, 'You do not have permission to manage API keys');
			}
			const { auth: provider, config } = event.locals.aphexCMS;
			const allKeys = provider?.listApiKeys ? await provider.listApiKeys(auth.user.id) : [];
			// Keys carry their owning org in metadata; show only this org's.
			const apiKeys = allKeys.filter((key) => key.organizationId === auth.organizationId);
			return {
				view: 'settings',
				tab: 'api-keys',
				apiKeys,
				organizationRole: auth.organizationRole ?? null,
				// Resolved here rather than assumed in the component: the reference is
				// unmounted on an instance that opts out, and a link to a 404 is worse
				// than no link. Same predicate the route itself mounts on.
				apiDocsHref: isApiDocsEnabled(config) ? API_DOCS_PATH : null
			};
		}
		case 'settings/plugins':
			// PluginSettingsPanel renders app-provided plugins (passed to
			// AphexStudio as a prop) and reads/writes its own settings via the API.
			return { view: 'settings', tab: 'plugins' };
		case 'organizations':
			if (auth.type !== 'session') {
				throw error(401, 'Session authentication required');
			}
			return {
				view: 'organizations',
				organizations: await loadUserOrganizations(event.locals, auth),
				parentOption: await loadParentOption(event.locals, auth)
			};
		case 'god-mode': {
			requireSuperAdmin(auth);
			const organizations = await event.locals.aphexCMS.databaseAdapter.findAllOrganizations();
			const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
			return {
				view: 'god-mode',
				tab: 'general',
				organizations: {
					total: organizations.length,
					lastWeek: organizations.filter(
						(organization) => new Date(organization.createdAt).getTime() > weekAgo
					).length
				}
			};
		}
		case 'god-mode/organizations': {
			requireSuperAdmin(auth);
			const { databaseAdapter } = event.locals.aphexCMS;
			const session = auth as SessionAuth;
			const [organizations, instanceSettings, memberships] = await Promise.all([
				databaseAdapter.findAllOrganizations(),
				databaseAdapter.getInstanceSettings(),
				databaseAdapter.findUserOrganizations(session.user.id)
			]);
			// The super admin's own role in each, so the list only offers a switch
			// the server will allow; the rest can still be looked at on their site.
			const roles = new Map(
				memberships.map(({ organization, member }) => [organization.id, member.role])
			);
			return {
				view: 'god-mode',
				tab: 'organizations',
				organizations: await Promise.all(
					organizations.map((organization) =>
						describeOrganization(event.locals, organization, {
							role: roles.get(organization.id) ?? '',
							isActive: organization.id === session.organizationId,
							isMember: roles.has(organization.id)
						})
					)
				),
				allowUserOrgCreation: instanceSettings.allowUserOrgCreation ?? false,
				canCreate: event.locals.aphexCMS.config.allowOrganizationCreation !== false,
				features: await loadGodModeFeatures(event.locals, organizations)
			};
		}
		case 'god-mode/users':
			return loadGodModeUsers(event, auth);
		default:
			throw error(404, `Unknown admin route: /admin/${path}`);
	}
}

const GOD_MODE_USERS_PER_PAGE = 50;

async function loadGodModeUsers(event: AdminLoadEvent, auth: Auth): Promise<AdminGodModeData> {
	requireSuperAdmin(auth);
	const { databaseAdapter, auth: provider } = event.locals.aphexCMS;
	if (!provider?.listUsers) throw error(404, 'Accounts are managed elsewhere');
	const search = event.url.searchParams.get('q')?.trim() ?? '';
	const page = Math.max(1, Math.trunc(Number(event.url.searchParams.get('page'))) || 1);
	const { users, total } = await provider.listUsers({
		search,
		limit: GOD_MODE_USERS_PER_PAGE,
		offset: (page - 1) * GOD_MODE_USERS_PER_PAGE
	});
	const selfId = auth.type === 'session' ? auth.user.id : null;
	return {
		view: 'god-mode',
		tab: 'users',
		total,
		search,
		page,
		pages: Math.max(1, Math.ceil(total / GOD_MODE_USERS_PER_PAGE)),
		support: {
			signOut: Boolean(provider.signOutEverywhere),
			lock: Boolean(provider.lockAccount),
			disableTwoFactor: Boolean(provider.disableTwoFactor),
			changeEmail: Boolean(provider.changeUserEmail)
		},
		users: await Promise.all(
			users.map(async (user) => {
				const [memberships, profile] = await Promise.all([
					databaseAdapter.findUserOrganizations(user.id),
					databaseAdapter.findUserProfileById(user.id)
				]);
				return {
					id: user.id,
					name: user.name,
					email: user.email,
					createdAt: new Date(user.createdAt).toISOString(),
					organizations: await Promise.all(
						memberships.map(async ({ organization, member }) => ({
							name: organization.name,
							role: member.role,
							isOnlyMember:
								(await databaseAdapter.findOrganizationMembers(organization.id)).length === 1
						}))
					),
					canDelete:
						Boolean(provider.deleteUser) && user.id !== selfId && profile?.role !== 'super_admin',
					canSupport: user.id !== selfId && profile?.role !== 'super_admin',
					blocked: profile?.blockedAt
						? {
								at: new Date(profile.blockedAt).toISOString(),
								reason: profile.blockedReason ?? null
							}
						: null,
					twoFactorEnabled: user.twoFactorEnabled ?? null
				};
			})
		)
	};
}

/**
 * The per-organization feature switches, or `null` when the config can't store them.
 * Read through `grantedOrganizationCapabilities`, the same function the auth hook
 * uses, so a switch shows exactly what a request in that organization would get.
 */
async function loadGodModeFeatures(
	locals: App.Locals,
	organizations: Array<{ id: string }>
): Promise<AdminGodModeFeatures | null> {
	const { config, databaseAdapter } = locals.aphexCMS;
	const declared = config.organizationCapabilities;
	if (!declared?.set) return null;
	const entries = await Promise.all(
		organizations.map(
			async (organization) =>
				[
					organization.id,
					await grantedOrganizationCapabilities(declared, organization.id, databaseAdapter)
				] as const
		)
	);
	return {
		available: declared.ids.map((id) => ({
			id,
			title: declared.labels?.[id]?.title ?? id,
			...(declared.labels?.[id]?.description
				? { description: declared.labels[id].description }
				: {})
		})),
		granted: Object.fromEntries(entries)
	};
}

/** Everything the sidebar shows, from the session and the database. */
async function loadShell(locals: App.Locals, auth: SessionAuth): Promise<AdminShellData> {
	const { databaseAdapter, aiProvider } = locals.aphexCMS;
	const [memberships, canCreate, faviconUrl] = await Promise.all([
		databaseAdapter.findUserOrganizations(auth.user.id),
		canCreateOrganization(locals, auth),
		resolveFavicon(locals, auth)
	]);

	const organizations: SidebarOrganization[] = memberships.map(({ organization, member }) => ({
		id: organization.id,
		name: organization.name,
		slug: organization.slug,
		role: member.role,
		isActive: organization.id === auth.organizationId,
		metadata: organization.metadata
	}));
	// On a tenant's URL the URL picks the organization, so switching in place, or to a
	// new organization, would do nothing. The switcher shows only this one.
	const pinned = Boolean(locals.aphexTenantOrganization);
	const activeOrganization = organizations.find((organization) => organization.isActive);

	return {
		auth,
		organizations: pinned && activeOrganization ? [activeOrganization] : organizations,
		activeOrganization,
		canCreateOrganization: canCreate && !pinned,
		// The assistant's route 404s with no provider, so don't offer it.
		agentEnabled: Boolean(aiProvider),
		faviconUrl
	};
}

/** A branding lookup must never take the admin down, so a resolver that throws means none. */
async function resolveFavicon(locals: App.Locals, auth: SessionAuth): Promise<string | null> {
	const favicon = locals.aphexCMS.config.customization?.branding?.favicon;
	if (typeof favicon !== 'function') return favicon ?? null;
	try {
		return (await favicon({ aphex: locals.aphexCMS, auth })) ?? null;
	} catch {
		return null;
	}
}

async function loadParentOption(
	locals: App.Locals,
	auth: SessionAuth
): Promise<AdminOrganizationsData['parentOption']> {
	const { databaseAdapter } = locals.aphexCMS;
	if (!databaseAdapter.hierarchyEnabled || !hasCapability(auth, 'org.settings')) return null;
	const organization = await databaseAdapter.findOrganizationById(auth.organizationId);
	return organization ? { id: organization.id, name: organization.name } : null;
}

async function canCreateOrganization(
	locals: App.Locals,
	auth: { user: CMSUser }
): Promise<boolean> {
	if (locals.aphexCMS.config.allowOrganizationCreation === false) return false;
	if (auth.user.role === 'super_admin') return true;
	const settings = await locals.aphexCMS.databaseAdapter.getInstanceSettings();
	return settings.allowUserOrgCreation ?? false;
}

function requireSuperAdmin(auth: Auth): void {
	if (auth.type !== 'session' || auth.user.role !== 'super_admin') {
		throw redirect(302, '/admin');
	}
}

async function describeOrganization(
	locals: App.Locals,
	organization: Organization,
	membership: { role: string; isActive: boolean; isMember: boolean }
): Promise<AdminOrganizationListItem> {
	const { databaseAdapter, auth: provider, config } = locals.aphexCMS;
	const [members, siteUrl] = await Promise.all([
		databaseAdapter.findOrganizationMembers(organization.id),
		siteUrlOf(config.organizationSiteUrl, organization)
	]);
	const owner = members.find((member) => member.role === 'owner');
	const ownerUser = owner ? await provider?.getUserById(owner.userId) : null;
	// One row with a missing or unreadable date leaves its date off rather than failing the list.
	const created = new Date(organization.createdAt);
	return {
		id: organization.id,
		name: organization.name,
		slug: organization.slug,
		...membership,
		memberCount: members.length,
		ownerEmail: ownerUser?.email,
		...(Number.isNaN(created.getTime()) ? {} : { createdAt: created.toISOString() }),
		...(siteUrl ? { siteUrl } : {})
	};
}

/** The app's address for an organization's public site, if it gave one; a failure means no link. */
async function siteUrlOf(
	resolve: CMSConfig['organizationSiteUrl'],
	organization: Organization
): Promise<string | undefined> {
	if (!resolve) return undefined;
	try {
		const url = await resolve({ id: organization.id, slug: organization.slug });
		return url || undefined;
	} catch (error) {
		cmsLogger.warn(`organizationSiteUrl failed for ${organization.slug}:`, error);
		return undefined;
	}
}

async function loadUserOrganizations(
	locals: App.Locals,
	auth: SessionAuth
): Promise<AdminOrganizationListItem[]> {
	const memberships = await locals.aphexCMS.databaseAdapter.findUserOrganizations(auth.user.id);
	return Promise.all(
		memberships.map(({ organization, member }) =>
			describeOrganization(locals, organization, {
				role: member.role,
				isActive: organization.id === auth.organizationId,
				isMember: true
			})
		)
	);
}

/**
 * Login view payload. Reads only `locals.aphexCMS`, so the unauthenticated path
 * stays fully core-owned — the facts the view can't derive in the browser
 * (whether the instance is unclaimed, whether verification is required, where
 * sign-up lands) are resolved here.
 */
async function loadLogin(locals: App.Locals, url: URL): Promise<AdminLoginData> {
	const { databaseAdapter, authFeatures } = locals.aphexCMS;
	const unclaimed = await isInstanceUnclaimed(databaseAdapter);
	const branding = await resolveLoginBranding(locals, url);
	const tenant = locals.aphexTenantOrganization;

	return {
		view: 'login',
		organization: tenant ? { name: tenant.name, slug: tenant.slug } : null,
		requireEmailVerification: authFeatures?.requireEmailVerification ?? false,
		socialProviders: authFeatures?.socialProviders ?? [],
		unclaimed,
		// The bootstrap owner gets an organization during their first session;
		// every later account must explicitly review pending invitations.
		signUpDestination: unclaimed ? '/admin' : '/admin/invitations',
		branding
	};
}

/**
 * Per-tenant branding, resolved pre-auth from the request (host owns the
 * subdomain→org policy). A resolver that throws or returns nothing falls back to the
 * default, because a branding lookup must never block someone from getting in.
 */
async function resolveLoginBranding(locals: App.Locals, url: URL): Promise<LoginBranding | null> {
	const { databaseAdapter, config } = locals.aphexCMS;
	const organization = locals.aphexTenantOrganization ?? null;
	const resolveBranding = config.auth?.loginBranding;
	if (!resolveBranding) return organization ? brandingOf(organization) : null;
	try {
		return (await resolveBranding({ url, host: url.host, databaseAdapter, organization })) ?? null;
	} catch {
		return null;
	}
}

/** A tenant's sign-in pages show its name, logo and colour with no `loginBranding`. */
function brandingOf(organization: Organization): LoginBranding {
	const { metadata } = organization;
	return {
		title: organization.name,
		tagline: `Sign in to ${organization.name}`,
		logoUrl: metadata?.theme?.logoUrl || metadata?.logo || undefined,
		accentColor: metadata?.theme?.primaryColor || undefined
	};
}

/**
 * Email needs an adapter behind it, and TOTP comes back if dropping it would leave no
 * factor at all, because a challenge offering nothing is a locked account.
 */
function availableTwoFactorMethods(
	features: AuthFeatures | undefined,
	emailAdapter: EmailAdapter | null | undefined
): { totpAvailable: boolean; otpAvailable: boolean } {
	const methods = features?.twoFactorMethods ?? ['totp', 'email'];
	const otpAvailable = methods.includes('email') && emailAdapter != null;
	return { otpAvailable, totpAvailable: methods.includes('totp') || !otpAvailable };
}

async function loadTwoFactor(event: AdminLoadEvent): Promise<AdminTwoFactorData> {
	if (event.locals.aphexAuth) throw redirect(302, '/admin');

	const { auth: provider, authFeatures, emailAdapter } = event.locals.aphexCMS;
	if (provider?.hasPendingTwoFactor?.(event.request) === false) {
		throw redirect(302, '/admin/login?error=two_factor_expired');
	}

	return {
		view: 'two-factor',
		...availableTwoFactorMethods(authFeatures, emailAdapter),
		branding: await resolveLoginBranding(event.locals, event.url)
	};
}

async function loadInvitations(locals: App.Locals, url: URL): Promise<AdminInvitationsData> {
	const auth = locals.aphexAuth;
	if (!auth || auth.type === 'api_key') throw redirect(302, '/admin/login');

	const pending = await getPendingInvitations(locals.aphexCMS.databaseAdapter, auth.user.email);
	// On a tenant's URL, only joining that organization gets someone in, so that's
	// the only invitation to show, and creating an organization is no way forward.
	const tenant = locals.aphexTenantOrganization;
	return {
		view: 'invitations',
		pendingInvitations: tenant
			? pending.filter((invitation) => invitation.organizationId === tenant.id)
			: pending,
		needsInvitationLink: !ownsEmail(auth.user),
		hasOrganization: auth.type === 'session',
		canCreateOrganization: !tenant && (await canCreateOrganization(locals, auth)),
		userEmail: auth.user.email,
		branding: await resolveLoginBranding(locals, url),
		notMemberOf: tenant && auth.type !== 'session' ? tenant.name : null
	};
}

async function loadInvite(locals: App.Locals, url: URL, token: string): Promise<AdminInviteData> {
	const { databaseAdapter } = locals.aphexCMS;
	const auth = locals.aphexAuth;
	const branding = await resolveLoginBranding(locals, url);
	const base: Pick<AdminInviteData, 'view' | 'token' | 'branding'> = {
		view: 'invite',
		token,
		branding
	};
	const closed = { ...base, invitation: null, organization: null };

	const invitation = await databaseAdapter.findInvitationByToken(token);
	if (!invitation) return { ...closed, status: 'invalid' };
	if (isAccepted(invitation)) return { ...closed, status: 'already_accepted' };
	if (isExpired(invitation)) return { ...closed, status: 'expired' };

	const organization = await databaseAdapter.findOrganizationById(invitation.organizationId);
	const details = {
		...base,
		invitation: { email: invitation.email, role: invitation.role },
		organization: organization ? { name: organization.name, slug: organization.slug } : null
	};

	// Signed in, with or without an organization yet: this is what gets them one.
	if (auth && auth.type !== 'api_key') {
		if (auth.user.email.toLowerCase() !== invitation.email.toLowerCase()) {
			return { ...details, status: 'email_mismatch' };
		}
		try {
			await assertMemberLimit(
				locals.aphexCMS.config.memberLimits,
				invitation.organizationId,
				databaseAdapter
			);
		} catch (error) {
			if (isLimitError(error)) return { ...details, status: 'full', message: error.message };
			throw error;
		}
		await databaseAdapter.acceptInvitation(token, auth.user.id);
		void notifyOwnersOfRole(locals.aphexCMS, {
			organizationId: invitation.organizationId,
			userId: auth.user.id,
			role: invitation.role,
			actorId: invitation.invitedBy,
			origin: url.origin
		});
		await databaseAdapter.updateUserSession(auth.user.id, invitation.organizationId);
		throw redirect(302, '/admin');
	}

	return { ...details, status: 'open' };
}

/**
 * Studio view (structure / vision / media) payload. Reads only `locals.aphexCMS`
 * and the session, so it is fully core-owned — no app wiring beyond the mount.
 */
async function loadStudio(locals: App.Locals, auth: Auth): Promise<AdminStudioData> {
	try {
		const { cmsEngine, databaseAdapter } = locals.aphexCMS;

		// A schema that failed validation at boot is surfaced as a banner rather
		// than a crash, so the editor can still see what's wrong.
		const schemaError = (locals.aphexCMS as { schemaError?: { message: string } }).schemaError;
		if (schemaError) {
			return {
				view: 'studio',
				documentTypes: [],
				schemaError: { message: schemaError.message },
				graphqlSettings: null,
				isReadOnly: false,
				userPreferences: null
			};
		}

		const documentTypes = await cmsEngine.listDocumentTypes();

		const userProfile = await databaseAdapter.findUserProfileById(
			auth.type === 'session' ? auth.user.id : ''
		);
		const userPreferences = userProfile?.preferences ?? null;

		// GraphQL is built in and on by default; the shape matches AdminApp's prop.
		const graphqlSettings = locals.aphexCMS?.graphqlSettings ?? null;

		// Viewers see the admin read-only. API-key sessions never render the admin.
		const isReadOnly = auth.type === 'session' ? isViewer(auth) : false;

		return {
			view: 'studio',
			documentTypes,
			schemaError: null,
			graphqlSettings,
			isReadOnly,
			userPreferences,
			imageCrops: resolveImageCrops(locals.aphexCMS?.config?.images)
		};
	} catch (err) {
		return {
			view: 'studio',
			documentTypes: [],
			schemaError: {
				message: err instanceof Error ? err.message : 'Unknown schema error'
			},
			graphqlSettings: null,
			isReadOnly: false,
			userPreferences: null
		};
	}
}
