---
'@aphexcms/cms-core': minor
'@aphexcms/auth': minor
'@aphexcms/postgresql-adapter': minor
'@aphexcms/sqlite-adapter': minor
---

God Mode can help someone with their account: sign out everywhere, secure a hacked account (password, sessions, API keys and connected apps cancelled, reset link emailed), send a reset link, turn off two-factor, move the account to a new address, and block or unblock it. Each action emails the account's owner and is logged with who did it.

A block is two new columns on `cms_user_profiles` (`blocked_at`, `blocked_reason`). Postgres apps: run `pnpm db:generate` and apply the migration. SQLite adds them on boot.
