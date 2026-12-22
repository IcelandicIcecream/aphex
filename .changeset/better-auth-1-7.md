---
'@aphexcms/auth': minor
'@aphexcms/cms-core': patch
'create-aphex': patch
---

Better Auth 1.7. `@aphexcms/auth` uses `better-auth`, `@better-auth/api-key`, `@better-auth/core`, `@better-auth/drizzle-adapter` and `@better-auth/oauth-provider` at `~1.7.29`, and the starter templates and the upgrade install the same line.

- **Postgres needs a migration.** The OAuth provider adds three tables (`oauth_resource`, `oauth_client_resource`, `oauth_client_assertion`) and columns to the other four. Run `pnpm db:generate` and apply it. It only adds; nothing is dropped. SQLite adds them on start. The base and website templates' migrations had never had the OAuth tables, and now do.
- **Connected apps keep working.** The MCP server's addresses are declared as 1.7's OAuth resources, and every client may use them as before, so apps connected under 1.6 need no new link. A token is now issued only for the address the user authorized (RFC 8707), and registering a client answers 201.
- **Two-factor `enable`** on `AdminAuthClient` answers in Aphex's own terms, `{ totpURI?, backupCodes? }`, with no `totpURI` when codes go by email. The adapter translates better-auth's answer, so a custom auth client returns the same shape.
- A cache adapter that can `increment` makes rate limits atomic across instances.
