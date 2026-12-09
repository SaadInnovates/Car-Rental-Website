// Read-through cache behind one interface: Redis when REDIS_URL is set (shared by all instances),
// otherwise process memory. The cache is an optimisation only: if Redis is slow or down every
// call falls through to the database, so requests keep working. The one cost beyond speed: an
// invalidation attempted during the outage is lost, so an entry cached before it can be served
// stale after Redis recovers, until its TTL ends (at most 10 minutes).
//
// Invalidation uses versioned tags. A cached value's key embeds the current version of each tag it
// depends on; invalidate(tag) bumps the version, so every value that used the old one is skipped
// (and expires on its own TTL). One INCR clears a whole group, e.g. every search-results page.
import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

// Bump when the shape of cached values changes, so a deploy never reads the previous release's entries.
const SCHEMA = 1;
const PREFIX = `ai:c${SCHEMA}:`;
const TAG_TTL_SECONDS = 30 * 24 * 3600;

export function memoryDriver({ maxEntries = 5000 } = {}) {
  const store = new Map(); // key -> { value, expires }; Map order = insertion order, used for eviction

  const live = (key) => {
    const hit = store.get(key);
    if (!hit) return undefined;
    if (hit.expires <= Date.now()) {
      store.delete(key);
      return undefined;
    }
    return hit;
  };

  return {
    name: "memory",
    async get(key) {
      return live(key)?.value;
    },
    async set(key, value, ttl) {
      store.delete(key);
      store.set(key, { value: JSON.stringify(value), expires: Date.now() + ttl * 1000 });
      while (store.size > maxEntries) store.delete(store.keys().next().value);
    },
    async del(keys) {
      keys.forEach((k) => store.delete(k));
    },
    async versions(tags) {
      return tags.map((t) => Number(live(t)?.value ?? 0));
    },
    async bump(tags) {
      for (const t of tags) {
        const n = Number(live(t)?.value ?? 0) + 1;
        store.set(t, { value: String(n), expires: Date.now() + TAG_TTL_SECONDS * 1000 });
      }
    },
    async clear() {
      store.clear();
    },
    async close() {},
  };
}

export function redisDriver(url, options = {}) {
  const redis = new Redis(url, {
    maxRetriesPerRequest: 1,
    connectionName: "autoinnovates-api",
    ...options,
  });
  // A hung Redis must not stall requests: once connected, any command slower than 500 ms fails and
  // the caller falls back to the database. Not set before "ready", so commands queued while the
  // connection opens at boot (e.g. the rate limiter loading its script) aren't timed out by a slow
  // startup. ioredis reads this option on every command.
  redis.once("ready", () => {
    redis.options.commandTimeout ??= 500;
  });
  redis.on("error", (err) => warn(err, "redis error"));

  return {
    name: "redis",
    client: redis,
    get: (key) => redis.get(key),
    set: (key, value, ttl) => redis.set(key, JSON.stringify(value), "EX", ttl),
    del: (keys) => (keys.length ? redis.del(...keys) : 0),
    async versions(tags) {
      return (await redis.mget(...tags)).map((v) => Number(v ?? 0));
    },
    async bump(tags) {
      const multi = redis.multi();
      tags.forEach((t) => multi.incr(t).expire(t, TAG_TTL_SECONDS));
      await multi.exec();
    },
    async clear() {
      let cursor = "0";
      do {
        const [next, keys] = await redis.scan(cursor, "MATCH", `${PREFIX}*`, "COUNT", 500);
        if (keys.length) await redis.del(...keys);
        cursor = next;
      } while (cursor !== "0");
    },
    close: () => redis.quit().catch(() => redis.disconnect()),
  };
}

// Don't flood the logs while Redis is down: at most one warning per 30 s.
let lastWarn = 0;
function warn(err, msg) {
  if (Date.now() - lastWarn < 30_000) return;
  lastWarn = Date.now();
  logger.warn({ err }, msg);
}

const k = (key) => PREFIX + key;
const tagKey = (tag) => `${PREFIX}tag:${tag}`;

async function safe(fn, fallback) {
  try {
    return await fn();
  } catch (err) {
    warn(err, "cache unavailable, using the database");
    return fallback;
  }
}

export function createCache(driver) {
  const inflight = new Map(); // key -> promise: concurrent misses in one process share one DB query
  return {
    driver: driver.name,
    /** The shared Redis connection (rate limiting reuses it), or undefined in memory mode. */
    redis: driver.client,

    async get(key) {
      const raw = await safe(() => driver.get(k(key)), null);
      return raw == null ? undefined : JSON.parse(raw);
    },

    set: (key, value, ttlSeconds) => safe(() => driver.set(k(key), value, ttlSeconds)),

    del: (...keys) => safe(() => driver.del(keys.map(k))),

    /**
     * Returns the cached value for `key`, or computes it with `fn`, caches it for `ttl` seconds
     * and returns it. With `tags`, the entry is dropped as soon as any tag is invalidated.
     * `undefined` and `null` results are not cached.
     */
    async wrap(key, ttl, fn, { tags = [] } = {}) {
      let full = key;
      if (tags.length) {
        const versions = await safe(() => driver.versions(tags.map(tagKey)), null);
        if (!versions) return fn(); // can't tell which version is current: don't risk a stale read
        full = `${key}|${tags.map((t, i) => `${t}@${versions[i]}`).join(",")}`;
      }

      const hit = await this.get(full);
      if (hit !== undefined) return hit;

      if (inflight.has(full)) return inflight.get(full);
      const p = (async () => {
        try {
          const value = await fn();
          if (value != null) await this.set(full, value, ttl);
          return value;
        } finally {
          inflight.delete(full);
        }
      })();
      inflight.set(full, p);
      return p;
    },

    /** Drops every entry cached under any of these tags. */
    invalidate: (...tags) => safe(() => driver.bump([...new Set(tags.filter(Boolean))].map(tagKey))),

    /** Tests only: empties this app's cache. */
    clear: () => safe(() => driver.clear()),

    close: () => driver.close(),
  };
}

export const cache = createCache(env.REDIS_URL ? redisDriver(env.REDIS_URL) : memoryDriver());

/** Cache tag names, in one place so writers and readers can't drift apart. */
export const tags = {
  /** Anything that lists or aggregates many cars: search pages, filter options. */
  carList: "cars",
  /** One car's public details, images, availability and reviews. */
  car: (id) => `car:${id}`,
  /** The auth lookup for one user. */
  user: (id) => `user:${id}`,
  /** One host's dashboard numbers. */
  host: (id) => `host:${id}`,
};

/** Stable cache key for a query object: same filters in any order → same key. */
export const keyOf = (obj) =>
  JSON.stringify(
    Object.keys(obj)
      .filter((k) => obj[k] !== undefined && obj[k] !== "")
      .sort()
      .map((k) => [k, obj[k]]),
  );
