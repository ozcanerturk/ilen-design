// IndexNow ping: sitemap'taki tum sayfa URL'lerini Bing + Yandex'e (ve diger
// katilimci motorlara) ANINDA bildirir. Google IndexNow kullanmaz (GSC'den
// manuel dizin istegi surer); Yandex Turkiye'de anlamli trafik kaynagi, Bing
// verisi ChatGPT/Copilot aramalarini da besler.
//
// Calisma: canli sitemap.xml indirilir -> <loc> sayfa URL'leri ayiklanir ->
// api.indexnow.org'a tek POST atilir (tek uc nokta, tum katilimci motorlarla
// paylasilir). Anahtar dogrulamasi icin public/<KEY>.txt sitede yayinda olmali
// (deploy SONRASI calistirilmali; deploy zincirinin son adimi).
//
// Kullanim:
//   npm run seo:indexnow            -> gercek ping
//   node scripts/indexnow-ping.mjs --dry-run  -> URL listesini gosterir, gondermez
//
// HATA POLITIKASI: bu script ASLA sifir-disi cikis koduyla bitmez — IndexNow
// "nice to have"dir; ping basarisiz diye deploy zinciri kirilmamali.

const SITE_HOST = 'www.ilendesign.com';
const SITEMAP_URL = `https://${SITE_HOST}/sitemap.xml`;
// Anahtar, public/<KEY>.txt dosya adiyla AYNI olmali (IndexNow dogrulamasi
// keyLocation'daki dosyanin icerigini anahtarla karsilastirir).
const INDEXNOW_KEY = '4b5024d2a1dbdeb92472e393039ad1ac';
const KEY_LOCATION = `https://${SITE_HOST}/${INDEXNOW_KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const isDryRun = process.argv.includes('--dry-run');

const log = (...args) => console.log('[indexnow]', ...args);

try {
  const res = await fetch(SITEMAP_URL, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`sitemap HTTP ${res.status}`);
  const xml = await res.text();

  // Yalnizca sayfa URL'leri (<loc>); gorsel girdileri (<image:loc>) regex'in
  // yakaladigi ayni etiket adini KULLANMAZ, bu yuzden karismaz.
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1].trim())
    .filter((u) => u.startsWith(`https://${SITE_HOST}/`) || u === `https://${SITE_HOST}`);
  const unique = [...new Set(urls)];

  if (unique.length === 0) throw new Error('sitemap bos dondu');
  log(`${unique.length} URL bulundu (${SITEMAP_URL})`);

  if (isDryRun) {
    unique.forEach((u) => log('  ', u));
    log('dry-run: gonderim YAPILMADI');
    process.exit(0);
  }

  const ping = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: SITE_HOST,
      key: INDEXNOW_KEY,
      keyLocation: KEY_LOCATION,
      urlList: unique,
    }),
    signal: AbortSignal.timeout(20000),
  });

  // 200 = islendi, 202 = alindi (anahtar dogrulamasi sonra). Ikisi de basari.
  if (ping.status === 200 || ping.status === 202) {
    log(`OK (HTTP ${ping.status}) — ${unique.length} URL bildirildi`);
  } else {
    log(`UYARI: beklenmeyen yanit HTTP ${ping.status} — ${await ping.text()}`);
  }
} catch (error) {
  log('UYARI: ping basarisiz (deploy etkilenmez):', error?.message || error);
}
process.exit(0);
