import { z } from 'zod';

// ---------- PATCH /instance-settings ----------

export const updateInstanceSettingsRequest = z
	.object({
		allowUserOrgCreation: z.boolean().optional()
	})
	.strict();

// ---------- Inferred TS types ----------

export type UpdateInstanceSettingsRequest = z.infer<typeof updateInstanceSettingsRequest>;

/** The account's address, typed out to confirm deleting it. */
export const deleteInstanceUserRequest = z.object({ email: z.string().trim().min(1) });
export type DeleteInstanceUserRequest = z.infer<typeof deleteInstanceUserRequest>;

// ---------- POST /instance-users/:id/support ----------

/** What a super admin does to someone's account from God Mode. */
export const instanceUserSupportRequest = z.discriminatedUnion('action', [
	/** End every session, on every device. */
	z.object({ action: z.literal('sign-out') }),
	/** Sign out everywhere, void the password, keys and connected apps, email a reset link. */
	z.object({ action: z.literal('lock') }),
	z.object({ action: z.literal('disable-two-factor') }),
	/** Email a reset link to the account's address. */
	z.object({ action: z.literal('send-reset') }),
	/**
	 * Move the account to an address checked with its owner. With `lock`, then secure it,
	 * so the reset link goes to the new address.
	 */
	z.object({
		action: z.literal('change-email'),
		email: z.string().trim().toLowerCase().email(),
		lock: z.boolean().optional()
	}),
	z.object({ action: z.literal('block'), reason: z.string().trim().max(500).optional() }),
	z.object({ action: z.literal('unblock') })
]);
export type InstanceUserSupportRequest = z.infer<typeof instanceUserSupportRequest>;
