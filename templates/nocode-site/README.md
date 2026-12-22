# Aphex No-Code Site

A website you run and edit without writing code: a page builder, a blog, forms and the
admin, in one container. Sign in, pick how to start, then build pages from sections and
publish. The WordPress idea, on Aphex.

**Which template?** This one is for running a site. To build one in code, start from
[`website`](../website) (a Payload-style page builder you change freely) or
[`base`](../base) (the skeleton).

## Run it

```sh
cp .env.example .env    # set AUTH_SECRET: openssl rand -base64 48
docker compose up -d --build
```

Open http://localhost:3000. Without Compose:

```sh
docker build -t my-site .
docker run -p 3000:3000 -v site-data:/data \
  -e AUTH_SECRET="$(openssl rand -base64 48)" -e AUTH_URL=http://localhost:3000 my-site
```

On Render, Railway, Fly, Coolify or DigitalOcean the public address is read from the
platform, so only `AUTH_SECRET` is needed. Set `AUTH_URL` once you add your own domain.

## The first run

1. The first account made owns the site. On a public server, say who that may be first:
   `APHEX_BOOTSTRAP_EMAIL=you@example.com`, or `APHEX_BOOTSTRAP_CLAIM_CODE=true` for a
   code printed in the log.
2. **Start from…** asks for the site's name, a starting point (**A simple site**: Home,
   About and Contact, or **Blank**) and a design. The pages are made and published.
3. Until then, visitors see "Coming soon".

After that, everything is in the admin at `/admin`: pages, posts, forms, Site settings
(contact details, menu, footer), Design, and Redirects. Signed in, every page has an
"Edit this page" link. Others join by invitation (Settings → Members); email needs
`RESEND_API_KEY` (see `.env.example`).

One site, one organization: no one can create a second (`allowOrganizationCreation: false`
in `aphex.config.ts`).

## What a site has

- **Sections:** heroes, text, media and text, features, steps, gallery, embed,
  testimonials, stats, logos, team, pricing, price lists, call to action, FAQ, contact,
  forms, posts. And **Custom section**: a twelve-column grid to place headings, text,
  photos, buttons and shapes anywhere, for a layout no section has.
- **Designs:** a set of looks (type, colour, spacing), switched under Design; per-page CSS
  for the rest.
- **A blog** at `/blog` (its address is a setting), with categories and RSS at
  `/blog/rss.xml`.
- **Redirects:** a page or post that changes address keeps its old one as a 301; add your
  own for a site you're moving from.
- **For search and AI:** a sitemap, `llms.txt`, SEO fields on every page, and an MCP
  server at `/mcp` so Claude or ChatGPT can work on the content (API key from Settings, or
  `AUTH_OAUTH=true` to connect by signing in).
- The footer says "Made with Aphex CMS"; switch it off in Site settings → Footer.

## Data, backups and updates

Everything the site keeps is under `/data`: the SQLite database (`site.db`) and the
uploads. Back up that volume. For a managed database or a bucket instead, set
`DATABASE_URL` (Postgres) or the `S3_*` variables.

To update, rebuild or pull the new image and restart. Content stays on the volume, and the
database brings itself up to date as the server starts: there's no migration step.
`/healthz` answers when the server and database are up.

## Make it yours

Sections, designs and plugins are code, compiled into the image. To change them, fork
this, change it and build your own image:

- **A section:** a schema in `src/lib/schemaTypes/blocks`, its component in
  `src/lib/themes/base/blocks`, registered in `src/lib/themes/registry.ts`.
- **A design:** `src/lib/themes/catalog.ts`.
- **A content type or plugin:** a schema in `src/lib/schemaTypes`, or the package listed
  in `src/lib/plugins.ts`.

Run `pnpm generate:types` after changing a schema. Keep changes to an existing section
backward compatible (add fields, don't rename them): pages already saved still use the old
shape.

While developing: `pnpm install && pnpm dev` (http://localhost:5173, so set `AUTH_URL` to
that), `pnpm mail` for an inbox at http://localhost:8025, and `pnpm test`.
