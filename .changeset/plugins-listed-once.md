---
'@aphexcms/cms-core': minor
'create-aphex': minor
---

Schemas and plugins are listed once, in `src/lib/aphex.client.ts`. `createCMSConfig({ client: aphexClient, … })` reads them from there, so the engine and the admin can't run different plugins. The admin needs them in the browser, where `aphex.config.ts` can't go, and the server can load the client file. `schemaTypes` and `plugins` in the config still work, and win when given; when they differ from the client file's, the server warns, and in dev the admin says which plugins only one side runs.

`pluginSettings` in `aphex.config.ts` sets plugin settings for the whole deployment, such as a key every organization shares, read from the environment on the server. An organization's own saved value wins, and a secret set this way shows as set on the plugin's settings page, never as its value. Plugin options in `aphex.client.ts` load in the browser, so keys belong here or in the plugin's settings.

Type generation finds the plugins in `aphex.client.ts` when there's no `src/lib/plugins.ts`, resolving its `$lib` imports, and the dev server reloads the engine when `aphex.client.ts` changes. `create-aphex` writes the config with `client: aphexClient` and a `plugins: []` in the client file. Upgrading an app, it replaces the config's `schemaTypes` and `plugins` with `client: aphexClient` when both files import the same lists (`./src/lib/…`, `$lib/…` and `#lib/…` count as one file), and otherwise says what to change, including moving any `env` value in a plugin's options to `pluginSettings`.
