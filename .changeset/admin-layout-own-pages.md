---
'@aphexcms/cms-core': minor
'create-aphex': minor
---

The admin is a layout, so pages of your own under `/admin` get the sidebar.

`src/routes/admin` is now `+layout.server.ts` (`createAdminLoad()`), `+layout.svelte` (`<AphexStudio {data} config={aphexClient}>{@render children()}</AphexStudio>`) and an empty `[...path]/+page.svelte`. A page you add next to them, such as `src/routes/admin/sessions/+page.svelte`, is drawn inside the admin with the sidebar and the signed-in check. No plugin tool or API route is needed for it.

Pages under `src/routes/admin/god-mode` are God Mode pages: God Mode's header and tabs, and only super admins reach them (the auth hook sends everyone else to `/admin` before any load runs). Their tabs come from `godMode.tabs` in `aphex.client.ts`, after core's General, Organizations and Users.

`pnpm create aphex` writes the new shape. The upgrade moves an app's own admin pages into `src/routes/admin`, and God Mode's into `src/routes/admin/god-mode`, rewriting their relative imports. An app with the first 12 previews' `[...path]/+page.server.ts` and `+page.svelte` gets the layout in their place.
