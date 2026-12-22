# Aphex Website Template

A page-builder website on Aphex CMS: the studio, a block-based content model, a
blog, search and a sitemap — all in one SvelteKit app. Modelled on Payload's
website template.

What's in the box:

**Content model** (`src/lib/schemaTypes/`)

- **`page`** — a hero and a stack of layout blocks, served at `/<slug>`. The page
  slugged `home` is the front page.
- **`post`** — a dated article: rich text with banner/code/media blocks inside it,
  categories, related posts. Served at `/posts/<slug>`.
- **`category`** — the one taxonomy.
- **`header`** / **`footer`** — singletons holding the site navigation.
- **`siteSettings`** — a singleton for the site name, description, logo and favicon.

**Layout blocks** (`src/lib/schemaTypes/objects/blocks.ts`, rendered from `src/lib/blocks/`)

| Block          | What it does                                             |
| -------------- | -------------------------------------------------------- |
| Call to action | A pitch and up to two buttons                            |
| Content        | One to four columns of rich text on a twelve-column grid |
| Media          | A full-width image with a caption                        |
| Archive        | A grid of posts, either queried or hand-picked           |

**Hero treatments** (`src/lib/heros/`) — `none`, `highImpact` (full-bleed image with
the copy centred on it), `mediumImpact` (copy then image), `lowImpact` (copy only).

**The front end**

- `/` and `/[slug]` — pages, assembled from blocks
- `/posts`, `/posts/page/2`, … — the archive, paginated, filterable by `?category=`
- `/posts/[slug]` — an article, with related posts
- `/search` — full-text search over posts and pages, backed by a real index
  (Postgres `tsvector`, SQLite FTS5), not a `LIKE` scan
- `/sitemap.xml` — built from the CMS at request time
- `/posts/rss.xml` — the newest twenty posts as RSS, linked from every page's `<head>`
- `/llms.txt` — the site's pages and newest posts in Markdown, for AI assistants
  ([llmstxt.org](https://llmstxt.org))
- **Redirects** — when a published page or post changes its slug, the old address
  301s to the new one; editors add their own under Redirects in the admin
  (`@aphexcms/plugin-redirects`, followed on a 404 by `src/lib/server/redirects.ts`)

**Example content**, created on first run: a small publication with real articles
and photographs, so every block, the archive, the navigation and the related-posts
strip all have something in them the moment you open the site. Re-run it any time
with `curl -X POST localhost:5173/api/seed`, or turn it off with `APHEX_SEED=false`.

Delete `src/lib/schemaTypes/`, `src/routes/(site)/` and `src/lib/server/seed/` once
your own model exists — nothing else depends on them.

**Built to be built by AI.** Connect Claude, ChatGPT or Cursor to `/mcp` (with an
API key from Settings, or by signing in through the app) and say "make my site". On
connecting, the AI is told how this site's pages work, and it reads the guides in
`src/lib/agent/` for the bigger jobs: planning and building the site, choosing
blocks, writing copy, writing posts. Everything it writes is a draft until you
publish it. Change those files when you change the schema; they're how an AI learns
what a good page looks like here.

**Which template?** This is the developer's page builder, the equivalent of Payload's
website template: the code is yours to change. For the bare skeleton, take
[`base`](https://github.com/IcelandicIcecream/aphex-base) (`pnpm create aphex my-app`).

### A few things worth knowing

- **Pages are one level.** `/[slug]` serves one path segment, so a slug like
  `services/plumbing` saves but 404s. Nested pages are planned in core.
- **Renamed pages keep their old address.** The redirects plugin records each published
  page or post's old path and 301s it to the new one; editors add their own under
  Redirects. `src/lib/server/redirects.ts` follows them, only on a 404.
- **Links don't hold pages back.** Links to pages and posts are weak references, so
  two pages that link to each other can both go live, in either order. A link to a
  page that isn't live yet shows as plain text until it is.
- **Reserved field names.** `type` and `publishedAt` are document columns, so a
  schema can't declare them. That's why the hero's variant picker is `variant` and
  a link's is `linkType`. See `AGENTS.md`.
- **Conditional fields.** Any field can declare `hidden: ({ siblingData }) => boolean`
  to hide itself when it doesn't apply — the equivalent of Payload's
  `admin.condition`. `src/lib/schemaTypes/fields/link.ts` is the worked example: a
  link shows either its "internal" or its "custom URL" field, never both. Reach for
  `siblingData` rather than `documentData`, or every row of an array follows the
  first row's value. Note that hidden fields skip validation too, so keep real
  invariants in `validation` as well — the API is reachable without the admin.
  (`dependsOn` is a different thing: it varies a field's _options_, not its
  visibility.)
- **Stega and preview.** In the visual editor every string carries invisible
  click-to-edit markers. Values used as _logic_ — a hero's `variant`, a block's
  `_type`, a URL — must be cleaned first or they match nothing. See
  `src/lib/utils/stega.ts`.
- **Category filtering scans a bounded window.** There's no operator for "this
  array contains a reference to X", so it happens in memory above the database
  query. Fine at starter scale; `src/lib/server/posts.ts` explains what to do
  instead when it isn't.

> This directory is mirrored to [**IcelandicIcecream/aphex-website**](https://github.com/IcelandicIcecream/aphex-website), so you can clone it directly as a standalone project:
>
> ```bash
> git clone https://github.com/IcelandicIcecream/aphex-website my-app
> cd my-app && pnpm install
> ```
>
> Or scaffold via the CLI: `pnpm create aphex my-site --template website`.

## Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/IcelandicIcecream/aphex-website)

Railway, in two flavours — both with nothing to fill in:

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/aphex-website-sqlite-volume?referralCode=69MmTt&utm_medium=integration&utm_source=template&utm_campaign=generic) **SQLite + volume** — one service, one volume
for the database and the uploads.

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/aphex-website-postgres-s3?referralCode=69MmTt&utm_medium=integration&utm_source=template&utm_campaign=generic) **Postgres + object storage** — three services,
scales past one replica.

Each reads a config file in this repository — `render.yaml`, `railway.json` — and
builds the bundled `Dockerfile`, so there is nothing to wire together.

**The buttons deploy this template, not your copy of it** — they build
`IcelandicIcecream/aphex-website`, so a project you scaffolded and then changed is
not what goes live, and the deployed service keeps redeploying whenever this
template is updated.

On Railway that's fixable without starting over: build your version locally, push
it to GitHub, then point **app service → Settings → Source** at your repository.
The database, uploads and domain stay where they are — only the code changes
hands. Do it before you put content you care about in there.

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
│   │   ├── blocks/           # One component per layout block + RenderBlocks
│   │   ├── heros/            # The four hero treatments + RenderHero
│   │   ├── components/       # Header, Footer, Card, RichText, CMSLink, …
│   │   ├── schemaTypes/      # Content model — start here
│   │   │   ├── fields/       # Reusable field builders (link, hero)
│   │   │   └── objects/      # The layout blocks
│   │   ├── server/
│   │   │   ├── auth/         # Authentication (Better Auth)
│   │   │   ├── db/           # Database connection and schema
│   │   │   ├── email/        # Email templates and adapter
│   │   │   ├── seed/         # First-run example content
│   │   │   ├── page.ts       # The shared page loader
│   │   │   ├── posts.ts      # The shared post query
│   │   │   └── references.ts # Expanding document references for the front end
│   │   ├── agent/            # What an AI connected at /mcp is told: instructions, guides, prompts
│   │   ├── utils/            # link resolution, stega cleaning, dates
│   │   └── aphex.client.ts   # The admin's browser config: schemas, plugins, sidebar
│   └── routes/
│       ├── (site)/           # The public site
│       ├── admin/[...path]/  # The admin. Core draws it, and the sign-in pages, God Mode,
│       │                     # /api, /media and /mcp; don't edit these two files
│       ├── api/seed/         # POST /api/seed: load the example content again
│       └── sitemap.xml/       # Generated from the CMS
├── aphex.config.ts            # CMS configuration
├── drizzle/                   # Database migrations
└── docker-compose.yml         # PostgreSQL setup
```

## Learn More

- [Aphex CMS](https://github.com/IcelandicIcecream/aphex)
- [SvelteKit](https://kit.svelte.dev)
- [Drizzle ORM](https://orm.drizzle.team)
- [Better Auth](https://better-auth.com)
