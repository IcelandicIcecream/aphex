/**
 * God Mode's account support, end to end against a real auth instance and database:
 * what each action changes, that a block shuts every door (sign-in, session, API key),
 * and who may do any of it.
 *
 * Run: pnpm -F @aphexcms/studio test god-mode-support
 */
import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import { createAphexAuth } from '@aphexcms/auth';
import { instanceUsersRouter } from '@aphexcms/cms-core/server/api/routes/instance-users';
import type { AphexEnv } from '@aphexcms/cms-core/server/api/index';
import { db, drizzleDb, dbDialect } from './helpers/db';

const ORIGIN = 'http://localhost:5173';
const { auth, provider } = createAphexAuth({
	database: db,
	drizzleDb,
	dialect: dbDialect,
	secret: 'support-test-secret-at-least-32-characters!',
	baseURL: ORIGIN,
	options: { inviteOnly: false },
	oauth: { enabled: true }
});

let n = 0;
const PASSWORD = 'correct horse battery';

function signIn(email: string, password = PASSWORD) {
	return auth.handler(
		new Request(`${ORIGIN}/api/auth/sign-in/email`, {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
				origin: ORIGIN,
				'x-forwarded-for': `10.2.0.${n++ % 250}`
			},
			body: JSON.stringify({ email, password })
		})
	);
}

async function signUp(role: 'editor' | 'super_admin' = 'editor') {
	const email = `support-${Date.now()}-${n++}@example.com`;
	const response = await auth.handler(
		new Request(`${ORIGIN}/api/auth/sign-up/email`, {
			method: 'POST',
			headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.2.1.${n % 250}` },
			body: JSON.stringify({ email, password: PASSWORD, name: 'Sam' })
		})
	);
	const { user } = await response.json();
	const cookie = response.headers
		.getSetCookie()
		.map((value) => value.split(';')[0])
		.join('; ');
	// Whatever role sign-up gave it (the first account on an empty database is a super admin).
	await db.deleteUserProfile(user.id);
	await db.createUserProfile({ userId: user.id, role });
	return { id: String(user.id), email, cookie };
}

async function sessionCount(userId: string) {
	const { internalAdapter } = await auth.$context;
	return (await internalAdapter.listSessions(userId)).length;
}

function asUser(user: { id: string; email: string; role: string }) {
	const app = new Hono<AphexEnv>();
	app.use('*', async (c, next) => {
		c.set('aphexCMS', { databaseAdapter: db, auth: provider } as never);
		c.set('auth', { type: 'session', user } as never);
		await next();
	});
	app.route('/users', instanceUsersRouter);
	return (id: string, body: unknown) =>
		app.request(`/users/${id}/support`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		});
}

const admin = { id: 'god-mode-admin', email: 'admin@example.com', role: 'super_admin' };
const support = asUser(admin);

describe('God Mode account support', () => {
	it('signs out every device and nothing else', async () => {
		const person = await signUp();
		await signIn(person.email);
		expect(await sessionCount(person.id)).toBe(2);

		const response = await support(person.id, { action: 'sign-out' });
		expect(response.status).toBe(200);
		expect(await sessionCount(person.id)).toBe(0);
		expect((await signIn(person.email)).status).toBe(200);
	});

	it('secures a hacked account: the password, sessions and keys stop working', async () => {
		const person = await signUp();
		const org = await db.createOrganization({
			name: 'Hacked',
			slug: `support-${Date.now()}-${n++}`,
			createdBy: person.id
		});
		await db.seedBuiltinRoles(org.id);
		await db.addMember({ organizationId: org.id, userId: person.id, role: 'owner' });
		await provider.createApiKey!(person.id, org.id, { name: 'k', permissions: ['read'] });

		const response = await support(person.id, { action: 'lock' });
		expect(response.status).toBe(200);
		expect((await response.json()).data).toEqual({ passwordReset: true });
		expect(await sessionCount(person.id)).toBe(0);
		expect((await signIn(person.email)).status).toBe(401);
		expect(await provider.listApiKeys!(person.id)).toHaveLength(0);
	});

	it('moves an account to a new address, and refuses one that is taken', async () => {
		const person = await signUp();
		const other = await signUp();
		const taken = await support(person.id, { action: 'change-email', email: other.email });
		expect(taken.status).toBe(409);

		const address = `moved-${Date.now()}@example.com`;
		const moved = await support(person.id, {
			action: 'change-email',
			email: address.toUpperCase()
		});
		expect(moved.status).toBe(200);
		const { internalAdapter } = await auth.$context;
		const user = await internalAdapter.findUserById(person.id);
		expect(user?.email).toBe(address);
		expect(user?.emailVerified).toBe(true);
		expect((await signIn(address)).status).toBe(200);
	});

	it('turns two-factor off', async () => {
		const person = await signUp();
		const { internalAdapter } = await auth.$context;
		await internalAdapter.updateUser(person.id, { twoFactorEnabled: true });

		expect((await support(person.id, { action: 'disable-two-factor' })).status).toBe(200);
		const { users } = await provider.listUsers!({ search: person.email, limit: 1, offset: 0 });
		expect(users[0]?.twoFactorEnabled).toBe(false);
	});

	it('a block refuses sign-in, the session it had and its API keys, until lifted', async () => {
		const person = await signUp();
		const org = await db.createOrganization({
			name: 'Blocked',
			slug: `support-${Date.now()}-${n++}`,
			createdBy: person.id
		});
		await db.seedBuiltinRoles(org.id);
		await db.addMember({ organizationId: org.id, userId: person.id, role: 'owner' });
		const { key } = await provider.createApiKey!(person.id, org.id, {
			name: 'k',
			permissions: ['read']
		});
		const withKey = () =>
			provider.validateApiKey(new Request(`${ORIGIN}/api`, { headers: { 'x-api-key': key } }), db);
		expect(await withKey()).not.toBeNull();

		const blocked = await support(person.id, { action: 'block', reason: 'Spam' });
		expect(blocked.status).toBe(200);
		const profile = await db.findUserProfileById(person.id);
		expect(profile?.blockedAt).toBeInstanceOf(Date);
		expect(profile?.blockedReason).toBe('Spam');

		expect((await signIn(person.email)).status).toBe(403);
		const request = new Request(`${ORIGIN}/admin`, { headers: { cookie: person.cookie } });
		expect(await provider.getSession(request, db)).toBeNull();
		expect(await withKey()).toBeNull();

		expect((await support(person.id, { action: 'unblock' })).status).toBe(200);
		expect((await signIn(person.email)).status).toBe(200);
		expect(await withKey()).not.toBeNull();
	});

	it('refuses anyone but a super admin, their own account, and another super admin', async () => {
		const person = await signUp();
		const editor = asUser({ id: 'someone', email: 's@example.com', role: 'editor' });
		expect((await editor(person.id, { action: 'sign-out' })).status).toBe(403);

		const self = await signUp('super_admin');
		expect(
			(await asUser({ ...self, role: 'super_admin' })(self.id, { action: 'block' })).status
		).toBe(400);
		expect((await support(self.id, { action: 'block' })).status).toBe(403);
		expect((await support('nobody', { action: 'sign-out' })).status).toBe(404);
		expect((await support(person.id, { action: 'change-email', email: 'nope' })).status).toBe(400);
	});
});
