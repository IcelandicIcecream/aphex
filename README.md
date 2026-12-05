<div align="center">
  <img src="./apps/studio/static/favicon.svg" alt="AphexCMS logo" width="72" />
  <h1>AphexCMS</h1>
  <p>
    <strong>A CMS that lives inside your SvelteKit app.</strong>
  </p>
  <p>
    Schemas in TypeScript, content in your own Postgres or SQLite, and the admin at
    <code>/admin</code>. One app, one deploy. MIT licensed.
  </p>

  <p>
    <a href="https://getaphex.com"><strong>Website</strong></a> ·
    <a href="https://getaphex.com/admin"><strong>Try the demo</strong></a> ·
    <a href="https://docs.getaphex.com"><strong>Documentation</strong></a> ·
    <a href="https://docs.getaphex.com/getting-started"><strong>Get started</strong></a>
  </p>

  <p>
    <a href="https://github.com/IcelandicIcecream/aphex/actions/workflows/ci.yml"><img src="https://github.com/IcelandicIcecream/aphex/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
    <a href="https://www.npmjs.com/package/@aphexcms/cms-core"><img src="https://img.shields.io/npm/v/%40aphexcms%2Fcms-core?label=npm" alt="npm version" /></a>
    <a href="https://www.npmjs.com/package/@aphexcms/cms-core"><img src="https://img.shields.io/npm/dm/%40aphexcms%2Fcms-core" alt="npm downloads" /></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-f0a04d" alt="MIT license" /></a>
  </p>
</div>

<img
  src="./admin-screenshot.webp"
  alt="The Aphex Studio showing a page's fields beside its live site, with the hero selected for editing in place"
  width="100%"
/>

## Who it's for

SvelteKit developers who want what Sanity gives editors (structured content, live preview,
click-to-edit) without a hosted backend or a second app to deploy. Aphex takes Payload's
approach, where the CMS runs inside your own app and stores content in your own database,
and brings it to SvelteKit.

|                      | Aphex                     | Sanity                       | Payload                 |
| -------------------- | ------------------------- | ---------------------------- | ----------------------- |
| Framework            | SvelteKit                 | any; the Studio is React     | Next.js                 |
| Where content lives  | your Postgres or SQLite   | Sanity's hosted Content Lake | your database           |
| Where the admin runs | inside your app, `/admin` | a separate Studio            | inside your Next.js app |
| How your site reads  | Local API, in-process     | GROQ over HTTP               | Local API, in-process   |

The schema style comes from Sanity. If you've written Sanity schemas, these will look
familiar, and [Moving from Sanity](https://docs.getaphex.com/moving-from-sanity) covers the
rest.

## Get started

**A new project:**

```bash
pnpm create aphex my-app
cd my-app
pnpm install
pnpm dev
```

Open **[localhost:5173/admin](http://localhost:5173/admin)** and sign up. The first account
becomes the super admin.

**An app you already have:** run `pnpm create aphex` inside it. It shows every file it will
change before it changes anything, and never overwrites one of yours. The admin is one route,
`src/routes/admin/[...path]`, and the rest comes from the package. See
[Add to an existing app](https://docs.getaphex.com/add-to-existing-app).

Projects use SQLite by default and create their tables on first boot, so there's nothing to
install or migrate. For Postgres, set `APHEX_DATABASE=postgres`. Your schemas and code are the
same on both, but content doesn't move between them, so choose before you have real content.
See [Database](https://docs.getaphex.com/database).

### Templates

| Template      | What it is                                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `base`        | A minimal starter with one example page, for building your own content model. The default.                              |
| `website`     | A working marketing site: page builder, blog, navigation, forms, SEO, redirects, RSS.                                   |
| `nocode-site` | A site someone else edits without code, run with Docker. It lives in `templates/`; the scaffolder doesn't offer it yet. |

```bash
pnpm create aphex my-site --template website
```

## Schemas

Content types are defined in TypeScript:

```ts
import { defineType } from '@aphexcms/cms-core';

export const menuItem = defineType({
	type: 'document',
	name: 'menuItem',
	title: 'Menu Item',
	fields: [
		{ name: 'name', type: 'string', title: 'Name' },
		{ name: 'price', type: 'number', title: 'Price' },
		{ name: 'image', type: 'image', title: 'Image' }
	]
});
```

Save the file and the admin has the new type. Types for your site are generated as you go.
Read content from a `load` function, in the same process, with no HTTP or SDK:

```ts
// src/routes/menu/+page.server.ts
import { siteContext } from '@aphexcms/cms-core/server';

export const load = async ({ locals }) => {
	const { context } = await siteContext(locals);
	const { docs } = await locals.aphexCMS.localAPI.collections.menuItem.find(context, {
		sort: 'name'
	});
	return { items: docs }; // typed from the schema above
};
```

The same definition gives you:

| Interface     | What you get                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| **Local API** | Typed queries from your SvelteKit `load` functions, no HTTP round trip                               |
| **HTTP API**  | REST endpoints with zod-validated request bodies                                                     |
| **GraphQL**   | A schema generated from your content types                                                           |
| **Studio**    | An admin UI with validation, drafts, version history, and publishing                                 |
| **MCP**       | An MCP server, so Claude or ChatGPT can read and write content with the same permissions as a person |

## Editing

- **Visual editing:** a live preview of your own SvelteKit pages. Click any text or image to
  edit it in place.
- **Drafts and publishing:** autosave, version history, and scheduled publish and unpublish.
- **Rich text:** Portable Text, edited with TipTap, with your own block types, inline objects,
  marks and annotations.
- **AI:** Claude or ChatGPT connects with a sign-in (MCP over OAuth), works in drafts, and you
  publish. There's also an assistant inside the admin.

## Adapters

Each piece of infrastructure is an adapter you declare in `aphex.config.ts`, so you can swap
any of them.

| Concern        | First-party support                        |
| -------------- | ------------------------------------------ |
| Database       | PostgreSQL, PGlite, SQLite, Turso/libSQL   |
| Storage        | Local filesystem, S3, Cloudflare R2, MinIO |
| Authentication | Better Auth                                |
| Email          | SMTP/Nodemailer, Resend                    |
| Cache          | In memory, Redis                           |
| AI             | OpenAI-compatible, Anthropic, Ollama       |

Both database adapters pass the same conformance tests, so SQLite is a sound choice in
production as well as on your laptop.

## Also included

- Multi-tenancy: organizations with parent/child hierarchy, roles, field-level access
  rules, features per plan, and row-level security on PostgreSQL
- Events and jobs: an append-only domain event log, a transactional outbox, and a
  database-backed job queue with leases, retries, exponential backoff, and dead-lettering
- Assets: local or S3-compatible storage, private assets, image variants, direct uploads
- Plugins: add schemas, admin UI, routes, permissions, MCP tools, event consumers, and job
  handlers from a package

## Packages

| Package                           | Purpose                                                                |
| --------------------------------- | ---------------------------------------------------------------------- |
| `@aphexcms/cms-core`              | Content engine, Studio, API handlers, GraphQL, and MCP                 |
| `@aphexcms/postgresql-adapter`    | PostgreSQL and PGlite database adapters                                |
| `@aphexcms/sqlite-adapter`        | SQLite and Turso/libSQL database adapters                              |
| `@aphexcms/storage-s3`            | S3-compatible object storage                                           |
| `@aphexcms/nodemailer-adapter`    | SMTP email, including a Mailpit development helper                     |
| `@aphexcms/resend-adapter`        | Resend email for production                                            |
| `@aphexcms/auth`                  | Sign-in, roles and API keys, built on Better Auth                      |
| `@aphexcms/redis-adapter`         | A cache and rate limits shared by every instance                       |
| `@aphexcms/ai-openai`             | OpenAI-compatible models for the admin assistant                       |
| `@aphexcms/ai-anthropic`          | Claude for the admin assistant                                         |
| `@aphexcms/ai-ollama`             | Local models for the admin assistant                                   |
| `@aphexcms/visual-editing`        | Live preview, stega helpers, and click-to-edit overlays                |
| `@aphexcms/plugin-forms`          | Editor-composed forms, submissions, and notifications                  |
| `@aphexcms/plugin-seo`            | SEO fields, previews, and metadata generation                          |
| `@aphexcms/plugin-redirects`      | Old addresses keep working when a page moves                           |
| `@aphexcms/plugin-phosphor-icons` | An icon field with a searchable picker                                 |
| `@aphexcms/plugin-color-picker`   | A colour field                                                         |
| `@aphexcms/ui`                    | Shared shadcn-svelte component library                                 |
| `create-aphex`                    | `pnpm create aphex`: new projects, and adding Aphex to an app you have |

## Documentation

- [Getting started](https://docs.getaphex.com/getting-started)
- [Add to an existing app](https://docs.getaphex.com/add-to-existing-app)
- [What's new in Aphex 2](https://docs.getaphex.com/whats-new)
- [Schemas](https://docs.getaphex.com/schemas): fields, validation, hooks, conditional fields
- [APIs](https://docs.getaphex.com/local-api): Local API, HTTP, GraphQL, MCP
- [Visual editing](https://docs.getaphex.com/visual-editing)
- [Events and jobs](https://docs.getaphex.com/events-and-jobs)
- [Deployment](https://docs.getaphex.com/deployment): Docker, Railway, Render, Coolify/Dokploy

The docs also publish an [llms.txt](https://docs.getaphex.com/llms.txt) and a Markdown
version of every page.

## License and contributing

Everything in this repository is [MIT licensed](./LICENSE): the admin UI, the content
engine, the APIs, the adapters, and the job system.

Contributions are welcome. See the
[contributing guide](https://docs.getaphex.com/contributing) for setup, architecture, code
standards, and the release process. [`CLAUDE.md`](./CLAUDE.md) documents the architectural
boundaries and common traps for anyone working in the repo with an AI agent.

Development is supported by [White Raven Brands](https://github.com/whiteravenbrands) and
[sponsors](https://github.com/sponsors/IcelandicIcecream).

---

<div align="center">
  <a href="https://github.com/IcelandicIcecream/aphex/issues">Report an issue</a> ·
  <a href="https://github.com/IcelandicIcecream/aphex/discussions">Discussions</a>
</div>
