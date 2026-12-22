import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import {
	deleteInstanceUserRequest,
	instanceUserSupportRequest
} from '../../../api/schemas/instance';
import { isEmailTakenError, type AccountSupportAction } from '../../../auth/provider';
import { eraseAccount, isDeletionBlocked } from '../../../auth/erase';
import { cmsLogger } from '../../../utils/logger';
import type { AphexEnv } from '../index';

/** Accounts across the instance, for super admins (God Mode). */
export const instanceUsersRouter: Hono<AphexEnv> = new Hono<AphexEnv>()
	.post(
		'/:id/support',
		zValidator('json', instanceUserSupportRequest, (result, c) => {
			if (!result.success) {
				return c.json(
					{ success: false, error: 'Invalid request body', issues: result.error.issues },
					400
				);
			}
		}),
		async (c) => {
			const auth = c.var.auth;
			if (!auth || auth.type !== 'session') {
				return c.json({ success: false, error: 'Unauthorized' }, 401);
			}
			const refuse = (status: 400 | 403 | 404 | 409, message: string) =>
				c.json({ success: false, error: message, message }, status);
			if (auth.user.role !== 'super_admin') {
				return refuse(403, 'Only super admins can act on accounts');
			}

			const cms = c.var.aphexCMS;
			const provider = cms.auth;
			const db = cms.databaseAdapter;
			const id = c.req.param('id');
			if (!provider) return refuse(404, 'Accounts are managed elsewhere');
			// Their own has Account settings, which ask for the password.
			if (id === auth.user.id) return refuse(400, 'Change your own account in Account settings');
			const user = await provider.getUserById(id);
			if (!user) return refuse(404, 'Account not found');
			const profile = await db.findUserProfileById(id);
			if (profile?.role === 'super_admin') {
				return refuse(403, 'Another super admin’s account can’t be changed here');
			}

			const body = c.req.valid('json');
			const missing = () => refuse(404, 'This sign-in provider can’t do that');
			// A record of who did what, and the owner hears about it by email.
			const done = async (action: AccountSupportAction | null, passwordReset = false) => {
				cmsLogger.info(
					'[God Mode]',
					`${auth.user.email} (${auth.user.id}) did "${body.action}" on ${user.email} (${id})`
				);
				if (action) await provider.notifySupportAction?.(id, action);
				return c.json({ success: true, data: { passwordReset } });
			};

			try {
				switch (body.action) {
					case 'sign-out':
						if (!provider.signOutEverywhere) return missing();
						await provider.signOutEverywhere(id);
						return await done('signed-out');
					case 'lock': {
						if (!provider.lockAccount) return missing();
						const { passwordReset } = await provider.lockAccount(id);
						return await done('locked', passwordReset);
					}
					case 'disable-two-factor':
						if (!provider.disableTwoFactor) return missing();
						await provider.disableTwoFactor(id);
						return await done('two-factor-disabled');
					case 'send-reset':
						// The reset email is the owner's notice.
						await provider.requestPasswordReset(user.email);
						return await done(null, true);
					case 'change-email': {
						if (!provider.changeUserEmail) return missing();
						if (body.lock && !provider.lockAccount) return missing();
						await provider.changeUserEmail(id, body.email);
						await provider.notifySupportAction?.(id, 'email-changed');
						// After the change, so the reset link goes to the new address.
						if (body.lock && provider.lockAccount) {
							const { passwordReset } = await provider.lockAccount(id);
							return await done('locked', passwordReset);
						}
						return await done(null);
					}
					case 'block': {
						// An account that never opened the admin has no profile yet.
						if (!profile) await db.createUserProfile({ userId: id });
						await db.setUserBlocked(id, { reason: body.reason || null });
						// Blocking refuses new sessions; this ends the ones it has.
						await provider.signOutEverywhere?.(id);
						return await done('blocked');
					}
					case 'unblock':
						await db.setUserBlocked(id, null);
						return await done('unblocked');
				}
			} catch (error) {
				if (isEmailTakenError(error)) return refuse(409, error.message);
				cmsLogger.error(`[God Mode] "${body.action}" on ${id} failed:`, error);
				return c.json({ success: false, error: 'That didn’t work. Try again.' }, 500);
			}
		}
	)
	.delete(
		'/:id',
		zValidator('json', deleteInstanceUserRequest, (result, c) => {
			if (!result.success) {
				return c.json(
					{ success: false, error: 'Invalid request body', issues: result.error.issues },
					400
				);
			}
		}),
		async (c) => {
			const auth = c.var.auth;
			if (!auth || auth.type !== 'session') {
				return c.json({ success: false, error: 'Unauthorized' }, 401);
			}
			const refuse = (status: 400 | 403 | 404, message: string) =>
				c.json({ success: false, error: message, message }, status);
			if (auth.user.role !== 'super_admin') {
				return refuse(403, 'Only super admins can delete accounts');
			}

			const cms = c.var.aphexCMS;
			const id = c.req.param('id');
			if (!cms.auth?.deleteUser) return refuse(404, 'Accounts are managed elsewhere');
			// Their own has a page that asks for the password.
			if (id === auth.user.id) return refuse(400, 'Delete your own account in Account settings');

			const user = await cms.auth.getUserById(id);
			if (!user) return refuse(404, 'Account not found');
			if (c.req.valid('json').email.toLowerCase() !== user.email.toLowerCase()) {
				return refuse(400, 'The address doesn’t match this account');
			}
			const profile = await cms.databaseAdapter.findUserProfileById(id);
			if (profile?.role === 'super_admin') {
				return refuse(403, 'A super admin can only delete their own account');
			}

			try {
				await eraseAccount(cms, user, { actorId: auth.user.id });
				await cms.auth.deleteUser(id);
				return c.json({ success: true });
			} catch (error) {
				if (isDeletionBlocked(error)) {
					return c.json({ success: false, error: error.message, message: error.message }, 409);
				}
				cmsLogger.error('Failed to delete account:', error);
				return c.json({ success: false, error: 'Failed to delete account' }, 500);
			}
		}
	);
