// OpenNext config — Cloudflare Workers (OpenNext) icin.
// https://opennext.js.org/cloudflare/get-started
//
// Bu config Cloudflare build sirasinda Next output'unu Worker formatina cevirir.
//
// CACHE (Error 1102 fix): incrementalCache TANIMLANMAZSA OpenNext, prerender
// edilmis (SSG) sayfalari kalici servis edemez ve cogu istekte Worker'da yeniden
// SSR render eder (yanitlar `x-opennext: 1`, `cf-cache-status` YOK). Hizli yenileme /
// sayfalar arasi hizli gezinme free (Spark) plan CPU limitini asinca
// "Error 1102 — Worker exceeded resource limits" cikiyordu.
//
// staticAssetsIncrementalCache: prerender HTML'i, wrangler.jsonc'taki ASSETS
// binding'inden (onceden deploy edilmis statik dosyalar) servis eder — per-istek
// SSR YOK, ekstra altyapi (R2/KV) YOK, free plan dostu. Bu adapter "revalidation
// istemeyen, yalnizca prerender veri servis eden" siteler icindir; bu yuzden
// (public)/layout.tsx'teki `export const revalidate` KALDIRILDI (sayfalar tam statik).
// Icerik tazeligi sitenin modelinden gelir: admin "Canliya Yayinla" -> tam yeniden
// build + deploy ASSETS'i tazeler ve deploy.yml zone cache'i purge eder.

import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
