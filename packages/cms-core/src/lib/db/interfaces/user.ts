import type { UserProfile } from '../../types/index';
import type { UserSessionPreferences } from '../../types/organization';

export interface NewUserProfileData {
	userId: string;
	role?: 'super_admin' | 'admin' | 'editor' | 'viewer';
	preferences?: Record<string, any>;
}

/**
 * Defines database operations for managing user profiles.
 */
export interface UserProfileAdapter {
	createUserProfile(data: NewUserProfileData): Promise<UserProfile>;
	findUserProfileById(userId: string): Promise<UserProfile | null>;
	deleteUserProfile(userId: string): Promise<boolean>;
	updateUserPreferences(
		userId: string,
		preferences: Partial<UserSessionPreferences>
	): Promise<void>;
	/**
	 * Block an account (`{ reason }`) or lift the block (`null`). False when the
	 * account has no profile. Enforcing it is the auth provider's job: it refuses new
	 * sessions and every credential acting for a blocked account.
	 */
	setUserBlocked(userId: string, block: { reason: string | null } | null): Promise<boolean>;
}
