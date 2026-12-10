// NEXT TICKET — OpenNext config for the own Cloudflare account.
// KV holds the ISR/fetch cache, so the free plan is enough (no R2, no D1).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default defineCloudflareConfig({
  incrementalCache: kvIncrementalCache,
});
