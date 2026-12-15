// NEXT TICKET — OpenNext config for the own Cloudflare account.
// KV holds the ISR page cache, so the free plan is enough (no R2, no D1).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import type {
  CacheEntryType,
  CacheValue,
  IncrementalCache,
  WithLastModified,
} from "@opennextjs/aws/types/overrides.js";

/**
 * Fetch cache in the Cloudflare Cache API, not in KV.
 *
 * Each different TMDB reply used to be one KV write, and the free KV plan
 * allows only 1,000 writes a day. Fetch entries now sit in the per-location
 * edge cache: free, no daily write cap, and the key is the same across
 * deploys, so a deploy does not empty it. Page entries still go to KV, so
 * every location gets the built HTML.
 */
const FETCH_CACHE = "next-fetch-cache";
const DEFAULT_TTL = 60 * 60 * 6;
const MAX_TTL = 60 * 60 * 24 * 30;
/** Next fetch keys are a SHA-256 hex digest; page keys start with "/". */
const FETCH_KEY = /^[0-9a-f]{64}$/;

function ttlOf(value: { revalidate?: number | false }): number {
  const r = value.revalidate;
  return typeof r === "number" && r > 0 ? Math.min(r, MAX_TTL) : DEFAULT_TTL;
}

class EdgeFetchCache implements IncrementalCache {
  name = "cf-edge-fetch-cache";

  constructor(private readonly pages: IncrementalCache) {}

  private keyOf(key: string): string {
    return `https://cache.local/fetch/${key}`;
  }

  private store(): Promise<Cache> {
    return caches.open(FETCH_CACHE);
  }

  async get<CacheType extends CacheEntryType = "cache">(
    key: string,
    cacheType?: CacheType,
  ): Promise<WithLastModified<CacheValue<CacheType>> | null> {
    if (cacheType !== "fetch") return this.pages.get(key, cacheType);
    try {
      const res = await (await this.store()).match(this.keyOf(key));
      return res ? ((await res.json()) as WithLastModified<CacheValue<CacheType>>) : null;
    } catch {
      return null;
    }
  }

  async set<CacheType extends CacheEntryType = "cache">(
    key: string,
    value: CacheValue<CacheType>,
    cacheType?: CacheType,
  ): Promise<void> {
    if (cacheType !== "fetch") return this.pages.set(key, value, cacheType);
    try {
      const entry: WithLastModified<CacheValue<"fetch">> = {
        value: value as CacheValue<"fetch">,
        lastModified: Date.now(),
      };
      const ttl = ttlOf(value as { revalidate?: number | false });
      await (await this.store()).put(
        this.keyOf(key),
        new Response(JSON.stringify(entry), {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${ttl}`,
          },
        }),
      );
    } catch {
      // The edge cache is best effort: a miss only means one more TMDB call.
    }
  }

  async delete(key: string): Promise<void> {
    // Only fetch entries live in the edge cache; page deletes go to KV.
    if (FETCH_KEY.test(key)) {
      try {
        await (await this.store()).delete(this.keyOf(key));
      } catch {
        // The entry expires on its own.
      }
      return;
    }
    await this.pages.delete(key);
  }
}

const pageCache = withRegionalCache(kvIncrementalCache, {
  // The regional cache (Cloudflare's Cache API, per data centre) answers most
  // page requests in a few milliseconds. KV only carries the first miss and
  // the page entries that change when a page is rebuilt.
  mode: "long-lived",
  bypassTagCacheOnCacheHit: true,
});

export default defineCloudflareConfig({
  incrementalCache: new EdgeFetchCache(pageCache),
});
