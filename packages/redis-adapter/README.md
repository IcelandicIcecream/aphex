# @aphexcms/redis-adapter

A Redis `CacheAdapter` for Aphex CMS, for running more than one instance.

With the in-memory cache each instance has its own: a publish clears only the copy on the instance that handled it, and rate limits count per instance. Point every instance at one Redis and both are shared: the published-read cache, role and organization lookups, the API and MCP rate limits, password reset limits and Better Auth's sign-in limits.

```bash
pnpm add @aphexcms/redis-adapter
```

```ts
// aphex.config.ts
import { RedisCacheAdapter } from '@aphexcms/redis-adapter';

export default createCMSConfig({
	// ...
	cache: new RedisCacheAdapter({ url: env.REDIS_URL })
});
```

Options, and what happens when Redis is down (nothing fails; each instance counts on its own until it's back): [Configuration → Redis](https://docs.getaphex.com/configuration#redis).

## Tests

```bash
docker run --rm -p 6379:6379 redis:7-alpine
REDIS_URL=redis://localhost:6379 pnpm -F @aphexcms/redis-adapter test
```

Without `REDIS_URL` the Redis tests are skipped.
