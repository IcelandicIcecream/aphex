/**
 * RedisCacheAdapter against a real Redis. Set REDIS_URL to run (CI runs a Redis
 * service for this); without it the suite is skipped.
 *
 *   docker run --rm -p 6379:6379 redis:7-alpine
 *   REDIS_URL=redis://localhost:6379 pnpm -F @aphexcms/redis-adapter test
 */
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { Redis } from 'ioredis';
import { DocumentCache } from '@aphexcms/cms-core/server';
import { RedisCacheAdapter } from '../src/index';

const url = process.env.REDIS_URL;
// One prefix per run, so a shared Redis (or a rerun) never sees another run's keys.
const run = `test-${process.pid}-${Date.now()}:`;

describe.skipIf(!url)('RedisCacheAdapter', () => {
	const opened: RedisCacheAdapter[] = [];
	const adapter = (
		prefix = run,
		options: Partial<ConstructorParameters<typeof RedisCacheAdapter>[0]> = {}
	) => {
		const made = new RedisCacheAdapter({ url, prefix, ...options });
		opened.push(made);
		return made;
	};
	const raw = new Redis(url!);

	beforeEach(async () => {
		await adapter().flush();
	});

	afterAll(async () => {
		for (const made of opened) await made.flush().catch(() => {});
		for (const made of opened) await made.disconnect();
		await raw.quit();
	});

	it('round-trips values, Dates included, as the in-memory cache returns them', async () => {
		const cache = adapter();
		const doc = {
			id: 'd1',
			title: 'Hello',
			_meta: { createdAt: new Date('2026-11-29T10:00:00Z') },
			tags: ['a']
		};
		await cache.set('doc:org:d1', doc);
		const back = await cache.get<typeof doc>('doc:org:d1');
		expect(back).toEqual(doc);
		expect(back!._meta.createdAt).toBeInstanceOf(Date);
		expect(await cache.get('missing')).toBeNull();
	});

	it('is shared: what one instance writes, another reads and clears', async () => {
		const a = adapter();
		const b = adapter();
		await a.set('k', 1);
		expect(await b.get('k')).toBe(1);
		await b.delete('k');
		expect(await a.get('k')).toBeNull();
	});

	it('gives entries the default TTL, or the one asked for, or none with 0', async () => {
		await adapter(run, { defaultTTL: 600 }).set('default', 1);
		await adapter().set('short', 1, 5);
		await adapter(run, { defaultTTL: 0 }).set('forever', 1);
		const ttl = (key: string) => raw.ttl(run + key);
		expect(await ttl('default')).toBeGreaterThan(590);
		expect(await ttl('short')).toBeLessThanOrEqual(5);
		expect(await ttl('forever')).toBe(-1);
	});

	it('clears a prefix exactly, though query keys hold pattern characters', async () => {
		const cache = adapter();
		await cache.set('query:o1:page:{"where":{"slug":"[a]*"}}', 1);
		await cache.set('query:o1:page:{"limit":10}', 2);
		await cache.set('query:o1:pages:{"limit":10}', 3);
		await cache.set('query:o1:pa*:x', 4);
		await cache.invalidateByPrefix('query:o1:page:');
		expect(await cache.get('query:o1:page:{"where":{"slug":"[a]*"}}')).toBeNull();
		expect(await cache.get('query:o1:page:{"limit":10}')).toBeNull();
		expect(await cache.get('query:o1:pages:{"limit":10}')).toBe(3);
		// `*` in the prefix is literal, not a wildcard.
		await cache.invalidateByPrefix('query:o1:pa*');
		expect(await cache.get('query:o1:pages:{"limit":10}')).toBe(3);
		expect(await cache.get('query:o1:pa*:x')).toBeNull();
	});

	it('flushes only its own prefix, never the rest of Redis', async () => {
		const mine = adapter();
		const theirs = adapter(`${run}other:`);
		await raw.set(`outside-${run}`, 'kept');
		await mine.set('a', 1);
		await theirs.set('b', 2);
		await mine.flush();
		expect(await mine.get('a')).toBeNull();
		expect(await raw.get(`outside-${run}`)).toBe('kept');
		await raw.del(`outside-${run}`);
	});

	it('counts atomically across instances, with the expiry set on the first hit', async () => {
		const a = adapter();
		const b = adapter();
		const counts = await Promise.all(
			Array.from({ length: 40 }, (_, i) => (i % 2 ? a : b).increment('ratelimit:x', 30))
		);
		expect(counts.sort((x, y) => x - y)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
		const ttl = await raw.ttl(`${run}ratelimit:x`);
		expect(ttl).toBeGreaterThan(0);
		expect(ttl).toBeLessThanOrEqual(30);
	});

	it('works under core’s DocumentCache: a collection invalidation reaches every instance', async () => {
		const a = new DocumentCache(adapter());
		const b = new DocumentCache(adapter());
		await a.setQuery('org', 'page', { limit: 10 }, { docs: [1] });
		await a.setDocument('org', 'p1', { id: 'p1' });
		expect(await b.getQuery('org', 'page', { limit: 10 })).toEqual({ docs: [1] });
		await b.invalidateCollection('org', 'page');
		await b.invalidateDocument('org', 'p1');
		expect(await a.getQuery('org', 'page', { limit: 10 })).toBeNull();
		expect(await a.getDocument('org', 'p1')).toBeNull();
	});

	it('reports healthy', async () => {
		expect(await adapter().isHealthy()).toBe(true);
	});
});

describe('RedisCacheAdapter when Redis is down', () => {
	// Nothing listens on port 1: every command fails fast.
	const down = new RedisCacheAdapter({
		url: 'redis://127.0.0.1:1',
		commandTimeout: 200,
		redis: { retryStrategy: () => null }
	});

	afterAll(async () => {
		await down.disconnect().catch(() => {});
	});

	it('misses, skips writes and invalidations, and never throws from them', async () => {
		await expect(down.get('k')).resolves.toBeNull();
		await expect(down.set('k', 1)).resolves.toBeUndefined();
		await expect(down.delete('k')).resolves.toBeUndefined();
		await expect(down.invalidateByPrefix('k')).resolves.toBeUndefined();
		expect(await down.isHealthy()).toBe(false);
	});

	it('throws from increment, so rate limits fall back to counting per instance', async () => {
		await expect(down.increment('k', 10)).rejects.toThrow();
	});

	it('needs a url or a client', () => {
		expect(() => new RedisCacheAdapter({})).toThrow(/needs a `url`/);
	});
});
