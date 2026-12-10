// NEXT TICKET — OpenNext config for the own Cloudflare account.
// KV holds the ISR/fetch cache, so the free plan is enough (no R2, no D1).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";

export default defineCloudflareConfig({
  // The regional cache (Cloudflare's Cache API, per data centre) answers most
  // requests in a few milliseconds. KV only carries the first miss and the
  // daily budget of writes is small on the free plan, so fewer round trips to
  // it also means fewer chances to run the budget dry.
  incrementalCache: withRegionalCache(kvIncrementalCache, {
    mode: "long-lived",
    bypassTagCacheOnCacheHit: true,
  }),
});
