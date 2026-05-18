// GIF çıkarıldı: animasyonlu/ağır dosya riski, ürün görselleri için gerekli değil
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const EXT_TO_MIME = {
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

// JWKS global cache — her upload'da Google'a istek atmayı önler
let cachedJwks = null;
let cachedJwksUntil = 0;

export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    };

    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    const url = new URL(request.url);

    if (request.method === 'DELETE' && url.pathname === '/admin/purge') {
      return handlePurge(request, env, corsHeaders);
    }

    if (request.method === 'GET') {
      const filename = url.pathname.slice(1);
      if (!filename) return new Response('Dosya adi gerekli', { status: 400 });

      // Query parametrelerini cache key'den cikar, Accept varyantini cache key'e ekle
      const accept = request.headers.get('Accept') || '';
      const preferredFormat = accept.includes('image/avif')
        ? 'avif'
        : accept.includes('image/webp')
          ? 'webp'
          : 'original';
      const cacheKey = new Request(`${url.origin}${url.pathname}?format=${preferredFormat}`, { method: 'GET' });
      const cache = caches.default;
      let response = await cache.match(cacheKey);

      if (response) {
        return response;
      }

      const { object, key } = await getNegotiatedImageObject(env.MY_BUCKET, filename, preferredFormat);
      if (!object) return new Response('Bulunamadi', { status: 404 });

      const headers = new Headers();
      headers.set('Content-Type', getImageContentType(key, object.httpMetadata?.contentType));
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      headers.set('Access-Control-Allow-Origin', '*');
      headers.set('Vary', 'Accept');

      if (object.httpEtag) {
        headers.set('ETag', object.httpEtag);
      }

      response = new Response(object.body, { headers });
      ctx.waitUntil(cache.put(cacheKey, response.clone()));

      return response;
    }

    if (request.method === 'POST') {
      const authHeader = request.headers.get('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return new Response('Yetkisiz', { status: 401, headers: corsHeaders });
      }

      const token = authHeader.slice(7);
      const payload = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID);

      if (!payload) {
        return new Response(JSON.stringify({ success: false, error: 'Gecersiz veya suresi dolmus token' }), {
          status: 401, headers: { ...corsHeaders, 'content-type': 'application/json' }
        });
      }

      if (payload.email_verified !== true || payload.admin !== true) {
        return new Response(JSON.stringify({ success: false, error: 'Bu islemi yapmak icin admin yetkisi gerekli' }), {
          status: 403, headers: { ...corsHeaders, 'content-type': 'application/json' }
        });
      }

      const myBucket = env.MY_BUCKET;
      if (!myBucket) return new Response(JSON.stringify({ success: false, error: 'MY_BUCKET bulunamadi' }), {
        status: 500, headers: { ...corsHeaders, 'content-type': 'application/json' }
      });

      try {
        const formData = await request.formData();
        const file = formData.get('image');

        // FIX 1: Gerçekten File nesnesi mi kontrol et (string/Blob saldırılarını engeller)
        if (!(file instanceof File)) {
          return new Response(JSON.stringify({ success: false, error: 'Gecersiz dosya' }), {
            status: 400, headers: { ...corsHeaders, 'content-type': 'application/json' }
          });
        }

        if (!ALLOWED_TYPES.has(file.type)) {
          return new Response(JSON.stringify({ success: false, error: 'Sadece JPEG, PNG, WebP ve AVIF desteklenir' }), {
            status: 415, headers: { ...corsHeaders, 'content-type': 'application/json' }
          });
        }

        if (file.size > MAX_SIZE_BYTES) {
          return new Response(JSON.stringify({ success: false, error: `Dosya boyutu ${MAX_SIZE_BYTES / 1024 / 1024} MB sinirini asiyor` }), {
            status: 413, headers: { ...corsHeaders, 'content-type': 'application/json' }
          });
        }

        const ext = MIME_TO_EXT[file.type];
        const baseName = (
          file.name
            .toLowerCase()
            .replace(/\.[^.]+$/, '')      // mevcut uzantıyı sil
            .replace(/[^a-z0-9_-]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')        // baş/son tire temizle
            .slice(0, 60)
        ) || 'image';                     // tamamen özel karakterse fallback

        const filename = `${crypto.randomUUID()}-${baseName}${ext}`;

        await myBucket.put(filename, file.stream(), { httpMetadata: { contentType: file.type } });

        const publicUrl = `${url.origin}/${filename}`;
        return new Response(JSON.stringify({ success: true, url: publicUrl }), {
          headers: { ...corsHeaders, 'content-type': 'application/json' }
        });
      } catch (err) {
        // FIX 3: Production'da iç hata detaylarını sızdırma
        console.error('Upload error:', err);
        return new Response(JSON.stringify({ success: false, error: 'Yuklenirken bir hata olustu' }), {
          status: 500, headers: { ...corsHeaders, 'content-type': 'application/json' }
        });
      }
    }

    return new Response('Gecersiz', { status: 405, headers: corsHeaders });
  }
};

// R2 bucket'ı tamamen boşaltır. Sadece email_verified + admin claim'li Firebase token kabul edilir.
// Çağıran taraf Cloud Function olduğu için confirm text / reauth kontrolü orada yapılır;
// burada sadece ek bir kimlik kontrolü yapılır.
function getVariantCandidates(filename, preferredFormat) {
  const extensionMatch = filename.match(/\.[a-z0-9]+$/i);
  const extension = extensionMatch ? extensionMatch[0].toLowerCase() : '';
  const baseName = extension ? filename.slice(0, -extension.length) : filename;
  const candidates = [];

  if (preferredFormat === 'avif') {
    candidates.push(`${baseName}.avif`, `${baseName}.webp`);
  } else if (preferredFormat === 'webp') {
    candidates.push(`${baseName}.webp`);
  }

  candidates.push(filename);
  return [...new Set(candidates)];
}

async function getNegotiatedImageObject(bucket, filename, preferredFormat) {
  const candidates = getVariantCandidates(filename, preferredFormat);

  for (const candidate of candidates) {
    const object = await bucket.get(candidate);
    if (object) return { object, key: candidate };
  }

  return { object: null, key: filename };
}

function getImageContentType(key, fallback = 'image/jpeg') {
  const cleanKey = key.split(/[?#]/, 1)[0].toLowerCase();
  const extension = cleanKey.match(/\.[a-z0-9]+$/i)?.[0];
  return extension && EXT_TO_MIME[extension] ? EXT_TO_MIME[extension] : fallback;
}

async function handlePurge(request, env, corsHeaders) {
  const jsonHeaders = { ...corsHeaders, 'content-type': 'application/json' };

  const authHeader = request.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ success: false, error: 'Yetkisiz' }), {
      status: 401, headers: jsonHeaders,
    });
  }

  const token = authHeader.slice(7);
  const payload = await verifyFirebaseToken(token, env.FIREBASE_PROJECT_ID);
  if (!payload) {
    return new Response(JSON.stringify({ success: false, error: 'Gecersiz veya suresi dolmus token' }), {
      status: 401, headers: jsonHeaders,
    });
  }

  if (payload.email_verified !== true || payload.admin !== true) {
    return new Response(JSON.stringify({ success: false, error: 'Admin yetkisi gerekli' }), {
      status: 403, headers: jsonHeaders,
    });
  }

  const myBucket = env.MY_BUCKET;
  if (!myBucket) {
    return new Response(JSON.stringify({ success: false, error: 'MY_BUCKET bulunamadi' }), {
      status: 500, headers: jsonHeaders,
    });
  }

  const startedAt = Date.now();
  let totalDeleted = 0;
  let cursor = undefined;

  try {
    while (true) {
      const listing = await myBucket.list({ limit: 1000, cursor });
      if (!listing.objects || listing.objects.length === 0) break;

      const keys = listing.objects.map((object) => object.key);
      await myBucket.delete(keys);
      totalDeleted += keys.length;

      if (listing.truncated) {
        cursor = listing.cursor;
      } else {
        break;
      }

      // 25sn sonra durma — Worker total request budget'ını aşmamak için.
      // Kalan dosyalar bir sonraki çağrıda silinir, çağıran retry yapar.
      if (Date.now() - startedAt > 25_000) {
        return new Response(JSON.stringify({
          success: true,
          deleted: totalDeleted,
          truncated: true,
          message: 'Kismi silme tamamlandi, devam icin tekrar cagirin.',
        }), { headers: jsonHeaders });
      }
    }

    return new Response(JSON.stringify({
      success: true,
      deleted: totalDeleted,
      truncated: false,
      durationMs: Date.now() - startedAt,
    }), { headers: jsonHeaders });
  } catch (err) {
    console.error('Purge error:', err);
    return new Response(JSON.stringify({
      success: false,
      error: 'R2 silinirken hata olustu',
      deleted: totalDeleted,
    }), { status: 500, headers: jsonHeaders });
  }
}

// Base64url decode — eksik padding güvenli şekilde tamamlanıyor
function decodeBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4;
  const paddedStr = pad ? padded + '='.repeat(4 - pad) : padded;
  return atob(paddedStr);
}

async function verifyFirebaseToken(token, projectId) {
  try {
    // FIX 2: JWT tam olarak 3 parçadan oluşmalı
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [headerB64, payloadB64, signatureB64] = parts;

    const header = JSON.parse(decodeBase64Url(headerB64));
    const payload = JSON.parse(decodeBase64Url(payloadB64));

    const now = Math.floor(Date.now() / 1000);
    if (payload.exp < now) return null;
    if (payload.aud !== projectId) return null;
    if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;

    // JWKS cache: 1 saat geçerliyse tekrar fetch etme
    const now2 = Date.now();
    if (!cachedJwks || now2 > cachedJwksUntil) {
      const jwksRes = await fetch(
        'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
      );
      if (!jwksRes.ok) return null;
      cachedJwks = await jwksRes.json();
      cachedJwksUntil = now2 + 60 * 60 * 1000; // 1 saat
    }
    const jwk = cachedJwks.keys.find(k => k.kid === header.kid);
    if (!jwk) return null;

    const publicKey = await crypto.subtle.importKey(
      'jwk', jwk,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false, ['verify']
    );

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = Uint8Array.from(
      decodeBase64Url(signatureB64),
      c => c.charCodeAt(0)
    );

    const isValid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', publicKey, signature, data);
    return isValid ? payload : null;
  } catch {
    return null;
  }
}
