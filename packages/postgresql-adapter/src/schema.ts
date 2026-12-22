// Database schema for Aphex CMS using Drizzle ORM
import {
	pgTable,
	text,
	uuid,
	timestamp,
	jsonb,
	varchar,
	integer,
	boolean,
	pgEnum,
	pgPolicy,
	primaryKey,
	index,
	unique
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { AssetMetadata, FocalPoint } from '@aphexcms/cms-core/server';

/**
 * Every timestamp column is `timestamptz`.
 *
 * `timestamp without time zone` stores a calendar reading with no claim about
 * which zone it belongs to, so the round trip depended on two machines' local
 * zones and recorded neither: Postgres wrote its server zone's wall clock, and
 * `postgres.js` read the zoneless value back using the *Node process* zone. With
 * a UTC database and a UTC+8 app server the same bytes came back eight hours out
 * — sorting stayed correct, because every row was skewed identically, which is
 * why it went unnoticed while every displayed date was wrong.
 *
 * `timestamptz` is the same 8 bytes and still stores no zone; the difference is
 * that Postgres converts to UTC on write and back on read, so the value means one
 * instant regardless of where either end happens to be. Rendering in a viewer's
 * local zone then belongs where it should — the browser.
 */

// ============================================
// ENUMS
// ============================================
export const documentStatusEnum = pgEnum('document_status', ['draft', 'published', 'unpublished']);
export const versionEventEnum = pgEnum('version_event', ['draft', 'publish']);
export const schemaTypeEnum = pgEnum('schema_type', ['document', 'object']);
export const jobStatusEnum = pgEnum('job_status', [
	'pending',
	'leased',
	'completed',
	'failed',
	'cancelled'
]);

// ============================================
// MULTI-TENANCY TABLES
// ============================================

// Organizations table - stores organization (client/project) data with branding/settings
export const organizations = pgTable('cms_organizations', {
	id: uuid('id').defaultRandom().primaryKey(),
	name: varchar('name', { length: 200 }).notNull(),
	slug: varchar('slug', { length: 100 }).notNull().unique(),
	parentOrganizationId: uuid('parent_organization_id').references((): any => organizations.id, {
		onDelete: 'set null'
	}), // For parent-child hierarchy (e.g., Record Label -> Artists)
	metadata: jsonb('metadata').$type<{
		logo?: string;
		theme?: { primaryColor: string; fontFamily: string; logoUrl: string };
		website?: string;
		settings?: Record<string, any>;
	}>(),
	createdBy: text('created_by').notNull(), // User ID (super admin who created it)
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// Organization Members table - junction table linking users to organizations with roles
export const organizationMembers = pgTable(
	'cms_organization_members',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		userId: text('user_id').notNull(), // References Better Auth user
		role: text('role').notNull(), // Role name — resolved via cms_roles (built-in or custom)
		preferences: jsonb('preferences').$type<Record<string, any>>(), // Org-specific user preferences
		invitationId: uuid('invitation_id').references(() => invitations.id, { onDelete: 'set null' }), // Link to invitation (get invitedBy, invitedEmail from here)
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		unique().on(table.organizationId, table.userId),
		index('idx_org_members_user_id').on(table.userId),
		index('idx_org_members_org_id').on(table.organizationId)
	]
);

// Invitations table - pending invitations with secure tokens
export const invitations = pgTable(
	'cms_invitations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		email: varchar('email', { length: 255 }).notNull(),
		role: text('role').notNull(),
		token: text('token').notNull().unique(),
		invitedBy: text('invited_by').notNull(),
		expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
		acceptedAt: timestamp('accepted_at', { withTimezone: true }),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		index('idx_invitations_email').on(table.email),
		index('idx_invitations_org_id').on(table.organizationId)
	]
);

// Instance Settings table - single-row key-value store for instance-level config
export const instanceSettings = pgTable('cms_instance_settings', {
	id: text('id').primaryKey().default('default'),
	settings: jsonb('settings').$type<Record<string, any>>().default({}).notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// Plugin Settings table — the generic per-(org, plugin) config store. One row per
// organization per plugin (a config singleton), keyed by the plugin's id. `values`
// is an opaque JSON blob of the plugin's settings; secret fields are stored already
// encrypted by core. This is CONFIG, not content — no drafts/versions/references.
export const pluginSettings = pgTable(
	'cms_plugin_settings',
	{
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		pluginId: varchar('plugin_id', { length: 200 }).notNull(),
		values: jsonb('values')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		primaryKey({ columns: [table.organizationId, table.pluginId] }),
		pgPolicy('plugin_settings_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Roles table — per-organization role definitions (built-in + custom).
// Built-ins (owner/admin/editor/viewer) are seeded on org creation and
// flagged via is_built_in. Custom roles live alongside them.
export const roles = pgTable(
	'cms_roles',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		name: varchar('name', { length: 100 }).notNull(),
		description: text('description'),
		capabilities: jsonb('capabilities')
			.$type<string[]>()
			.notNull()
			.default(sql`'[]'::jsonb`),
		isBuiltIn: text('is_built_in').notNull().default('false'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [unique().on(table.organizationId, table.name)]
);

// User Sessions table - track which organization user is currently working in
export const userSessions = pgTable('cms_user_sessions', {
	userId: text('user_id').primaryKey(), // References Better Auth user
	activeOrganizationId: uuid('active_organization_id').references(() => organizations.id),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// ============================================
// CONTENT TABLES
// ============================================

// Documents table - stores all content with draft/published separation
export const documents = pgTable(
	'cms_documents',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		type: varchar('type', { length: 100 }).notNull(), // Document type name
		status: documentStatusEnum('status').default('draft'), // 'draft' | 'published'
		// Draft/Published data separation
		draftData: jsonb('draft_data'), // Current working version
		publishedData: jsonb('published_data'), // Live/published version
		// Version tracking
		publishedHash: varchar('published_hash', { length: 20 }), // Hash of published content for change detection
		// Monotonic draft revision — incremented on every draft write, used as the
		// compare-and-swap guard (`WHERE revision = ?`) so a stale writer (a second
		// tab, an AI agent that read the doc seconds ago) gets a conflict instead of
		// silently overwriting a change made after it read the document.
		revision: integer('revision').default(1).notNull(),
		// User tracking (no FK - references user in app layer)
		createdBy: text('created_by'), // User ID who created this document
		updatedBy: text('updated_by'), // User ID who last updated this document
		// Precomputed full-text search source (see `SchemaType.search`/`searchableFields()`),
		// flattened at write time by `CollectionAPI.syncSearchText`. Indexed by an expression
		// GIN index (`to_tsvector('simple', coalesce(search_text, ''))`) — see the migration —
		// not a generated column, since `pushSchema`/drizzle-kit can't express the index type
		// from the schema object alone. Never returned to API consumers.
		searchText: text('search_text'),
		// Metadata
		publishedAt: timestamp('published_at', { withTimezone: true }), // When was it published
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
	},
	(table) => [
		index('idx_documents_org_id').on(table.organizationId),
		index('idx_documents_type').on(table.type),
		index('idx_documents_org_type').on(table.organizationId, table.type),
		pgPolicy('documents_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Document Versions table - stores snapshots of document data on publish/unpublish/restore
export const documentVersions = pgTable(
	'cms_document_versions',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		documentId: uuid('document_id')
			.notNull()
			.references(() => documents.id, { onDelete: 'cascade' }),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		versionNumber: integer('version_number').notNull(),
		eventType: versionEventEnum('event_type').notNull(),
		data: jsonb('data').notNull(), // Full snapshot of document data at this version
		createdBy: text('created_by'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		unique().on(table.documentId, table.versionNumber),
		index('idx_doc_versions_doc_org').on(table.documentId, table.organizationId),
		pgPolicy('document_versions_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Asset table - stores uploaded files (Sanity-style asset documents)
export const assets = pgTable(
	'cms_assets',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		// Asset type: 'image' or 'file'
		assetType: varchar('asset_type', { length: 20 }).notNull(), // 'image' | 'file'
		// File information
		filename: varchar('filename', { length: 255 }).notNull(), // Generated filename on disk
		originalFilename: varchar('original_filename', { length: 255 }).notNull(),
		mimeType: varchar('mime_type', { length: 100 }).notNull(),
		size: integer('size').notNull(),
		// Storage information
		url: text('url').notNull(), // Public URL
		path: text('path').notNull(), // Internal storage path
		storageAdapter: varchar('storage_adapter', { length: 50 }).notNull().default('local'), // Which adapter stored this file
		// Image-specific metadata (null for non-images)
		width: integer('width'),
		height: integer('height'),
		// Rich metadata (Sanity-style)
		// EXIF, colour palette, privacy fields, and generated image variants.
		// Typed on the column rather than cast at each read: Drizzle infers an
		// untyped jsonb as `unknown`, so without this every select that returns an
		// Asset needs an assertion, and the shape stops being stated anywhere.
		metadata: jsonb('metadata').$type<AssetMetadata>(),
		// Optional fields (can be set during upload or later)
		title: varchar('title', { length: 255 }),
		description: text('description'),
		alt: text('alt'),
		creditLine: text('credit_line'),
		// Where the image's focus is, set by an editor: fractions from the top left.
		focalPoint: jsonb('focal_point').$type<FocalPoint>(),
		// User tracking (no FK - references user in app layer)
		createdBy: text('created_by'), // User ID who uploaded this asset
		updatedBy: text('updated_by'), // User ID who last updated this asset
		// Timestamps
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
	},
	(table) => [
		index('idx_assets_org_id').on(table.organizationId),
		pgPolicy('assets_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Document references table — back-reference index for the publish/unpublish
// integrity guards. One row per (referencer, target) pair regardless of how
// many times a referencer points at the same target. Repopulated on every
// save via the references service in cms-core.
export const documentReferences = pgTable(
	'cms_document_references',
	{
		referencerId: uuid('referencer_id')
			.notNull()
			.references(() => documents.id, { onDelete: 'cascade' }),
		refId: uuid('ref_id')
			.notNull()
			.references(() => documents.id, { onDelete: 'cascade' }),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		primaryKey({ columns: [table.referencerId, table.refId] }),
		index('idx_doc_refs_ref_id').on(table.refId, table.organizationId),
		pgPolicy('document_references_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// ============================================
// EVENT + JOB TABLES (durable spine)
// ============================================

// Domain events table — append-only business history (audit / replay / analytics).
// Immutable: rows are inserted, never updated or deleted (except by tenant deletion
// cascade). Written via `appendEvent`, typically inside the same transaction as the
// state change that caused it (transactional outbox). Payload carries identifiers +
// intentional metadata only — never secrets, raw form answers, or full document copies.
export const domainEvents = pgTable(
	'cms_domain_events',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		type: varchar('type', { length: 200 }).notNull(), // e.g. 'document.published'
		payload: jsonb('payload')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		correlationId: text('correlation_id'), // groups events from one logical operation
		causationId: text('causation_id'), // the event/command that caused this one
		createdBy: text('created_by'), // user who triggered it, if any
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		index('idx_domain_events_org_created').on(table.organizationId, table.createdAt),
		index('idx_domain_events_org_type').on(table.organizationId, table.type),
		pgPolicy('domain_events_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Jobs table — commands to run now or later (scheduled publish, reminders, etc.).
// Lifecycle: pending → leased → completed / failed / cancelled. `leaseOwner` +
// `leaseExpiresAt` let a crashed worker's claim be recovered by another worker after
// the lease expires. `idempotencyKey` (unique per org) makes enqueue safe to retry.
export const jobs = pgTable(
	'cms_jobs',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		type: varchar('type', { length: 200 }).notNull(), // e.g. 'document.publish'
		payload: jsonb('payload')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		status: jobStatusEnum('status').notNull().default('pending'),
		runAt: timestamp('run_at', { withTimezone: true }).defaultNow().notNull(), // when the job becomes due
		attempts: integer('attempts').notNull().default(0),
		maxAttempts: integer('max_attempts').notNull().default(5),
		leaseOwner: text('lease_owner'),
		leaseExpiresAt: timestamp('lease_expires_at', { withTimezone: true }),
		lastError: text('last_error'),
		idempotencyKey: text('idempotency_key'),
		correlationId: text('correlation_id'),
		causationId: text('causation_id'),
		createdBy: text('created_by'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
		completedAt: timestamp('completed_at', { withTimezone: true })
	},
	(table) => [
		index('idx_jobs_status_run_at').on(table.status, table.runAt),
		index('idx_jobs_org_id').on(table.organizationId),
		unique('uq_jobs_org_idempotency').on(table.organizationId, table.idempotencyKey),
		pgPolicy('jobs_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Event outbox — the relay's worklist. One row is written in the SAME transaction as each
// `cms_domain_events` row (so it can't exist without its event, nor be missed if the event
// committed). The relay drains rows where `processed_at IS NULL`, enqueues one delivery job
// per subscribed consumer, then stamps `processed_at`. Kept separate from the immutable event
// log on purpose: this is a mutable, prunable worklist claimed by status — never by log
// position — so an event whose tx commits late (early timestamp) is still picked up.
// `event_type`/`payload` are denormalized so the relay fans out from one table with no join.
export const eventOutbox = pgTable(
	'cms_event_outbox',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		eventId: uuid('event_id')
			.notNull()
			.references(() => domainEvents.id, { onDelete: 'cascade' }),
		eventType: varchar('event_type', { length: 200 }).notNull(),
		payload: jsonb('payload')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		correlationId: text('correlation_id'),
		causationId: text('causation_id'),
		createdBy: text('created_by'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
		processedAt: timestamp('processed_at', { withTimezone: true }) // null until fanned out to every subscriber
	},
	(table) => [
		// The relay's hot query: WHERE processed_at IS NULL ORDER BY created_at. Partial index
		// on the unprocessed tail keeps it cheap as the processed history grows.
		index('idx_event_outbox_unprocessed')
			.on(table.createdAt)
			.where(sql`processed_at IS NULL`),
		pgPolicy('event_outbox_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

/**
 * Which documents use which assets.
 *
 * Replaces answering "where is this asset used?" with
 * `WHERE published_data::text LIKE '%<assetId>%'` — a full scan casting every
 * document's JSON to text, which no index can serve. That was survivable for one
 * asset and impossible as a filter: "show me unused assets" became assets ×
 * documents. It also matched the id anywhere in the JSON, so an id pasted into a
 * text field read as a reference.
 *
 * Rebuilt for a document on every write, inside the same transaction as the
 * document itself — the discipline the outbox already uses. An index maintained
 * outside the write's transaction drifts, and a drifted index is worse than none:
 * it reports an asset as unused and the next delete loses a live image.
 *
 * `plane` separates draft from published because they are different questions.
 * An asset used only by an abandoned draft is safe to delete in a way that one
 * on a live page is not, and the media browser needs to distinguish them.
 */
export const assetReferences = pgTable(
	'cms_asset_references',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		assetId: uuid('asset_id')
			.notNull()
			.references(() => assets.id, { onDelete: 'cascade' }),
		documentId: uuid('document_id')
			.notNull()
			.references(() => documents.id, { onDelete: 'cascade' }),
		documentType: varchar('document_type', { length: 100 }).notNull(),
		/** Field the reference sits at, e.g. `coverImage`, `content[3].media`. */
		fieldPath: text('field_path').notNull(),
		/** 'draft' | 'published' — which copy of the document holds the reference. */
		plane: varchar('plane', { length: 16 }).notNull(),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		// "Where is this asset used?" and, with NOT EXISTS, "is it used at all?".
		index('idx_asset_references_asset').on(table.organizationId, table.assetId),
		// Rebuilding a document's references deletes by document first.
		index('idx_asset_references_document').on(table.organizationId, table.documentId),
		pgPolicy('asset_references_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Agent change-sets — the audit/undo trail for AI-driven writes. One row per agent turn
// (created eagerly, before the model is even called, so token usage is captured even for a
// pure Q&A turn with no mutations), with `cms_agent_operations` rows for whichever tool calls
// actually mutated a document. Recording is a best-effort side observation in the agent-chat
// route handler, not atomic with the document write's own transaction — unlike
// `cms_domain_events`/`cms_event_outbox`, nothing here needs to be rebindable onto a
// `withTransaction` handle.
export const agentChangeSetStatusEnum = pgEnum('agent_change_set_status', [
	'in_progress',
	'completed',
	'failed'
]);

export const agentChangeSets = pgTable(
	'cms_agent_change_sets',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		createdBy: text('created_by'),
		status: agentChangeSetStatusEnum('status').notNull().default('in_progress'),
		summary: text('summary'), // the turn's first user message, truncated
		provider: text('provider').notNull(), // AIProviderAdapter.name, e.g. 'anthropic'
		model: text('model').notNull(),
		promptTokens: integer('prompt_tokens').notNull().default(0),
		completionTokens: integer('completion_tokens').notNull().default(0),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
		completedAt: timestamp('completed_at', { withTimezone: true })
	},
	(table) => [
		index('idx_agent_change_sets_org_created').on(table.organizationId, table.createdAt),
		pgPolicy('agent_change_sets_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

export const agentOperations = pgTable(
	'cms_agent_operations',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		changeSetId: uuid('change_set_id')
			.notNull()
			.references(() => agentChangeSets.id, { onDelete: 'cascade' }),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		collection: text('collection').notNull(),
		documentId: text('document_id').notNull(),
		toolName: text('tool_name').notNull(),
		arguments: jsonb('arguments')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		success: boolean('success').notNull(),
		error: text('error'),
		// The document-version number to restore to on undo; null means there's nothing to
		// restore to (e.g. this was a create_document — not undoable in this pass).
		versionBefore: integer('version_before'),
		versionAfter: integer('version_after'),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		index('idx_agent_operations_change_set').on(table.changeSetId),
		pgPolicy('agent_operations_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Plugin storage — a generic, org-scoped record store for plugins; the DATA-plane sibling of
// the CONFIG-plane cms_plugin_settings. NOT content: rows never enter the document model (no
// drafts, versions, publish, content API, or MCP). Rows are namespaced by (plugin, collection)
// — e.g. the forms plugin stores a submission as (plugin:'forms', collection:<formId>). The row
// is written in the same transaction as the announcing domain event (via createPluginRecord on
// the tx handle) so a record and its event can't diverge.
export const pluginStorage = pgTable(
	'cms_plugin_storage',
	{
		id: uuid('id').defaultRandom().primaryKey(),
		organizationId: uuid('organization_id')
			.notNull()
			.references(() => organizations.id, { onDelete: 'cascade' }),
		plugin: varchar('plugin', { length: 200 }).notNull(),
		collection: varchar('collection', { length: 200 }).notNull(),
		data: jsonb('data')
			.$type<Record<string, unknown>>()
			.notNull()
			.default(sql`'{}'::jsonb`),
		createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
	},
	(table) => [
		index('idx_plugin_storage_org_plugin_collection_created').on(
			table.organizationId,
			table.plugin,
			table.collection,
			table.createdAt
		),
		pgPolicy('plugin_storage_org_isolation', {
			for: 'all',
			using: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id IN (SELECT current_setting('app.organization_id', true)::uuid UNION SELECT id FROM cms_organizations WHERE parent_organization_id = current_setting('app.organization_id', true)::uuid))`,
			withCheck: sql`(current_setting('app.override_access', true) = 'true') OR (current_setting('app.organization_id', true) <> '' AND organization_id = current_setting('app.organization_id', true)::uuid)`
		})
	]
);

// Schema types table - stores document and object type definitions (Sanity-style)
export const schemaTypes = pgTable('cms_schema_types', {
	id: uuid('id').defaultRandom().primaryKey(),
	name: varchar('name', { length: 100 }).notNull().unique(),
	title: varchar('title', { length: 200 }).notNull(),
	type: schemaTypeEnum('type').notNull(), // 'document' or 'object'
	description: text('description'),
	fields: jsonb('fields').notNull(), // Field definitions
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow()
});

// User Profiles table - stores CMS-specific user data (roles, preferences)
export const userProfiles = pgTable('cms_user_profiles', {
	userId: text('user_id').primaryKey(), // No FK - references user in app layer
	role: text('role', { enum: ['super_admin', 'admin', 'editor', 'viewer'] })
		.default('editor')
		.notNull(),
	preferences: jsonb('preferences').$type<{
		theme?: 'light' | 'dark';
		language?: string;
		includeChildOrganizations?: boolean;
		[key: string]: any;
	}>(),
	// Set by a super admin in God Mode: a blocked account can't sign in or act.
	blockedAt: timestamp('blocked_at', { withTimezone: true }),
	blockedReason: text('blocked_reason'),
	createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

// ============================================
// EXPORT CMS SCHEMA
// ============================================
export const cmsSchema = {
	// Multi-tenancy tables
	organizations,
	organizationMembers,
	invitations,
	roles,
	instanceSettings,
	pluginSettings,
	userSessions,

	// Content tables
	documents,
	documentVersions,
	documentReferences,
	assets,
	schemaTypes,
	userProfiles,

	// Event + job tables
	domainEvents,
	eventOutbox,
	jobs,

	// Asset reference index
	assetReferences,

	// Agent change-set tables
	agentChangeSets,
	agentOperations,

	// Generic plugin storage
	pluginStorage,

	// Enums
	documentStatusEnum,
	versionEventEnum,
	schemaTypeEnum,
	jobStatusEnum,
	agentChangeSetStatusEnum
};

// Export CMSSchema type (for passing to adapter constructor)
export type CMSSchema = typeof cmsSchema;

// ============================================
// TYPE INFERENCE FROM DRIZZLE
// ============================================
// Infer TypeScript types from Drizzle schema definitions

// Organization types
export type Organization = typeof organizations.$inferSelect;
export type NewOrganization = typeof organizations.$inferInsert;

export type OrganizationMember = typeof organizationMembers.$inferSelect;
export type NewOrganizationMember = typeof organizationMembers.$inferInsert;

export type Invitation = typeof invitations.$inferSelect;
export type NewInvitation = typeof invitations.$inferInsert;

export type RoleRow = typeof roles.$inferSelect;
export type NewRoleRow = typeof roles.$inferInsert;

export type UserSession = typeof userSessions.$inferSelect;
export type NewUserSession = typeof userSessions.$inferInsert;

export type DomainEventRow = typeof domainEvents.$inferSelect;
export type NewDomainEventRow = typeof domainEvents.$inferInsert;

export type EventOutboxRow = typeof eventOutbox.$inferSelect;
export type NewEventOutboxRow = typeof eventOutbox.$inferInsert;

export type PluginStorageRow = typeof pluginStorage.$inferSelect;
export type NewPluginStorageRow = typeof pluginStorage.$inferInsert;

export type JobRow = typeof jobs.$inferSelect;
export type NewJobRow = typeof jobs.$inferInsert;

export type AgentChangeSetRow = typeof agentChangeSets.$inferSelect;
export type NewAgentChangeSetRow = typeof agentChangeSets.$inferInsert;

export type AgentOperationRow = typeof agentOperations.$inferSelect;
export type NewAgentOperationRow = typeof agentOperations.$inferInsert;

// ============================================
// TYPE SAFETY
// ============================================
// Type safety is enforced through the adapter interfaces
// DocumentAdapter, AssetAdapter use universal types from @aphexcms/cms-core/server
// The Drizzle schema must be compatible with these universal types
