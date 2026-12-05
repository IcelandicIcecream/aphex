import { getContext, setContext } from 'svelte';
import type { Readable } from 'svelte/store';

/**
 * Client-side auth seam — the browser twin of the server `AuthProvider`.
 *
 * The account settings panels (change password, two-factor, delete account) are
 * auth mutations, which only the host's auth provider can perform. Core stays
 * provider-agnostic, so instead of importing the host's `authClient` it depends
 * on this interface; the host passes a provider-backed implementation to
 * `<AphexStudio adminAuthClient={…}>`, which publishes it here for the panels to
 * read. The shapes mirror Better Auth's client so a host wrapper is a near
 * pass-through, but any provider that satisfies the interface works.
 */

/** Result envelope: `{ data?, error? }`, matching Better Auth's client calls. */
export interface AdminAuthResult<T = unknown> {
	data?: T | null;
	error?: { message?: string; code?: string } | null;
}

/**
 * Reactive session, as a Svelte store. Only `user.twoFactorEnabled` is read by
 * the panels; `refetch` forces an uncached read (the signed session cookie is
 * cached ~60s and isn't rewritten when 2FA toggles).
 */
export interface AdminSessionState {
	data?: { user?: { twoFactorEnabled?: boolean | null } | null } | null;
	refetch?: (opts?: { query?: { disableCookieCache?: boolean } }) => Promise<unknown>;
}

/** One signed-in device, as the account page lists it. */
export interface AdminDeviceSession {
	id: string;
	token: string;
	userAgent?: string | null;
	createdAt: Date | string;
	updatedAt: Date | string;
}

export interface AdminAuthClient {
	/**
	 * Sign-in / sign-up / verification live on the same seam because the embedded
	 * login view (`/admin/login`, folded into the admin catch-all) is core-mounted
	 * and must drive the host's auth provider without importing it. They are
	 * optional: a host that only wants the account-security panels (and keeps its
	 * own login route) can omit them, and `LoginView` guards on their presence.
	 */
	signIn?(input: { email: string; password: string }): Promise<AdminAuthResult>;

	signUp?(input: {
		email: string;
		password: string;
		name: string;
		callbackURL?: string;
	}): Promise<AdminAuthResult>;

	sendVerificationEmail?(input: { email: string; callbackURL?: string }): Promise<AdminAuthResult>;

	/**
	 * Starts sign-in with a social provider (`'google'`, …). The provider's page takes
	 * over the browser and comes back to `callbackURL`, `newUserCallbackURL` for a new
	 * account, or `errorCallbackURL` with `?error=<code>` when sign-in was refused.
	 * The login view shows a button per provider in `AuthFeatures.socialProviders`.
	 */
	signInSocial?(input: {
		provider: string;
		callbackURL: string;
		newUserCallbackURL?: string;
		errorCallbackURL?: string;
	}): Promise<AdminAuthResult>;

	/**
	 * Ends the session. Required: the sidebar's Sign out and the invitations page call it,
	 * and without it they'd reload the admin with the person still signed in.
	 */
	signOut(): Promise<unknown>;

	/**
	 * Did a successful password check return a two-factor challenge instead of a
	 * session? (Better Auth returns `{ twoFactorRedirect: true }`.) Core can't know
	 * the provider's shape, so the host answers.
	 */
	isTwoFactorRedirect?(data: unknown): boolean;

	changePassword(input: {
		currentPassword: string;
		newPassword: string;
		revokeOtherSessions?: boolean;
	}): Promise<AdminAuthResult>;

	/**
	 * The devices signed in to this account. The account page hides the list when a host
	 * doesn't provide all three.
	 */
	listSessions?(): Promise<AdminAuthResult<AdminDeviceSession[]>>;
	revokeSession?(input: { token: string }): Promise<AdminAuthResult>;
	revokeOtherSessions?(): Promise<AdminAuthResult>;

	deleteUser(input: { password: string }): Promise<AdminAuthResult>;

	twoFactor: {
		/**
		 * Starts two-factor. With an authenticator app it hands back what to scan
		 * (`totpURI`) and the backup codes. With email codes only, two-factor is on
		 * already and there's nothing to scan: no `totpURI`. In Aphex's terms, so an
		 * adapter translates its library's answer (better-auth 1.7 adds a `method`).
		 */
		enable(input: {
			password: string;
		}): Promise<AdminAuthResult<{ totpURI?: string; backupCodes?: string[] }>>;
		verifyTotp(input: { code: string; trustDevice?: boolean }): Promise<AdminAuthResult>;
		/**
		 * The sign-in challenge's other two ways through. Each is hidden from the
		 * challenge page when the host doesn't provide it.
		 */
		sendOtp?(): Promise<AdminAuthResult>;
		verifyOtp?(input: { code: string; trustDevice?: boolean }): Promise<AdminAuthResult>;
		verifyBackupCode?(input: { code: string; trustDevice?: boolean }): Promise<AdminAuthResult>;
		disable(input: { password: string }): Promise<AdminAuthResult>;
		generateBackupCodes(input: {
			password: string;
		}): Promise<AdminAuthResult<{ backupCodes: string[] }>>;
	};

	/** Reactive session store (e.g. Better Auth's `authClient.useSession()`). */
	useSession(): Readable<AdminSessionState>;
}

const ADMIN_AUTH_CLIENT_KEY = Symbol.for('aphex.admin.authClient');

/** Publish the admin auth client to descendants (call once in the shell). */
export function setAdminAuthClient(client: AdminAuthClient): void {
	setContext(ADMIN_AUTH_CLIENT_KEY, client);
}

/**
 * Read the admin auth client. Returns `undefined` when the host didn't provide
 * one — the account security panels guard on it and show a hint rather than
 * throw, so an app that opts out of those panels still renders the rest.
 */
export function useAdminAuthClient(): AdminAuthClient | undefined {
	return getContext<AdminAuthClient | undefined>(ADMIN_AUTH_CLIENT_KEY);
}
