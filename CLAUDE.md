# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AphexCMS is a Sanity-inspired, database-agnostic CMS built with SvelteKit V2 (Svelte 5). It uses a monorepo managed by pnpm workspaces and Turborepo.

## Common Commands

Standard scripts (`dev`, `build`, `format`, `lint`, `check`, `db:*`) are in the root and `apps/studio` `package.json` — read those rather than duplicating them here. A few non-obvious ones:

- `pnpm test:package` — build + type-check `cms-core` (not just a test run).
- `pnpm -F @aphexcms/studio test:local | test:http | test:graphql` — run only the Local API / HTTP / GraphQL suites (all suites: `test`).
- `pnpm shadcn <component-name>` — add a shadcn-svelte component to `@aphexcms/ui`.
- `./scripts/sync-template.sh [--apply]` — sync studio → template (dry run without `--apply`); see the `sync-template` skill.

## Syncing studio → template → scaffolder

The studio → template → `create-aphex` sync workflow lives in the **`sync-template` skill** — invoke it when syncing `apps/studio` downstream to `templates/base`, cutting a template release, or editing the scaffolder.

There is exactly one `aphex` binary, exposed by `@aphexcms/cms-core` (`packages/cms-core/src/cli/index.ts`): `aphex generate:types` and `aphex migrate`, both used by the templates. Scaffolding is `pnpm create aphex` (`packages/create-aphex`). The old `aphx` wrapper package was removed — it only spawned `npx create-aphex`, and having two near-identical command names caused more confusion than it saved typing.

## Architecture

### Monorepo Layout

- **apps/studio** — Reference SvelteKit app (the actual CMS admin). Contains schema definitions, auth setup, DB/storage singletons, and API route re-exports.
- **packages/cms-core** — Database-agnostic core engine. Contains admin UI components, route handlers, field validation, schema utilities, plugin system, and TypeScript types. Exports via `@aphexcms/cms-core`, `@aphexcms/cms-core/server`, `@aphexcms/cms-core/client`, `@aphexcms/cms-core/schema`.
- **packages/postgresql-adapter** — PostgreSQL implementation using Drizzle ORM. Also exports `/pglite` (embedded Postgres).
- **packages/sqlite-adapter** — SQLite implementation via libsql (local `file:` databases and Turso). A first-class alternative to Postgres, not a reduced tier; both run the same cross-dialect conformance suite (`packages/sqlite-adapter/tests/conformance.spec.ts`).
- **packages/storage-s3** — S3-compatible storage adapter (R2, AWS S3, MinIO).
- **packages/ui** — Shared shadcn-svelte component library (`@aphexcms/ui`). Components imported as `@aphexcms/ui/shadcn/<component>`.
- **packages/cli, packages/create-aphex** — CLI tooling for scaffolding.
- **packages/nodemailer-adapter** — Nodemailer/SMTP email adapter (includes `createMailpitAdapter()` for local dev).
- **packages/resend-adapter** — Resend API email adapter (production).
- **templates/base** — Starter project template for new AphexCMS projects.

### Key Architecture Patterns

**Ports & Adapters (Hexagonal):** `cms-core` defines interfaces (`DatabaseAdapter`, `StorageAdapter`, `AuthProvider`); separate packages provide implementations. This keeps the core database-agnostic.

**Adapters declared in config:** The app declares its adapters (DB, storage, cache, email, auth) inline in `aphex.config.ts`, as `database: sqliteAdapter({ url })`, `storage: s3Storage({ ... })`, `auth: aphexAuth({ secret, baseURL })`. Nothing opens or connects while the config is evaluated. Core resolves `database` and `auth` on the first request (`resolve-config.ts`): it gives the database the tables auth declares for that dialect, then builds auth from the connected database, cache and email, so no shared singleton modules are needed. `aphexAuth()` returns a plain object, so swapping auth (SSO) means passing your own `{ provider, loginUrl }`. Core also serves the admin from `src/routes/admin`: the host's `+layout.server.ts` is `createAdminLoad()` (`server/pages/admin.ts`), which returns the view's data plus the sidebar's, and `+layout.svelte` is `<AphexStudio>`, which renders both. `[...path]/+page.svelte` is empty: it only makes the URLs match. A host page under `/admin` gets `view: 'app'` and is rendered as AphexStudio's children, with the sidebar; under `/admin/god-mode` it gets God Mode's shell and tabs (`godMode.tabs` in the client config). Layout and page loads run in parallel, so the super-admin check for God Mode pages is in the auth hook (`isGodModePath`), not only the load. Login, invitations, invite links, password reset, two-factor, organizations and God Mode are all views there (`auth/pages.ts`). The hook also answers `/api` and `/media` when no host route matched (`server/core-routes.ts`). A host whose `loginUrl` is outside `/admin` keeps its own pages at the root, and the hook, invite links and reset emails follow it. During SvelteKit's build, core detects `building` itself: no migrations, and the hook skips auth and preview checks because prerendered pages have no visitor. The guide for hosts is `docs/aphex-docs/content/docs/add-to-existing-app.mdx`. Outside a request, `getAphex(config)` returns the same instances. Already-built adapters are still accepted. `createCMSHook()` in `hooks.server.ts` initializes the CMS engine and injects services into `event.locals.aphexCMS`.

**Schema System:** Content schemas are TypeScript objects defined in `apps/studio/src/lib/schemaTypes/`. Two types: `document` (top-level entities) and `object` (reusable nested structures). Field types: `string`, `text`, `number`, `boolean`, `slug`, `url`, `image`, `file`, `array`, `object`, `reference`, `date`, `datetime`.

**Reserved field names — the boot-time trap.** A document already has its own columns, and a schema field that shadows one is rejected when the engine initializes (`validateSchemaReferences`, `packages/cms-core/src/lib/schema-utils/validator.ts`): `id`, `type`, `status`, `organizationId`, `createdBy`, `updatedBy`, `createdAt`, `updatedAt`, `publishedAt`, `draftData`, `publishedData`, `publishedHash`. The two that bite hardest, because they're the natural names:

- **`type`** — the field a Payload-style variant picker wants (`hero.type`, `link.type`). Name it `variant`/`linkType`. The check walks nested `object` fields, not only top-level ones, so an inner `type` fails too.
- **`publishedAt`** — don't declare one; the engine stamps it on first publish and it reads back as `_meta.publishedAt`. A query sorts on it directly (`sort: '-publishedAt'`), but **`orderings` may only name fields the schema declares**, so an ordering on `publishedAt` is a separate validation error.

`describe_cms` on the MCP server returns the live list; `validate_schema` catches all of this before the file is written, which is much faster than finding out at boot.

**Conditional fields (`hidden`) — an editor-experience feature, not a security one.** Any field may declare `hidden: ({ siblingData, documentData }) => boolean` to hide itself when it doesn't apply (a link's target document when the link is a custom URL, a hero's media when the hero is text only). Three things to know:

- **Reach for `siblingData`**, not `documentData`. It's the object the field belongs to, so repeated array items each answer for themselves — with `documentData`, three link rows all follow the first row's value. When an item's field depends on the block that owns the array, `parentOf(documentData, siblingData)` (`schema-utils/visibility.ts`) finds that block by the item's `_key`.
- **Hidden fields are skipped by validation too** (both paths call `isFieldVisible` from `schema-utils`), so a required field on the inactive branch can't block a save with an error pointing at a control nobody can see. Keep genuine invariants in `validation` as well — the API is reachable without the admin.
- **Hiding keeps the stored value**, so toggling a choice twice isn't destructive — which means a renderer must not read a field the editor can't see, or the page shows something with no control to change it.

`hidden` is **not** access control: the value stays in the document, in API responses, and writable through the API. Use field-level `access` for that. Docs: `docs/aphex-docs/content/docs/schemas/conditional-fields.mdx`.

**Features per organization (`requiredCapabilities` on a schema type).** A document or object type may list capabilities, usually organization capabilities (a plan's features), that a caller must hold. One rule, `hasRequiredCapabilities` (`schema-utils/required-capabilities.ts`), decides it everywhere, so add new gates through it rather than re-implementing the check. The server enforces it in `PermissionChecker` (`assert` for document types, `assertCanInsertItems` for blocks); the admin only hides. Blocks already stored (same `_type` + `_key` in draft or published) always save, so a downgrade never makes a page unsaveable. `overrideAccess` contexts, including `siteContext` reads, aren't gated, so a site renderer checks `site.capabilities()` itself. An undeclared id fails boot (`validateRequiredCapabilities` in `engine.ts`). Docs: `docs/aphex-docs/content/docs/multi-tenancy.mdx#content-types-per-organization`.

**`/admin/mcp` auth: an API key or a connected app's OAuth token, both one user in one organization.** Core's hook serves it at `/admin/mcp`, and at `/mcp` where it lived first (`mcp/paths.ts`, `server/core-routes.ts`, loaded on first use), so an app needs no route file; only a route at that exact path takes its place, never a catch-all or `[slug]` page that matches it. The `/admin` auth hook lets it through (it would send it to the login page). Each address has its own protected-resource metadata, since a client checks the resource it's told is the URL it was given. `routes/mcp.ts` authenticates for itself (it's outside `/api`), so it calls `hydrateCapabilities` itself, then checks `mcp.requiredCapabilities` (a plan gate). OAuth is `@better-auth/oauth-provider` behind the `AuthProvider.oauth` port (`packages/auth/src/oauth.ts`): the site the user picks becomes the grant's `referenceId`, tokens are opaque and looked up per call, and `oauthScopeCapabilities` (`types/capabilities.ts`) is the one place scopes become capabilities: a connected app works on drafts until the user switches on publishing or deleting for it (`OAUTH_OPT_IN_CAPABILITIES`, stored as `aphex:allow:<id>` entries on its consent, read on every call; disconnecting removes them), and can never administer. The plugin's authorize step needs a real request, so the flow's steps go through `auth.handler`, not `auth.api`. The token endpoint is called from a client's server with no `Origin`, which SvelteKit's CSRF check refuses in production, so an app offering OAuth turns that check off (`csrf: { trustedOrigins: ['*'] }`) and core runs the same rule itself minus the OAuth endpoints (`server/csrf.ts`). What a client is told on connecting is `mcp/instructions.ts`: core's guide, then `mcp.instructions`, then plugins' `aphex/agent/instructions` parts, then a line per `mcp.guides` entry; put how-to-use guidance there, not in tool descriptions, and keep it short: the depth goes in guides, which the agent reads with `get_guide` (`mcp/guides.ts`) only when it's on that job. Docs: `mcp.mdx`.

Two authoring styles, both valid:

- `const x: SchemaType = { ... }` — plain annotated object.
- `defineType({ ... })` — an **optional** wrapper (`@aphexcms/cms-core`) that captures the exact `fields` literal via a `const` type parameter, so lifecycle hooks get a `data` typed **by self-reflection from the schema's own fields** — no generated types, no casts. Backwards compatible: plain objects keep working; `defineType` only adds the typed-hook ergonomics. Inferred field values are `T | undefined` (a write may carry a subset).

**Schema hooks & validation (transform vs reject vs react):** A schema may declare `hooks.beforeValidate: DocumentHook[]` — save-time functions that run on every write path (Local API `create`/`update`, including the admin UI) **before** field validation. Hooks are **transform-only**: normalize/derive input and return the new data (the one thing validation can't do — it judges, never mutates). Keep the three concerns separate:

- **Transform** (normalize, slugify, stamp, default) → `hooks.beforeValidate`.
- **Reject** (required, format, cross-field invariants like "unique names") → `validation: (Rule) => Rule.custom(...)` — never a hook.
- **React** (email, webhook, cache) → a domain-event consumer, out of band — never a hook.

This bright line ("hooks transform, never react") is deliberate: it takes the one useful idea from Payload-style hooks while avoiding the mess of side-effects running inside the write path. Runner: `packages/cms-core/src/lib/local-api/hooks.ts`; types + `InferFields`/`FieldTSType`: `packages/cms-core/src/lib/types/schemas.ts`; helper: `packages/cms-core/src/lib/schema-utils/define-type.ts`.

**Visual editing (`@aphexcms/visual-editing`) — preview is interactive, so every renderer owes the author a target.** `usePreview()` gives `live()`, `edit()`, `image()` and `encode()`. Four rules that are easy to get wrong and produce silent, preview-only breakage:

- **A repeated block must reveal its own row**: spread `{...ve.edit({ field: 'layout', arrayIndex: index })}` onto its root element. Text carries stega markers and is clickable by itself, but only the text is — surrounding chrome, buttons and empty states are inert without an explicit target, and a block that ignores its `index` sends the author to the top of the array rather than to their block. Images _always_ need it: a string can carry stega inside itself, an image has no string to carry.
- **`live()` merges rather than replaces.** It keeps underscore-prefixed keys (`_posts`, `_form`) that a `load` derived and the editor's document can't know about; authored fields still come from the editor, so clearing one still clears it.
- **A block rendering a different document needs its own `live()`**, gated on type _and_ id (`ve.live(block._form, { type: 'form', id: block._form.id })`) — otherwise editing that document does nothing until a reload or a save. While that document is open in a stacked editor, the base editor's preview gets its live data as `aphex:related-data` (`onLiveData`/`relatedPreview` in `AdminApp.svelte`), sent without stega because its markers would name the wrong document's fields.
- **Clean any value you branch on** (`stegaClean`): a stega-marked `'center'` or `'cta'` matches no `===` and the branch silently takes the wrong arm. Display strings keep their markers — that is what makes them clickable. Strings with a `list` are never marked (`preview/stega.ts`), and a field declared `stega: false` (a colour, URL, CSS — on an object, everything inside it) isn't either; prefer that to cleaning the same field in every renderer.
- **Nested targets take an `objectPath`**: `ve.edit({ field: 'blocks', objectPath: '[2].columns[0].image' })`. The editor opens each item on the path through nested ObjectModals (`followObjectPath` in `DocumentEditor.svelte`); text already carries the same path in its stega.

**Block Content (Rich Text):** Rich text follows Sanity's Portable Text model — an array of blocks, not a standalone field type. Schema: `{ type: 'array', of: [{type: 'block'}, ...] }`. The `block` type is a built-in that activates the TipTap-based Portable Text editor. Configuration follows Sanity's conventions:

```ts
{
  name: 'content',
  type: 'array',
  title: 'Content',
  of: [
    {
      type: 'block',
      // All optional — sensible defaults if omitted
      styles: [{title: 'Normal', value: 'normal'}, {title: 'H1', value: 'h1'}, ...],
      lists: [{title: 'Bullet', value: 'bullet'}, {title: 'Number', value: 'number'}],
      marks: {
        decorators: [{title: 'Bold', value: 'strong'}, {title: 'Italic', value: 'em'}],
        annotations: [
          { name: 'internalLink', title: 'Internal Link', fields: [...] }
        ]
      },
      of: [
        // Inline objects — appear within text flow (e.g. footnotes, mentions)
        { type: 'footnote', title: 'Footnote', fields: [...] }
      ]
    },
    // Block-level custom types — siblings of block, appear between paragraphs
    { type: 'image', title: 'Image' },  // Built-in: opens asset browser
    { type: 'callout', title: 'Callout', fields: [...] },
    { type: 'codeBlock', title: 'Code Block', fields: [...] }
  ],
  validation: (Rule) => Rule.required()
}
```

Key points:

- `block` is never created manually — the editor manages text blocks automatically
- `image` is a built-in block type with asset browser integration (insert + replace)
- Other custom types use ObjectModal for editing
- Inline objects (`block.of`) render as chips within text; block-level types render as cards between paragraphs
- Validation works via the standard `Rule` class since block content is a regular array
- Stored as Portable Text JSON (spec: portabletext.org)
- Serializer: `packages/cms-core/src/lib/components/admin/fields/richtext/portable-text-serializer.ts`
- Editor: `packages/cms-core/src/lib/components/admin/fields/richtext/RichtextField.svelte`
- `ArrayField.svelte` detects `{type: 'block'}` in `of` and delegates to `RichtextField`

**Document Workflow:** Draft/published model with hash-based change detection. Auto-save after a pause in typing (0.8 s; 0.3 s for a new document's first save), and at most 4 s after the oldest unsaved edit while typing never pauses (`autosaveIn`; see Autosave below). The live preview doesn't wait for either: every edit is pushed to it 0.1 s later. Publishing copies draft data to published data with a content hash. **Scheduled publish/unpublish**: `localAPI.collections.<type>.schedulePublish(ctx, id, runAt)` (and `scheduleUnpublish`) enqueue a durable job on the queue (below); the worker runs the actual publish at `runAt`, re-validating and emitting `document.published`. Permission is checked at schedule time. At most one pending schedule per document (rescheduling cancels the prior). Editor UI: `ScheduleDialog.svelte`; the pending schedule shows as a banner in `DocumentEditor.svelte`.

**Autosave (`DocumentEditor.svelte` + `components/admin/save-policy.ts`).** Four rules that each fixed lost text; keep them: (1) what counts as saved is the snapshot that was _sent_ (`$state.snapshot` before the request), never `documentData` when the answer arrives, or keystrokes typed during the request are marked saved unsent; (2) leaving a document saves it first (`saveOnLeave`: document switch, `onDestroy`, `beforeunload` with `keepalive`), and the switch passes the _old_ id because the props already name the new one; (3) every save carries `editorGeneration`, and a response for a document the editor has left must not touch the one now open; (4) a conflict stops autosave (one "Changed elsewhere" + Reload), a no-answer failure retries with back-off, a refused one waits for the next edit (`classifySaveError`). Check conflicts with `isRevisionConflictError`, never `instanceof`: an adapter and core can load as two copies of cms-core. The end-to-end check is a browser run with saves slowed and failed (type through a save, switch mid-save, reload, type without pausing, leave a stacked editor, a second writer).

**Concurrency (compare-and-swap):** Every document write is guarded by a monotonic `revision` column on `cms_documents`, incremented on every draft write. A caller that read the document at revision N can pass `expectedRevision: N` to `updateDocDraft`/`publishDoc`/`unpublishDoc` (and a collection's `restoreVersion`); a mismatch throws `RevisionConflictError` instead of silently overwriting a change made in between (a second tab, an AI agent, a concurrent request) — `expectedRevision` is optional everywhere, so omitting it preserves unconditional last-write-wins. Threaded end-to-end: adapter → `CollectionAPI` → zod request schemas (`expectedRevision` in, `revision` out via `_meta`) → HTTP routes (409 on conflict) → client (`api/documents.ts`) → `DocumentEditor.svelte`, which sends the revision it last read on every write and surfaces a 409 as "changed elsewhere, reload" rather than a generic error. **Non-obvious**: both `PostgreSQLAdapter`/`SQLiteAdapter` (`packages/{postgresql,sqlite}-adapter/src/index.ts`) wrap the document adapter with org-hierarchy fallback (retry against a child org if not found in the caller's org) — that wrapper must forward `expectedRevision` too, or CAS is silently a no-op end-to-end even though the inner adapter enforces it correctly. Proven cross-dialect by the `revision compare-and-swap` block in `packages/sqlite-adapter/tests/conformance.spec.ts` (run against both pglite and libsql). This is Milestone 1 of `references/content-copilot-phase-1-plan.md` — the concurrency-safety prerequisite for a future mutating content-copilot agent.

**API Contracts (Zod):** All cms-core API endpoints use zod as a single source of truth for request shapes. Schemas live in `packages/cms-core/src/lib/api/schemas/<resource>.ts` and are imported by both the route handler and the client (`packages/cms-core/src/lib/api/<resource>.ts`). Route handlers validate via `safeParse` and return `{ success: false, error, issues }` with status 400 on failure; clients consume `z.infer<>` request types so input shapes can't drift. For query strings use `Object.fromEntries(url.searchParams.entries())` + `z.coerce.number()`. Keep hand-written TS interfaces for **response** types (e.g. `Asset`, `Organization`) — zod `.passthrough()` adds an index signature that breaks strict assignment for callers. Studio routes import schemas via `@aphexcms/cms-core/api/schemas/<resource>` (the package's `./*` export wildcard). Skip schemas for GET-only endpoints and no-body POST/DELETE (publish, accept-invitation, etc).

**Email System:** Ports & adapters pattern — `cms-core` defines the `EmailAdapter` interface (`send()`, optional `sendBatch()`), with Nodemailer and Resend implementations in separate packages. Email templates are Svelte 5 components using `better-svelte-email`, rendered server-side via a shared `Renderer` to email-safe HTML with Tailwind support. Templates live in each app at `src/lib/server/email/components/` (EmailLayout, PasswordReset, EmailVerification, Invitation). The renderer at `src/lib/server/email/renderer.ts` produces both HTML and plain text (`toPlainText()`). Three email types: password reset, email verification, and organization invitation. Dev uses Mailpit (localhost:1025, UI at localhost:8025); prod uses Resend. Emails are sent via Better Auth callbacks (auth flows) and fire-and-forget from core's invite route (`auth/invitation-email.ts`). Each has a plain built-in template, and the sender defaults to the adapter's `from`. The adapter is injected via `createCMSConfig()` and available at `event.locals.aphexCMS.emailAdapter`.

**Event, Queue & Job System (the durable "react to facts" spine):** The leg the architecture reserved for reactions — the CLAUDE rule is **hooks transform, events react** (a hook mutates input in the write path; a consumer reacts out of band). Four parts, all DB-backed and organization-scoped, defined as ports in `packages/cms-core/src/lib/db/interfaces/events.ts` and implemented by the relational adapters:

- **`cms_domain_events`** — an **immutable, append-only** log of facts (`document.published`, …). Written via `appendEvent`, typically inside the same `withTransaction` as the state change that caused it (transactional outbox), so a fact never exists without its change nor is lost if the change committed.
- **`cms_event_outbox`** — a **mutable worklist** written in that same transaction, mirroring each event. Claimed by **status** (`processed_at IS NULL`), never by log position — so a late-committing event with an early timestamp isn't skipped (the bug a cursor-scan over the log would have). `event_type`/`payload` are denormalized for join-free fan-out.
- **`cms_jobs`** — a **work queue** with leases, exponential backoff + jitter, dead-lettering, and a unique `(org, idempotencyKey)`. Lifecycle: `pending → leased → completed/failed/cancelled`. A crashed worker's lease expires and the job is reclaimed. At-least-once, so **handlers must be idempotent**.
- **The relay** (`jobs/relay.ts`) turns facts into work: drains the outbox, and for each **subscribed consumer** enqueues one delivery job, then marks the row processed. **No lease** — at-least-once relay + idempotent enqueue (key `evt:<eventId>:<consumerId>`) = exactly-once delivery per (event, consumer). A delivery **is a job** (reserved type `aphex/consumer:<id>`), so consumers inherit all the retry/backoff/dead-letter machinery — no separate deliveries table.

Flow: `publish() → domain event + outbox row (one txn) → [worker tick] relay fans out → delivery job per consumer → runner invokes consumer → retry/dead-letter`.

**Running it — one seam, three modes.** `runJobsBatch(services, opts)` (`jobs/run-batch.ts`) is the single place the handler map is assembled (core built-ins → plugin `aphex/event/consumer` deliveries → plugin `aphex/job/handler` → app `config.jobs.handlers`, last wins) and one tick runs: **relay first, then execute** (so a just-published doc's consumers can fire the same tick). It's driven by the protected endpoint `POST /api/internal/workers/run`, gated by a shared secret (`config.jobs.workerSecret`; 404 when unset, so it's never an unauthenticated surface). Three ways to drive that endpoint: **platform cron** (hosted), the **self-hosted poll loop** (`apps/studio/scripts/worker.ts`, `pnpm -F @aphexcms/studio worker`), and (planned) an **embedded in-process loop** that calls `runJobsBatch` directly. The runner never loops itself — the caller sets cadence; each call is bounded by `config.jobs.batchSize`/`relayBatchSize`.

**Emitting & subscribing.** Events are typed via `defineEvent(type, zodSchema)` (`events/catalog.ts`); emitters `parse` the payload so a bad shape fails at the write site. Built-in `document.published` is emitted by the shared `emitDocumentPublished` helper (`events/emit.ts`) on **every** publish path — versioned or not, from the admin UI, Local API, REST, GraphQL, MCP, or a scheduled job — because all publishes bottom out at `collection-api`. Two plugin part kinds close the loop (`plugins/types.ts`):

- **`aphex/event/consumer`** — `{ id, events: [...], handler, maxAttempts? }`. React to an event durably. The handler gets `{ event, databaseAdapter, logger, settings }`, where `settings.get(pluginId)` returns the plugin's **decrypted** per-org settings (e.g. a webhook URL `secret`) — so a plugin that declares an `aphex/settings` part can read its own config inside a reaction. Throw to retry.
- **`aphex/job/handler`** — `{ handlers: { <type>: JobHandler } }`. Register executors for jobs the plugin (or app) enqueues directly via `databaseAdapter.scheduleJob`.

A plugin that emits an event from a route, subscribes to it, and registers the handler is fully self-contained — **no wiring in the app's `aphex.config.ts`**. Example: `apps/studio/src/lib/plugins/notify-plugin.ts` (a Discord/Slack publish notifier). Keep event/job/consumer type strings package-namespaced to avoid collisions. **Do not** put side effects in schema hooks — that's what consumers are for.

**Recurring work is a chain, not a cron row.** There is no recurring-job type: a repeating job reschedules _itself_, each tick's handler enqueuing the next before it returns (`scheduleNextTick(adapter, job, { intervalMs })`). A tick is an ordinary job, so it inherits leases, backoff, dead-lettering and the Activity view, and a chain switches itself off per environment by simply not rescheduling. Starting one is the part that's quiet to get wrong: use `ensureRecurringJob(adapter, { organizationId, type })`, which decides on **liveness** (`pending`/`leased`) and not an idempotency key. A keyed bootstrap looks right and fails later — the bootstrap job completes immediately, so every later arming call gets that finished row back and no-ops, meaning a chain that dies can never be revived while the arming call still reports success. Call `ensureRecurringJob` from any path that implies the feature is in use (a settings panel opening, a manual "sync now"); it never starts a second live chain and always revives a dead one. Relatedly, `scheduleJob`'s `idempotencyKey` returns the existing row _whatever its status_ — pass `resurrect: true` to re-arm a `failed`/`cancelled` one, but never on a hot read path, where a permanently broken job would be re-armed on every request (`requeueJob`, i.e. the Activity view's Retry, is the operator's route for that).

### Key Files

- `apps/studio/aphex.config.ts` — CMS configuration (schemas, plugins, and every adapter: DB, storage, cache, email, auth)
- `apps/studio/src/hooks.server.ts` — CMS initialization via `sequence(authHook, aphexHook)`
- `packages/sqlite-adapter/src/sqlite-adapter.ts`, `packages/postgresql-adapter/src/postgres-adapter.ts`, `packages/postgresql-adapter/src/pglite.ts` — `sqliteAdapter()` / `postgresAdapter()` / `pgliteAdapter()`. Each returns a `DatabaseDescriptor` that owns its client, Drizzle instance and migrations, and opens nothing until `connect()`.
- `packages/cms-core/src/lib/resolve-config.ts` — Resolves deferred adapters at hook init: connects the database once per descriptor `key` (schema hot reload re-evaluates `aphex.config.ts`), then builds `auth.provider` when it is a factory.
- `apps/studio/src/lib/server/db/auth-schema/` — Auth provider tables, split by dialect (`pg.ts`, `sqlite.ts`); the barrel re-exports `pg` as the default.
- `apps/studio/src/lib/server/auth/auth.config.ts` — App-owned auth options (e.g. `requireEmailVerification`, off by default; opt in with `AUTH_REQUIRE_EMAIL_VERIFICATION=true`)
- `packages/cms-core/src/lib/engine.ts` — CMSEngine class (orchestrator)
- `packages/cms-core/src/lib/hooks.ts` — SvelteKit hook factory
- `packages/cms-core/src/lib/components/admin/` — Admin UI components (Svelte 5)
- `packages/cms-core/src/lib/components/admin/SchemaField.svelte` — Dynamic field renderer
- `packages/postgresql-adapter/src/schema.ts` — Drizzle database schema (includes `cms_domain_events`, `cms_event_outbox`, `cms_jobs`; sqlite mirrors it in `packages/sqlite-adapter/src/schema.ts`)
- `packages/cms-core/src/lib/db/interfaces/events.ts` — `EventJobAdapter` port: `appendEvent` (writes event + outbox row), `listUnprocessedOutbox`/`markOutboxProcessed`, `scheduleJob`/`claimDueJobs`/`completeJob`/`retryJob`/`failJob`
- `packages/cms-core/src/lib/events/` — event catalog (`defineEvent`, `catalog.ts`), the emit helper (`emit.ts`), and the consumer bridge (`consumer.ts` — context, delivery-envelope parse, `aphex/consumer:<id>` job type)
- `packages/cms-core/src/lib/jobs/` — `run-due-jobs.ts` (the pure claim→run→settle engine + backoff policy), `relay.ts` (outbox fan-out), `run-batch.ts` (`runJobsBatch` — the shared relay+run seam), `document-jobs.ts` (scheduled publish/unpublish handlers), `recurring.ts` (`ensureRecurringJob`/`scheduleNextTick` — the chain pattern below)
- `packages/cms-core/src/lib/server/api/routes/workers-run.ts` — protected `POST /api/internal/workers/run` (Bearer `jobs.workerSecret`); `apps/studio/scripts/worker.ts` — the self-hosted poll loop that calls it
- `apps/studio/src/lib/plugins/notify-plugin.ts` — example `aphex/event/consumer` + `aphex/settings` plugin (publish → Discord/Slack webhook), the reference for self-contained event-driven plugins
- `apps/studio/src/lib/server/email/` — Email template config (`config.ts`), renderer, and Svelte email components
- `packages/auth/src/instance.ts` — Better Auth setup (sends password reset & verification emails)
- `packages/cms-core/src/lib/email/interfaces/email.ts` — EmailAdapter interface & types

## Code Conventions

- **Svelte 5 runes**: Use `$state`, `$derived`, `$effect` — not Svelte 3/4 `$:` syntax.
- **Commit messages**: Conventional Commits format (`feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, `test:`).
- **Naming**: `kebab-case.ts` files, `PascalCase.svelte` components, `camelCase` variables/functions, `PascalCase` types/interfaces.
- **Imports**: Use `import type` for type-only imports.
- **Barrel files** (`index.ts`): keep them **super thin — re-exports only, no mixed concerns** — primarily to **keep bundle chunk sizes down.** Rollup's download unit is the chunk, not the symbol: when a barrel re-exports both light and heavy modules, importing _anything_ from it can pull the heavy modules into the same shared chunk, so every page that touches the barrel ships code it never uses (this is what forced the `@aphexcms/cms-core/client` → `/client/ui` split — a fat barrel dragged the TipTap/field-editor chunk onto every admin page). So: a barrel only re-exports from siblings (`export * from './x'`), never declares logic or implementations inline, and **groups by weight** — keep heavy, rarely-needed exports out of a barrel that light/hot paths import (give them their own narrow entrypoint). See `packages/cms-core/src/lib/schema-utils/index.ts`.
- **UI components**: Import from `@aphexcms/ui/shadcn/<component>`. Add new ones via `pnpm shadcn <name>`.
- **Styling**: Tailwind CSS v4 with shared CSS variables in `packages/ui/src/app.css`.

## Environment Setup

- Copy `apps/studio/.env.example` to `apps/studio/.env` for local dev (defaults work).
- First user to sign up at `/admin/login` becomes super admin.
- Admin UI is at `http://localhost:5173/admin`.
