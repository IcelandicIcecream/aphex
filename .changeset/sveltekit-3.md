---
'@aphexcms/cms-core': minor
'@aphexcms/visual-editing': minor
'create-aphex': minor
---

SvelteKit 3 support. Core runs on SvelteKit 2.53 or newer (the first to take Vite 8, which the admin already needed), or 3: the admin's navigations use whichever `goto` options the app's Kit reads. Kit 3 throws on `keepFocus` and `noScroll` in dev and ignores them in production, so on Kit 3 opening a list, a tab or a document did nothing. On Kit 3, core's `$app/environment` import logs one deprecation warning in dev; it stays because Kit 2 before 2.63 has no `$app/env`.

`create-aphex` adds Aphex to a Kit 3 app instead of refusing it: `src/env.ts` declares the variables (each may be unset, so `vite build` needs no secrets), `aphex.config.ts` imports them from `$app/env/private`, the admin's files import with `#lib` (or relative paths when the app has no `#lib`), and `aphex.config.ts` joins the tsconfig's `include`. A Kit 2 older than 2.53 is offered the Kit upgrade. A root layout that only sets a favicon no longer counts as wrapping the admin.
