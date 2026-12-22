---
'@aphexcms/cms-core': patch
'@aphexcms/auth': patch
---

Inline array item types (`of: [{ type: 'object', fields, fieldsets }]`) take `fieldsets` too, checked at boot like the rest.

`@aphexcms/auth` depends on `@better-auth/core` itself, on the same line as `better-auth`, so its better-auth plugins all resolve to one core. Without it a fresh install could mix two, and signing in failed with "does not provide an export named 'getIp'".
