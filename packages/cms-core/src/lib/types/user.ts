// Represents the data stored in the cms_user_profiles table.
export interface UserProfile {
	userId: string;
	role: 'super_admin' | 'admin' | 'editor' | 'viewer';
	preferences?: Record<string, any>;
	/**
	 * When a super admin blocked the account (God Mode), or null. A blocked account
	 * can't sign in, and its sessions, API keys and connected apps reach nothing.
	 */
	blockedAt?: Date | null;
	/** Why, as the super admin wrote it. Shown to other super admins, never to the account. */
	blockedReason?: string | null;
}

// Represents the core user data from the auth provider.
export interface AuthUser {
	id: string;
	email: string;
	name?: string;
	image?: string;
	/** False when the provider knows the address is unconfirmed; unset when it doesn't track it. */
	emailVerified?: boolean;
}

// The final, combined object, composed from the two types above.
export interface CMSUser extends AuthUser, Omit<UserProfile, 'userId'> {}
