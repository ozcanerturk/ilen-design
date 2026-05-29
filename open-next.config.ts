// OpenNext config — Cloudflare Pages icin minimal kurulum.
// https://opennext.js.org/cloudflare/get-started
//
// Bu config Cloudflare build sirasinda Next output'unu Worker formatina cevirir.
// Faz 1'de sadece iskelet test ediliyor; ileri fazlarda R2/KV cache eklenebilir.

import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig({
  // Default: memory cache. Faz 9'da Cloudflare KV / R2'ye gecirilebilir.
  // incrementalCache: r2IncrementalCache,
});
