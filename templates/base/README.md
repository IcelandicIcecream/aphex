# Aphex CMS

A starting point for building with Aphex CMS: the studio, a small example content
model, and a public site that renders it — all in one SvelteKit app.

What's in the box:

- **`page`** — a document type showing off field groups, Portable Text rich text
  (with links and inline images), a slug derived from the title, list previews and
  a live-preview URL.
- **`siteSettings`** — a singleton for the site name, description, logo and favicon.
- **A public site** at `/` and `/[slug]`, reading content through the Local API with
  no HTTP round-trip. `siteContext(locals)` picks the organization it shows: the
  oldest, the one the site was set up with.
- **Example content**, created on first run so the studio isn't empty.

Delete `src/lib/schemaTypes/` and `src/routes/(site)/` once your own model exists —
nothing else depends on them.

**Which template?** This is the skeleton, the equivalent of Payload's blank template.
For a page builder with a blog to build on, take
[`website`](https://github.com/IcelandicIcecream/aphex-website)
(`pnpm create aphex my-site --template website`).

> This directory is mirrored to [**IcelandicIcecream/aphex-base**](https://github.com/IcelandicIcecream/aphex-base) on every change, so you can clone it directly as a standalone project:
>
> ```bash
> git clone https://github.com/IcelandicIcecream/aphex-base my-app
> cd my-app && pnpm install
> ```
>
> Or scaffold via the CLI: `pnpm create aphex my-app`.

## Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/IcelandicIcecream/aphex-base)
[Deploy on Railway](https://railway.com/new) — **New Project → Deploy from GitHub repo → `IcelandicIcecream/aphex-base`**

Both buttons read a config file in this repository — `render.yaml` and
`railway.json` — and build the bundled `Dockerfile`. Either way you get one
container with a mounted volume holding the SQLite database and the uploads, so
there is no database to provision and nothing to wire together.

**The buttons deploy this template, not your copy of it.** They name
`IcelandicIcecream/aphex-base` and that is the repo they build, so a project you
scaffolded and then changed is not what goes live — and you cannot push to what
does. Press one to see a running CMS; don't put content you care about in it.

To deploy **your own project**, push it to GitHub and point the platform at your
repo. The config files came with the template, so it is the same one click:

- **Render** — New → Blueprint → your repo, which reads `render.yaml`.
- **Railway** — New Project → Deploy from GitHub repo, which reads `railway.json`.

That path also works with a **private** repo. The buttons cannot: a `?repo=`
deploy link can only reach a public one.

Self-hosting instead? `docker-compose.prod.yml` is the Coolify / Dokploy / VPS
path, and the full guides — including Fly, buildpack platforms and what to do
about email, backups and custom domains — are at
[docs.getaphex.com/deployment](https://docs.getaphex.com/deployment).

**Two things to do the moment it goes live**, however you deployed:

1. **Sign up at `/admin/login`.** The first account to sign up becomes super admin. On a
   public URL that is a race, so either do it immediately or set
   `APHEX_BOOTSTRAP_EMAIL` to your address before deploying, which restricts the
   claim to you.
2. **Add `RESEND_API_KEY` and `APHEX_EMAIL_FROM`.** Until email works there is no
   password reset and no way to invite anyone — the account you created is the
   only way in.

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Environment Variables

```bash
cp .env.example .env
```

Then generate the one required value, `AUTH_SECRET`, and paste it in:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Everything else in `.env.example` is either already correct for local development
or commented out. The file is grouped into **required**, **local defaults** and
**optional** so you can see at a glance what still needs your attention before you
deploy.

### 3. Start Development Server

No database setup needed — this template runs on a local **SQLite** file
(`.aphex/base.db`) and pushes the schema on boot. Prefer Postgres? See
[Using Postgres instead](#using-postgres-instead) below.

```bash
pnpm dev
```

Your application will be available at `http://localhost:5173`, or the next free port
shown by Vite. Use `pnpm dev --host` only when you intentionally want LAN or tunnel access.

### 4. First Login

1. Go to `/admin/login` at the URL Vite printed
2. Sign up with your email and password — the first user automatically becomes the super admin with a default organization
3. Access God Mode at `/admin/god-mode` for instance-level administration

Organizations: the site shows the first one. Anyone can be invited to it, and a super
admin can create more (God Mode decides whether others may). Building one site, and
want no second organization? Uncomment `allowOrganizationCreation: false` in
`aphex.config.ts`: the admin stops offering it and the API refuses it.

## Defining Content Schemas

Add your content schemas in `src/lib/schemaTypes/`. Two types are available:

- **`document`** — Top-level entities (e.g. Page, Post, Product)
- **`object`** — Reusable nested structures (e.g. SEO, Hero)

Example:

```typescript
// src/lib/schemaTypes/post.ts
import { defineType } from '@aphexcms/cms-core';

const post = defineType({
	type: 'document',
	name: 'post',
	title: 'Post',
	fields: [
		{
			name: 'title',
			type: 'string',
			title: 'Title',
			validation: (Rule) => Rule.required()
		},
		{
			name: 'slug',
			type: 'slug',
			title: 'Slug',
			source: 'title'
		},
		{
			name: 'body',
			type: 'text',
			title: 'Body'
		}
	]
});

export default post;
```

Then register it in `src/lib/schemaTypes/index.ts`:

```typescript
import post from './post.js';

export const schemaTypes = [post];
```

Available field types: `string`, `text`, `number`, `boolean`, `slug`, `image`, `file`, `date`, `datetime`, `url`, `array`, `object`, `reference`

## Using Postgres instead

SQLite is the default, but the Postgres adapter is wired in and one env var away —
no code changes. In `.env`:

```bash
APHEX_DATABASE=postgres
DATABASE_URL=postgres://root:my-secret-password@localhost:5432/local
# …or PG_HOST / PG_PORT / PG_USER / PG_PASSWORD / PG_DATABASE instead of DATABASE_URL
```

Then:

```bash
pnpm db:start     # start Postgres via the bundled docker-compose.yml (optional)
pnpm db:migrate   # apply the migrations in drizzle/ (or leave auto-migrate on)
pnpm dev
```

The driver is selected in `src/lib/server/db/index.ts` — `postgres` picks the
Postgres adapter, anything else falls back to SQLite. The runtime and
`drizzle.config.ts` both default to SQLite, so local development needs no
`APHEX_DATABASE` setting.

To use **Turso** instead of a local file:

```bash
APHEX_SQLITE_URL=libsql://your-db.turso.io
DATABASE_AUTH_TOKEN=your_turso_token
```

The Drizzle config automatically selects its `turso` dialect for `libsql://`
URLs so the token reaches the remote client; local `file:` URLs use its `sqlite`
dialect. For production, push the schema once during deployment and disable
boot-time schema pushes in the running app:

```bash
pnpm db:push
APHEX_DB_AUTO_MIGRATE=false
```

## Available Scripts

- `pnpm dev` — Start the development server (SQLite, zero setup)
- `pnpm build` — Build for production
- `pnpm preview` — Preview production build
- `pnpm db:start` — Start PostgreSQL via Docker (only if using Postgres)
- `pnpm db:migrate` — Run database migrations (Postgres)
- `pnpm db:push` — Push the SQLite/Turso schema
- `pnpm db:generate` — Generate migration files
- `pnpm db:studio` — Open Drizzle Studio

## Project Structure

```
.
├── src/
│   ├── lib/
│   │   ├── server/
│   │   │   ├── auth/         # Authentication (Better Auth)
│   │   │   ├── db/           # Database connection and schema
│   │   │   ├── email/        # Email templates and adapter
│   │   │   ├── seed/         # First-run example content
│   │   │   └── storage/      # File storage adapter
│   │   ├── schemaTypes/      # Your content type definitions
│   │   ├── utils/            # Utility functions
│   │   └── aphex.client.ts   # The admin's browser config: schemas, plugins, sidebar
│   └── routes/
│       ├── (site)/            # The public site
│       └── admin/[...path]/   # The admin. Core draws it, and the sign-in pages, God Mode,
│                              # /api, /media and /mcp; don't edit these two files
├── aphex.config.ts            # CMS configuration
├── drizzle/                   # Database migrations
└── docker-compose.yml         # PostgreSQL setup
```

## Learn More

- [Aphex CMS](https://github.com/IcelandicIcecream/aphex)
- [SvelteKit](https://kit.svelte.dev)
- [Drizzle ORM](https://orm.drizzle.team)
- [Better Auth](https://better-auth.com)
