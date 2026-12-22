import { describe, it, expect } from 'vitest';
import { Hono } from 'hono';
import { organizationsRouter } from '@aphexcms/cms-core/server/api/routes/organizations';
import { organizationsByIdRouter } from '@aphexcms/cms-core/server/api/routes/organizations-by-id';
import { organizationsInvitationsRouter } from '@aphexcms/cms-core/server/api/routes/organizations-invitations';
import { organizationsMembersRouter } from '@aphexcms/cms-core/server/api/routes/organizations-members';
import { organizationsSwitchRouter } from '@aphexcms/cms-core/server/api/routes/organizations-switch';
import { rolesRouter } from '@aphexcms/cms-core/server/api/routes/roles';
import { userPreferencesRouter } from '@aphexcms/cms-core/server/api/routes/user-preferences';
import type { AphexEnv } from '@aphexcms/cms-core/server/api/index';
import { ALL_CAPABILITIES } from '@aphexcms/cms-core/types/capabilities';

/**
 * Phase 4 gate — organizations / roles / user-preferences routers.
 *
 * Each is exercised in isolation with a hand-rolled fake CMS. The HTTP
 * surface (status codes + envelope) must stay byte-identical to the
 * legacy SvelteKit handlers so deleted shims are invisible to clients.
 */

// ---------- Mock builders ----------

const TEST_ORG = 'org-1';
const TEST_USER = 'user-1';

function buildFakeCMS(
	opts: {
		memberships?: { orgId: string; role: string }[];
		orgs?: { id: string; name: string; slug: string; metadata?: any }[];
		roles?: { name: string; capabilities: string[] }[];
		members?: { userId: string; role: string }[];
		invitations?: { id: string; email: string; role: string; acceptedAt: Date | null }[];
		userPrefs?: Record<string, any>;
		usersByEmail?: Record<string, { id: string }>;
	} = {}
) {
	const memberships = opts.memberships ?? [{ orgId: TEST_ORG, role: 'owner' }];
	const orgs = opts.orgs ?? [{ id: TEST_ORG, name: 'Test Org', slug: 'test', metadata: null }];
	const roles = opts.roles ?? [
		{ name: 'owner', capabilities: ['*'] },
		{ name: 'admin', capabilities: ['member.invite', 'member.remove', 'role.manage'] }
	];
	const members = opts.members ?? [{ userId: TEST_USER, role: 'owner' }];
	const invitations = opts.invitations ?? [];
	let userPrefs = opts.userPrefs ?? {};
	let userSession: { activeOrganizationId: string } | null = { activeOrganizationId: TEST_ORG };

	return {
		config: { auth: { loginUrl: '/admin/login' } },
		databaseAdapter: {
			findUserOrganizations: async (_uid: string) =>
				memberships.map((m) => ({
					organization: orgs.find((o) => o.id === m.orgId)!,
					member: { role: m.role, createdAt: new Date() }
				})),
			findUserMembership: async (uid: string, orgId: string) => {
				// Caller's membership (matches TEST_USER) is from `memberships`;
				// other users' memberships are looked up via the `members` list.
				if (uid === TEST_USER) {
					const m = memberships.find((x) => x.orgId === orgId);
					return m ? { role: m.role } : null;
				}
				const member = members.find((m) => m.userId === uid);
				return member ? { role: member.role } : null;
			},
			findOrganizationById: async (id: string) => orgs.find((o) => o.id === id) ?? null,
			findOrganizationBySlug: async (slug: string) => orgs.find((o) => o.slug === slug) ?? null,
			createOrganization: async (data: any) => ({ id: 'new-org', ...data }),
			updateOrganization: async (id: string, patch: any) => {
				const o = orgs.find((x) => x.id === id);
				return o ? { ...o, ...patch } : null;
			},
			deleteOrganization: async () => true,
			seedBuiltinRoles: async () => undefined,
			addMember: async () => undefined,
			updateUserSession: async (_uid: string, orgId: string) => {
				userSession = { activeOrganizationId: orgId };
			},
			deleteUserSession: async () => {
				userSession = null;
			},
			findUserSession: async () => userSession,
			findOrganizationMembers: async (_orgId: string) => members,
			removeAllMembers: async () => undefined,
			removeAllInvitations: async () => undefined,
			removeMember: async () => true,
			updateMemberRole: async (_orgId: string, userId: string, role: string) => ({
				userId,
				role
			}),
			findRoleByName: async (_orgId: string, name: string) =>
				roles.find((r) => r.name === name) ?? null,
			createRole: async (data: any) => ({ id: 'new-role', ...data }),
			updateRole: async (_orgId: string, name: string, patch: any) => {
				const r = roles.find((x) => x.name === name);
				return r ? { ...r, ...patch } : null;
			},
			deleteRole: async (_orgId: string, name: string) => roles.some((r) => r.name === name),
			findOrganizationInvitations: async () => invitations,
			createInvitation: async (data: any) => ({ id: 'inv-new', token: 't', ...data }),
			deleteInvitation: async (id: string) => invitations.some((i) => i.id === id),
			findUserProfileById: async () => ({ preferences: userPrefs }),
			updateUserPreferences: async (_uid: string, patch: any) => {
				userPrefs = { ...userPrefs, ...patch };
			}
		},
		rolesService: {
			listRoles: async () => roles,
			invalidate: async () => undefined,
			// PATCH /organizations/:id resolves capabilities against the *target*
			// org's membership rather than the caller's active-org capabilities,
			// so the fake has to answer per role.
			getCapabilities: async (_orgId: string, role: string) =>
				role === 'owner' || role === 'admin' ? ['org.settings'] : []
		},
		// Org creation seeds built-in roles from the install's owner capability
		// set; role creation rejects ids outside the declared catalog.
		cmsEngine: {
			ownerCapabilities: () => [...ALL_CAPABILITIES]
		},
		partResolver: {
			// Derived from the real core list, not restated — a hand-written subset
			// silently 400s any test that names a capability someone forgot to copy.
			capabilityCatalog: () => ALL_CAPABILITIES.map((id) => ({ id }))
		},
		auth: {
			getUserByEmail: async (email: string) => opts.usersByEmail?.[email.toLowerCase()] ?? null
		}
	};
}

function buildEnv(
	cms: ReturnType<typeof buildFakeCMS>,
	authOpts: {
		role?: 'super_admin' | 'admin' | 'editor';
		organizationRole?: string;
		userId?: string;
		email?: string;
		capabilities?: string[];
		missing?: boolean;
	} = {}
) {
	if (authOpts.missing) return { aphexCMS: cms, auth: null };
	return {
		aphexCMS: cms,
		auth: {
			type: 'session',
			organizationId: TEST_ORG,
			organizationRole: authOpts.organizationRole ?? 'owner',
			capabilities: authOpts.capabilities ?? ['*'],
			user: {
				id: authOpts.userId ?? TEST_USER,
				email: authOpts.email ?? 'me@e.com',
				name: 'Me',
				role: authOpts.role ?? 'super_admin'
			}
		}
	};
}

function makeApp() {
	const app = new Hono<AphexEnv>();
	app.use('*', async (c, next) => {
		c.set('aphexCMS', c.env.aphexCMS);
		c.set('auth', c.env.auth);
		await next();
	});
	// Production order
	app.route('/organizations', organizationsSwitchRouter);
	app.route('/organizations', organizationsInvitationsRouter);
	app.route('/organizations', organizationsMembersRouter);
	app.route('/organizations', organizationsByIdRouter);
	app.route('/organizations', organizationsRouter);
	app.route('/roles', rolesRouter);
	app.route('/user', userPreferencesRouter);
	return app;
}

// ---------- /organizations ----------

describe('GET /organizations', () => {
	it('lists user orgs with isActive flag', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations'),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.success).toBe(true);
		expect(body.data[0].isActive).toBe(true);
	});

	it('401 when not session auth', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations'),
			buildEnv(cms, { missing: true }) as any
		);
		expect(res.status).toBe(401);
	});
});

describe('POST /organizations', () => {
	it('403 when the instance only lets super admins create', async () => {
		const cms = buildFakeCMS();
		cms.databaseAdapter.getInstanceSettings = vi.fn(async () => ({ allowUserOrgCreation: false }));
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'New', slug: 'new' })
			}),
			buildEnv(cms, { role: 'admin' }) as any
		);
		expect(res.status).toBe(403);
	});

	it('403 for everyone, super admins too, when the app turns creation off', async () => {
		const cms = buildFakeCMS({ orgs: [] });
		cms.config = { ...cms.config, allowOrganizationCreation: false };
		const create = vi.spyOn(cms.databaseAdapter, 'createOrganization');
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Second', slug: 'second' })
			}),
			buildEnv(cms, { role: 'super_admin' }) as any
		);
		expect(res.status).toBe(403);
		expect(create).not.toHaveBeenCalled();
	});

	it('409 when slug already exists', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Dup', slug: 'test' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(409);
	});

	it("400 with the app's reason when its slug rule refuses the slug", async () => {
		const cms = buildFakeCMS({ orgs: [] }) as any;
		cms.config = {
			...cms.config,
			checkOrganizationSlug: (slug: string) =>
				slug === 'support' ? "That address isn't available." : null
		};
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Support', slug: 'support' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(400);
		expect((await res.json()).message).toBe("That address isn't available.");
	});

	it('201 on successful create', async () => {
		const cms = buildFakeCMS({ orgs: [] });
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Brand New', slug: 'brand-new' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(201);
		const body = await res.json();
		expect(body.data.id).toBe('new-org');
	});

	it('creates a top-level organization when no parent is named, even for a super admin', async () => {
		const cms = buildFakeCMS({ orgs: [] });
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Top', slug: 'top' })
			}),
			buildEnv(cms, { role: 'super_admin' }) as any
		);
		expect(res.status).toBe(201);
		const body = await res.json();
		expect(body.data.parentOrganizationId).toBeNull();
	});

	it('creates a child organization when a parent is named', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Child', slug: 'child', parentOrganizationId: TEST_ORG })
			}),
			buildEnv(cms, { role: 'super_admin' }) as any
		);
		expect(res.status).toBe(201);
		const body = await res.json();
		expect(body.data.parentOrganizationId).toBe(TEST_ORG);
	});

	it('400 with issues[] when zod fails', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({})
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(Array.isArray(body.issues)).toBe(true);
	});
});

// ---------- /organizations/:id ----------

describe('GET /organizations/:id', () => {
	it('200 when user is a member', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
	});

	it('403 when user not a member', async () => {
		const cms = buildFakeCMS({ memberships: [] });
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(403);
	});
});

describe('PATCH /organizations/:id', () => {
	it('403 without org.settings capability', async () => {
		// Membership role must be one without `org.settings`, *and* the caller
		// must not hold an instance role — `isInstanceRole` short-circuits the
		// capability check, so a `super_admin` is authorized no matter what
		// capability list the request carries.
		const cms = buildFakeCMS({ memberships: [{ orgId: TEST_ORG, role: 'viewer' }] });
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'Updated' })
			}),
			buildEnv(cms, { capabilities: [], role: 'editor', organizationRole: 'viewer' }) as any
		);
		expect(res.status).toBe(403);
	});

	/** A fake CMS whose app refuses `support` as a slug, recording what it was asked. */
	function withSlugRule() {
		const asked: Array<[string, { organizationId?: string }]> = [];
		const cms = buildFakeCMS({ orgs: [] }) as any;
		const orgs = [{ id: TEST_ORG, name: 'Test Org', slug: 'test', metadata: null }];
		cms.databaseAdapter.findOrganizationById = async (id: string) =>
			orgs.find((o) => o.id === id) ?? null;
		cms.databaseAdapter.updateOrganization = async (id: string, patch: any) => ({
			...orgs[0],
			id,
			...patch
		});
		cms.config = {
			...cms.config,
			checkOrganizationSlug: (slug: string, context: { organizationId?: string }) => {
				asked.push([slug, context]);
				return slug === 'support' ? "That address isn't available." : null;
			}
		};
		return { cms, asked };
	}
	const patch = (cms: any, body: unknown) =>
		makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`, {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(body)
			}),
			buildEnv(cms) as any
		);

	it("refuses a rename to a slug the app's rule refuses, with its reason", async () => {
		const { cms, asked } = withSlugRule();
		const res = await patch(cms, { slug: 'support' });
		expect(res.status).toBe(400);
		expect((await res.json()).message).toBe("That address isn't available.");
		expect(asked).toEqual([['support', { organizationId: TEST_ORG }]]);
	});

	it('allows one it accepts, and never asks about a slug that stays the same', async () => {
		const { cms, asked } = withSlugRule();
		expect((await patch(cms, { slug: 'bluebird' })).status).toBe(200);
		expect((await patch(cms, { name: 'Renamed', slug: 'test' })).status).toBe(200);
		expect((await patch(cms, { name: 'Renamed again' })).status).toBe(200);
		expect(asked).toEqual([['bluebird', { organizationId: TEST_ORG }]]);
	});
});

describe('DELETE /organizations/:id', () => {
	it('403 when caller is not owner', async () => {
		const cms = buildFakeCMS({ memberships: [{ orgId: TEST_ORG, role: 'admin' }] });
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`, { method: 'DELETE' }),
			buildEnv(cms, { role: 'editor' }) as any
		);
		expect(res.status).toBe(403);
	});

	/** A fake CMS that records what the delete did, in order. */
	function deletable(
		beforeOrganizationDelete?: (args: { organizationId: string; userId: string }) => void
	) {
		const steps: string[] = [];
		const cms = buildFakeCMS() as any;
		cms.config = { ...cms.config, beforeOrganizationDelete };
		cms.assetService = {
			findAssets: async () => {
				steps.push('erase files');
				return [];
			},
			deleteAsset: async () => true
		};
		const db = cms.databaseAdapter;
		db.withTransaction = async (fn: (tx: unknown) => Promise<unknown>) => fn(db);
		cms.auth.getUserById = async () => null;
		db.deleteOrganization = async () => {
			steps.push('delete organization');
			return true;
		};
		return { cms, steps };
	}

	it("runs the app's beforeOrganizationDelete first, with the organization and the owner", async () => {
		const calls: Array<{ organizationId: string; userId: string }> = [];
		const { cms, steps } = deletable((args) => {
			calls.push(args);
			steps.push('app cleanup');
		});
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`, { method: 'DELETE' }),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		expect(calls).toEqual([{ organizationId: TEST_ORG, userId: TEST_USER }]);
		expect(steps).toEqual(['app cleanup', 'erase files', 'delete organization']);
	});

	it('changes nothing and says why when beforeOrganizationDelete throws', async () => {
		const { cms, steps } = deletable(() => {
			throw new Error("We couldn't cancel this site's subscription, so it wasn't deleted.");
		});
		const res = await makeApp().fetch(
			new Request(`http://localhost/organizations/${TEST_ORG}`, { method: 'DELETE' }),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(409);
		expect((await res.json()).message).toBe(
			"We couldn't cancel this site's subscription, so it wasn't deleted."
		);
		expect(steps).toEqual([]);
	});
});

// ---------- /organizations/switch ----------

describe('POST /organizations/switch', () => {
	it('200 when target org membership exists', async () => {
		const cms = buildFakeCMS({
			memberships: [
				{ orgId: TEST_ORG, role: 'owner' },
				{ orgId: 'org-2', role: 'editor' }
			],
			orgs: [
				{ id: TEST_ORG, name: 'Test Org', slug: 'test' },
				{ id: 'org-2', name: 'Other', slug: 'other' }
			]
		});
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/switch', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ organizationId: 'org-2' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.data.organizationId).toBe('org-2');
	});

	it('403 when not a member of target', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/switch', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ organizationId: 'unknown-org' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(403);
	});

	it('does NOT collide with /organizations/:id', async () => {
		// /organizations/switch must hit switchRouter, not byId. switchRouter
		// is registered first.
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/switch', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ organizationId: TEST_ORG })
			}),
			buildEnv(cms) as any
		);
		// If this fell to byIdRouter (no POST handler), Hono would 404.
		expect(res.status).toBe(200);
	});
});

// ---------- /organizations/invitations ----------

describe('POST /organizations/invitations', () => {
	it('400 when self-inviting', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/invitations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: 'me@e.com', role: 'admin' })
			}),
			buildEnv(cms, { capabilities: ['member.invite'] }) as any
		);
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe('Invalid invitation');
	});

	it('400 when role is unknown', async () => {
		const cms = buildFakeCMS({ roles: [{ name: 'admin', capabilities: [] }] });
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/invitations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: 'new@e.com', role: 'phantom' })
			}),
			buildEnv(cms, { capabilities: ['member.invite'] }) as any
		);
		expect(res.status).toBe(400);
		const body = await res.json();
		expect(body.error).toBe('Unknown role');
	});

	it('201 happy path', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/invitations', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ email: 'new@e.com', role: 'admin' })
			}),
			buildEnv(cms, { capabilities: ['member.invite'] }) as any
		);
		expect(res.status).toBe(201);
		const body = await res.json();
		expect(body.data.inviteUrl).toBe(`http://localhost/admin/invite/${body.data.token}`);
	});
});

describe('DELETE /organizations/invitations', () => {
	it('404 when invitation id not found', async () => {
		const cms = buildFakeCMS({ invitations: [] });
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/invitations', {
				method: 'DELETE',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ invitationId: 'nope' })
			}),
			buildEnv(cms, { capabilities: ['member.invite'] }) as any
		);
		expect(res.status).toBe(404);
	});
});

// ---------- /organizations/members ----------

describe('GET /organizations/members', () => {
	it('200 with members list', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/members'),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.data).toHaveLength(1);
	});
});

describe('DELETE /organizations/members', () => {
	it('400 when removing self', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/members', {
				method: 'DELETE',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ userId: TEST_USER })
			}),
			buildEnv(cms, { capabilities: ['member.remove'] }) as any
		);
		expect(res.status).toBe(400);
	});

	it.each(['admin', 'people-manager'])('403 when %s tries to remove owner', async (role) => {
		const cms = buildFakeCMS({
			memberships: [{ orgId: TEST_ORG, role }],
			members: [{ userId: 'other-user', role: 'owner' }]
		});
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/members', {
				method: 'DELETE',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ userId: 'other-user' })
			}),
			buildEnv(cms, {
				capabilities: ['member.remove'],
				organizationRole: role
			}) as any
		);
		expect(res.status).toBe(403);
	});
});

describe('PATCH /organizations/members', () => {
	it("403 when a custom role changes an owner's role", async () => {
		const cms = buildFakeCMS({
			memberships: [{ orgId: TEST_ORG, role: 'people-manager' }],
			members: [{ userId: 'other-user', role: 'owner' }]
		});
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/members', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ userId: 'other-user', role: 'admin' })
			}),
			buildEnv(cms, {
				capabilities: ['member.changeRole'],
				organizationRole: 'people-manager'
			}) as any
		);
		expect(res.status).toBe(403);
	});

	it('400 when changing own role', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/organizations/members', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ userId: TEST_USER, role: 'admin' })
			}),
			buildEnv(cms, { capabilities: ['member.changeRole'] }) as any
		);
		expect(res.status).toBe(400);
	});
});

// ---------- /roles ----------

describe('roles router', () => {
	it('GET /roles returns roles list', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(new Request('http://localhost/roles'), buildEnv(cms) as any);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.data).toHaveLength(2);
	});

	it('POST /roles 409 on built-in name collision', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/roles', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ name: 'admin', capabilities: ['member.invite'] })
			}),
			buildEnv(cms, { capabilities: ['role.manage'] }) as any
		);
		expect(res.status).toBe(409);
	});

	it('DELETE /roles/:name 403 for built-in', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/roles/admin', { method: 'DELETE' }),
			buildEnv(cms, { capabilities: ['role.manage'] }) as any
		);
		expect(res.status).toBe(403);
	});

	it('DELETE /roles/:name 409 when custom role is in use by member', async () => {
		// Use a non-builtin name (`reviewer`) so we hit the in-use check
		// rather than the built-in 403.
		const cms = buildFakeCMS({
			roles: [{ name: 'reviewer', capabilities: [] }],
			members: [{ userId: TEST_USER, role: 'reviewer' }]
		});
		const res = await makeApp().fetch(
			new Request('http://localhost/roles/reviewer', { method: 'DELETE' }),
			buildEnv(cms, { capabilities: ['role.manage'] }) as any
		);
		expect(res.status).toBe(409);
	});
});

// ---------- /user/cms-preference ----------

describe('user preferences', () => {
	it('GET /user/cms-preference returns prefs', async () => {
		const cms = buildFakeCMS({ userPrefs: { includeChildOrganizations: true } });
		const res = await makeApp().fetch(
			new Request('http://localhost/user/cms-preference'),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.data.includeChildOrganizations).toBe(true);
	});

	it('PATCH /user/cms-preference merges and returns updated', async () => {
		// Schema is .strict() — only the documented keys are accepted.
		const cms = buildFakeCMS({ userPrefs: { includeChildOrganizations: false } });
		const res = await makeApp().fetch(
			new Request('http://localhost/user/cms-preference', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ includeChildOrganizations: true })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(200);
		const body = await res.json();
		expect(body.data.includeChildOrganizations).toBe(true);
	});

	it('PATCH 400 on unknown pref key (.strict)', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/user/cms-preference', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ foo: 'bar' })
			}),
			buildEnv(cms) as any
		);
		expect(res.status).toBe(400);
	});

	it('401 without session', async () => {
		const cms = buildFakeCMS();
		const res = await makeApp().fetch(
			new Request('http://localhost/user/cms-preference'),
			buildEnv(cms, { missing: true }) as any
		);
		expect(res.status).toBe(401);
	});
});

describe('nobody hands out more than they hold', () => {
	const roles = [
		{ name: 'people-manager', capabilities: ['member.invite', 'member.changeRole', 'role.manage'] },
		{ name: 'admin', capabilities: ['member.invite', 'org.settings'] },
		{ name: 'recruiter', capabilities: ['member.invite'] }
	];
	const request = (path: string, method: string, body: unknown) => {
		const cms = buildFakeCMS({
			roles,
			memberships: [{ orgId: TEST_ORG, role: 'people-manager' }],
			members: [{ userId: 'other-user', role: 'recruiter' }]
		});
		return makeApp().fetch(
			new Request(`http://localhost${path}`, {
				method,
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(body)
			}),
			buildEnv(cms, {
				role: 'editor',
				organizationRole: 'people-manager',
				capabilities: roles[0]?.capabilities
			}) as any
		);
	};
	const members = (role: string) => ({ userId: 'other-user', role });

	it.each([
		['changing a role', '/organizations/members', 'PATCH', members('admin'), 403],
		['changing a role within theirs', '/organizations/members', 'PATCH', members('recruiter'), 200],
		['inviting', '/organizations/invitations', 'POST', { email: 'a@b.co', role: 'admin' }, 403],
		['creating a role', '/roles', 'POST', { name: 'boss', capabilities: ['org.settings'] }, 403],
		['widening a role', '/roles/recruiter', 'PATCH', { capabilities: ['org.settings'] }, 403],
		['keeping what a role had', '/roles/admin', 'PATCH', { capabilities: ['org.settings'] }, 200]
	])('%s', async (_name, path, method, body, status) => {
		expect((await request(path, method, body)).status).toBe(status);
	});
});
