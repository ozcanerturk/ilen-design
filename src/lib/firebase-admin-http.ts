/**
 * Cloudflare Pages Functions ortaminda Firebase Admin API'larini cagirmak icin
 * gerekli olan service account JWT + OAuth access token + Firestore REST helper.
 *
 * Service account JSON dosyasini Cloudflare Pages env'de FIREBASE_SERVICE_ACCOUNT
 * adi altinda (Secret tipi) base64 kodlanmis sekilde tutuyoruz. Base64 zorunlu
 * cunku PEM private_key icindeki "\n" karakterleri Cloudflare env editor'unde
 * bozulabiliyor.
 *
 * Base64 olusturma:
 *   cat service-account.json | base64 -w 0
 */

interface ServiceAccountJson {
  type: string;
  project_id: string;
  private_key_id: string;
  private_key: string;
  client_email: string;
  token_uri: string;
}

interface OAuthTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

interface CachedAccessToken {
  token: string;
  expiresAt: number;
}

const FIRESTORE_BASE = 'https://firestore.googleapis.com/v1';
const TOKEN_LIFETIME_BUFFER_MS = 60_000;

let cachedAccessToken: CachedAccessToken | null = null;
let cachedServiceAccount: ServiceAccountJson | null = null;
let cachedPrivateKey: CryptoKey | null = null;

const base64UrlEncode = (data: ArrayBuffer | Uint8Array | string): string => {
  let bytes: Uint8Array;
  if (typeof data === 'string') {
    bytes = new TextEncoder().encode(data);
  } else if (data instanceof Uint8Array) {
    bytes = data;
  } else {
    bytes = new Uint8Array(data);
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const decodeBase64ToString = (encoded: string): string => {
  const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
  return atob(normalized);
};

const pemToBinary = (pem: string): Uint8Array => {
  const trimmed = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binary = atob(trimmed);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
};

const parseServiceAccount = (rawEnvValue: string | undefined): ServiceAccountJson => {
  if (!rawEnvValue) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT env tanimli degil.');
  }
  if (cachedServiceAccount) return cachedServiceAccount;

  let jsonText: string;
  try {
    // Cloudflare Pages env'inde base64 olarak saklamayi tercih ediyoruz.
    jsonText = decodeBase64ToString(rawEnvValue);
  } catch {
    jsonText = rawEnvValue;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(`FIREBASE_SERVICE_ACCOUNT JSON parse hatasi: ${(err as Error).message}`, { cause: err });
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('FIREBASE_SERVICE_ACCOUNT JSON gecersiz.');
  }
  const candidate = parsed as Partial<ServiceAccountJson>;
  if (
    typeof candidate.project_id !== 'string' ||
    typeof candidate.private_key !== 'string' ||
    typeof candidate.client_email !== 'string'
  ) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT JSON eksik alan iceriyor.');
  }

  cachedServiceAccount = {
    type: typeof candidate.type === 'string' ? candidate.type : 'service_account',
    project_id: candidate.project_id,
    private_key_id: typeof candidate.private_key_id === 'string' ? candidate.private_key_id : '',
    private_key: candidate.private_key.replace(/\\n/g, '\n'),
    client_email: candidate.client_email,
    token_uri:
      typeof candidate.token_uri === 'string' && candidate.token_uri.trim()
        ? candidate.token_uri.trim()
        : 'https://oauth2.googleapis.com/token',
  };

  return cachedServiceAccount;
};

const importServiceAccountPrivateKey = async (sa: ServiceAccountJson): Promise<CryptoKey> => {
  if (cachedPrivateKey) return cachedPrivateKey;
  const keyData = pemToBinary(sa.private_key);
  cachedPrivateKey = await crypto.subtle.importKey(
    'pkcs8',
    keyData,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return cachedPrivateKey;
};

const signJwt = async (sa: ServiceAccountJson): Promise<string> => {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(
    JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: sa.private_key_id }),
  );
  const claims = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: sa.token_uri,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  );
  const unsigned = `${header}.${claims}`;
  const key = await importServiceAccountPrivateKey(sa);
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsigned),
  );
  return `${unsigned}.${base64UrlEncode(signature)}`;
};

const exchangeJwtForAccessToken = async (sa: ServiceAccountJson, jwt: string): Promise<OAuthTokenResponse> => {
  const params = new URLSearchParams();
  params.append('grant_type', 'urn:ietf:params:oauth:grant-type:jwt-bearer');
  params.append('assertion', jwt);

  const response = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: params.toString(),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`OAuth token alinamadi (${response.status}): ${text.slice(0, 200)}`);
  }

  return (await response.json()) as OAuthTokenResponse;
};

export const getFirebaseAccessToken = async (rawEnvValue: string | undefined): Promise<string> => {
  if (cachedAccessToken && cachedAccessToken.expiresAt - Date.now() > TOKEN_LIFETIME_BUFFER_MS) {
    return cachedAccessToken.token;
  }
  const sa = parseServiceAccount(rawEnvValue);
  const jwt = await signJwt(sa);
  const token = await exchangeJwtForAccessToken(sa, jwt);
  cachedAccessToken = {
    token: token.access_token,
    expiresAt: Date.now() + (token.expires_in - 60) * 1000,
  };
  return cachedAccessToken.token;
};

export const getProjectId = (rawEnvValue: string | undefined): string => {
  const sa = parseServiceAccount(rawEnvValue);
  return sa.project_id;
};

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values: FirestoreValue[] } }
  | { mapValue: { fields: Record<string, FirestoreValue> } };

const toFirestoreValue = (value: unknown): FirestoreValue => {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'string') return { stringValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (Number.isInteger(value) && Math.abs(value) < Number.MAX_SAFE_INTEGER) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map(toFirestoreValue) } };
  }
  if (typeof value === 'object') {
    if (value instanceof Date) return { timestampValue: value.toISOString() };
    const fields: Record<string, FirestoreValue> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) fields[key] = toFirestoreValue(val);
    }
    return { mapValue: { fields } };
  }
  return { nullValue: null };
};

const fromFirestoreValue = (value: FirestoreValue | undefined): unknown => {
  if (!value) return undefined;
  if ('stringValue' in value) return value.stringValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return value.doubleValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return value.timestampValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(fromFirestoreValue);
  if ('mapValue' in value) {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value.mapValue.fields || {})) {
      out[key] = fromFirestoreValue(val);
    }
    return out;
  }
  return undefined;
};

export const createFirestoreDocument = async (
  envServiceAccount: string | undefined,
  collectionPath: string,
  data: Record<string, unknown>,
  documentId?: string,
): Promise<{ name: string; id: string }> => {
  const accessToken = await getFirebaseAccessToken(envServiceAccount);
  const projectId = getProjectId(envServiceAccount);
  const url = new URL(
    `${FIRESTORE_BASE}/projects/${projectId}/databases/(default)/documents/${collectionPath}`,
  );
  if (documentId) url.searchParams.set('documentId', documentId);

  const body = {
    fields: Object.fromEntries(
      Object.entries(data)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => [key, toFirestoreValue(value)]),
    ),
  };

  const response = await fetch(url.toString(), {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Firestore yazimi basarisiz (${response.status}): ${text.slice(0, 200)}`);
  }

  const result = (await response.json()) as { name: string };
  const segments = result.name.split('/');
  return { name: result.name, id: segments[segments.length - 1] };
};

export const updateFirestoreDocument = async (
  envServiceAccount: string | undefined,
  documentPath: string,
  data: Record<string, unknown>,
  updateMaskFields?: string[],
): Promise<void> => {
  const accessToken = await getFirebaseAccessToken(envServiceAccount);
  const projectId = getProjectId(envServiceAccount);
  const url = new URL(
    `${FIRESTORE_BASE}/projects/${projectId}/databases/(default)/documents/${documentPath}`,
  );

  const fields = Object.entries(data).filter(([, value]) => value !== undefined);
  for (const [key] of fields) {
    url.searchParams.append('updateMask.fieldPaths', key);
  }
  if (updateMaskFields) {
    updateMaskFields.forEach((field) => url.searchParams.append('updateMask.fieldPaths', field));
  }

  const body = {
    fields: Object.fromEntries(fields.map(([key, value]) => [key, toFirestoreValue(value)])),
  };

  const response = await fetch(url.toString(), {
    method: 'PATCH',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Firestore update basarisiz (${response.status}): ${text.slice(0, 200)}`);
  }
};

interface RunQueryRequest {
  collectionId: string;
  whereFilters?: Array<{
    field: string;
    op: 'EQUAL' | 'GREATER_THAN' | 'GREATER_THAN_OR_EQUAL' | 'LESS_THAN' | 'LESS_THAN_OR_EQUAL';
    value: unknown;
  }>;
  limit?: number;
}

export const runFirestoreQuery = async (
  envServiceAccount: string | undefined,
  query: RunQueryRequest,
): Promise<Array<{ id: string; fields: Record<string, unknown> }>> => {
  const accessToken = await getFirebaseAccessToken(envServiceAccount);
  const projectId = getProjectId(envServiceAccount);
  const url = `${FIRESTORE_BASE}/projects/${projectId}/databases/(default)/documents:runQuery`;

  const filters = (query.whereFilters || []).map((filter) => ({
    fieldFilter: {
      field: { fieldPath: filter.field },
      op: filter.op,
      value: toFirestoreValue(filter.value),
    },
  }));

  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: query.collectionId }],
  };
  if (filters.length === 1) {
    structuredQuery.where = filters[0];
  } else if (filters.length > 1) {
    structuredQuery.where = { compositeFilter: { op: 'AND', filters } };
  }
  if (typeof query.limit === 'number') structuredQuery.limit = query.limit;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${accessToken}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ structuredQuery }),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Firestore query basarisiz (${response.status}): ${text.slice(0, 200)}`);
  }

  const data = (await response.json()) as Array<{ document?: { name: string; fields?: Record<string, FirestoreValue> } }>;
  return data
    .filter((row) => row.document)
    .map((row) => {
      const document = row.document!;
      const segments = document.name.split('/');
      const id = segments[segments.length - 1];
      const fields: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(document.fields || {})) {
        fields[key] = fromFirestoreValue(val);
      }
      return { id, fields };
    });
};
