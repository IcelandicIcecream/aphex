---
'@aphexcms/redis-adapter': minor
'@aphexcms/cms-core': minor
'@aphexcms/auth': minor
---

`@aphexcms/redis-adapter`: a Redis `CacheAdapter` for running more than one instance. With `cache: new RedisCacheAdapter({ url: env.REDIS_URL })`, every instance shares the published-read cache (a publish on one clears it for all) and the rate limits. Keys sit under a prefix (`aphex:`), and `flush()` clears only those. Values keep their `Date`s. When Redis is down, nothing fails: reads miss, writes are skipped, rate limits count per instance, and it reconnects by itself without slowing requests meanwhile.

Rate limits count in the cache when it can count: `CacheAdapter` gains an optional `increment(key, ttl)`, and core's API, MCP and password reset limits and Better Auth's sign-in limits use it (sessions stay in the database). `InMemoryCacheAdapter` implements it, so a single instance behaves as before.
