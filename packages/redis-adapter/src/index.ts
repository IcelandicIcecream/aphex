// A Redis-backed `CacheAdapter`, for running Aphex on more than one instance.
//
// With the in-memory cache, each instance has its own: a publish handled by one clears
// only that one's copy, and the others keep serving what was live before. Rate limits
// count per instance too. Pointing every instance at one Redis makes both shared: the
// published-read cache, role and organization lookups, the API's rate limits and
// better-auth's sign-in limits.
//
// It's a cache, so Redis being slow or down never fails a request: a read misses, a
// write is skipped, and each instance's rate limits count on their own until it's
// back. Invalidations that couldn't reach it are bounded by the entries' TTL.

import { Redis, type RedisOptions } from 'ioredis';
import { parse, stringify } from 'devalue';
import type { CacheAdapter } from '@aphexcms/cms-core/server';

export interface RedisCacheOptions {
	/** `redis://` or `rediss://` (TLS) URL. Ignored when `client` is given. */
	url?: string;
	/**
	 * A client you made yourself (Sentinel, custom TLS). You keep owning it:
	 * `disconnect()` leaves it open.
	 */
	client?: Redis;
	/** Options for the client made from `url`. */
	redis?: RedisOptions;
	/**
	 * Put in front of every key, so several apps (or staging and production) can
	 * share one Redis, and `flush()` clears only this app's keys. Default `aphex:`.
	 */
	prefix?: string;
	/**
	 * Seconds an entry lives when the caller gives no TTL. Default 600. Entries are
	 * cleared on publish anyway; this bounds how long one could outlive a missed
	 * invalidation (Redis unreachable at that moment). `0` keeps them until cleared.
	 */
	defaultTTL?: number;
	/** Milliseconds a command may take before it counts as failed. Default 500. */
	commandTimeout?: number;
}

/** Counts one hit and starts the key's expiry on the first, in one step. */
const INCREMENT = `local count = redis.call('INCR', KEYS[1])
if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
return count`;

/** Keys are deleted in batches this size while clearing a prefix. */
const BATCH = 500;

/** `*`, `?`, `[`, `]` and `\` are pattern characters in SCAN's MATCH; keys can hold them. */
function escapePattern(value: string): string {
	return value.replace(/[*?[\]\\]/g, '\\$&');
}

export class RedisCacheAdapter implements CacheAdapter {
	readonly name = 'redis';

	private readonly client: Redis;
	private readonly ownsClient: boolean;
	private readonly prefix: string;
	private readonly defaultTTL: number;
	private lastWarning = 0;

	constructor(options: RedisCacheOptions = {}) {
		this.prefix = options.prefix ?? 'aphex:';
		this.defaultTTL = options.defaultTTL ?? 600;
		if (options.client) {
			this.client = options.client;
			this.ownsClient = false;
		} else {
			if (!options.url) {
				throw new Error(
					'RedisCacheAdapter needs a `url` (or a `client`), e.g. process.env.REDIS_URL.'
				);
			}
			this.client = new Redis(options.url, {
				// Connects on the first command, so importing the config (a build, type
				// generation) opens no connection.
				lazyConnect: true,
				commandTimeout: options.commandTimeout ?? 500,
				// A cache that's down should miss at once, not hold the request while
				// ioredis retries.
				maxRetriesPerRequest: 1,
				...options.redis
			});
			this.ownsClient = true;
		}
		// Without a listener ioredis reports every failed reconnect as an unhandled error.
		this.client.on('error', (error) => this.warn('Redis connection error', error));
	}

	/**
	 * Known to be disconnected: ioredis is retrying (or gave up). Calls skip Redis
	 * then, instead of each waiting out `commandTimeout`, so an outage costs requests
	 * nothing. A first connection ('connecting') is still waited for.
	 */
	private get unavailable(): boolean {
		const status = this.client.status;
		return status === 'reconnecting' || status === 'close' || status === 'end';
	}

	async get<T>(key: string): Promise<T | null> {
		if (this.unavailable) return null;
		let raw: string | null;
		try {
			raw = await this.client.get(this.prefix + key);
		} catch (error) {
			this.warn('Redis read failed, treating it as a miss', error);
			return null;
		}
		if (raw === null) return null;
		try {
			return parse(raw) as T;
		} catch {
			// Written by something else, or a format from another version: drop it.
			await this.delete(key);
			return null;
		}
	}

	async set<T>(key: string, value: T, ttl?: number): Promise<void> {
		let encoded: string;
		try {
			// devalue, not JSON: a document's `_meta.createdAt` is a Date, and must come
			// back as one, the way the in-memory cache returns it.
			encoded = stringify(value);
		} catch (error) {
			// A value devalue can't write (a class instance): not cached, still served.
			this.warn('A value could not be cached', error);
			return;
		}
		const seconds = ttl ?? this.defaultTTL;
		if (this.unavailable) return;
		try {
			if (seconds > 0) await this.client.set(this.prefix + key, encoded, 'EX', Math.ceil(seconds));
			else await this.client.set(this.prefix + key, encoded);
		} catch (error) {
			this.warn('Redis write failed, not cached', error);
		}
	}

	async delete(key: string): Promise<void> {
		if (this.unavailable) return;
		try {
			await this.client.unlink(this.prefix + key);
		} catch (error) {
			this.warn(`Redis delete failed; "${key}" expires with its TTL`, error);
		}
	}

	/** SCAN, never KEYS: clearing a prefix doesn't block Redis however many keys it holds. */
	async invalidateByPrefix(prefix: string): Promise<void> {
		if (this.unavailable) {
			this.warn(`Redis is unreachable; "${prefix}…" expires with its TTL`, null);
			return;
		}
		try {
			await this.unlinkMatching(`${escapePattern(this.prefix + prefix)}*`);
		} catch (error) {
			this.warn(`Redis invalidation failed; "${prefix}…" expires with its TTL`, error);
		}
	}

	/** This app's keys only (those under `prefix`), never the whole database. */
	async flush(): Promise<void> {
		await this.invalidateByPrefix('');
	}

	/** Atomic across instances. Throws when Redis can't answer, so callers fall back. */
	async increment(key: string, ttl: number): Promise<number> {
		if (this.unavailable) throw new Error('Redis is unreachable');
		const count = await this.client.eval(
			INCREMENT,
			1,
			this.prefix + key,
			Math.max(1, Math.ceil(ttl))
		);
		return Number(count);
	}

	async connect(): Promise<void> {
		if (this.client.status === 'wait') await this.client.connect();
	}

	async disconnect(): Promise<void> {
		if (this.ownsClient && this.client.status !== 'end') await this.client.quit();
	}

	async isHealthy(): Promise<boolean> {
		try {
			return (await this.client.ping()) === 'PONG';
		} catch {
			return false;
		}
	}

	private async unlinkMatching(pattern: string): Promise<void> {
		let cursor = '0';
		do {
			const [next, keys] = await this.client.scan(cursor, 'MATCH', pattern, 'COUNT', BATCH);
			cursor = next;
			if (keys.length > 0) await this.client.unlink(...keys);
		} while (cursor !== '0');
	}

	/** At most once a minute: an outage shouldn't log a line per request, nor go quiet for good. */
	private warn(message: string, error: unknown): void {
		const now = Date.now();
		if (now - this.lastWarning < 60_000) return;
		this.lastWarning = now;
		console.warn(`[aphex:redis] ${message}. (Logged at most once a minute.)`, error);
	}
}
