// Cloudflare Access in front of /api/*: an RS256 token in the Cf-Access-Jwt-Assertion header.
// The keys come from https://<team>/cdn-cgi/access/certs and are kept for an hour.

const CACHE_MS = 60 * 60 * 1000;
const DENIED = 'Geen toegang';
let cache = null;

export function clearCertificateCache() {
  cache = null;
}

export function teamHost(raw) {
  return String(raw ?? '').trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/** One or more application audiences, separated by commas: one per Access application in front of the app. */
export function audiences(raw) {
  return String(raw ?? '').split(',').map((s) => s.trim()).filter(Boolean);
}

export function accessConfigured(env) {
  return !!teamHost(env?.ACCESS_TEAM_DOMAIN) && audiences(env?.ACCESS_AUD).length > 0;
}

export function isLocalHost(hostname) {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]';
}

function b64urlToBytes(s) {
  const pad = s.length % 4 === 0 ? '' : '='.repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function jsonFromB64url(s) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}

async function fetchKeys(host, fetcher, now) {
  if (cache && cache.host === host && cache.until > now) return cache.keys;
  const res = await fetcher(`https://${host}/cdn-cgi/access/certs`);
  if (!res.ok) throw new Error('certs');
  const body = await res.json();
  const keys = body.keys ?? [];
  cache = { host, until: now + CACHE_MS, keys };
  return keys;
}

function audMatches(aud, expected) {
  const given = typeof aud === 'string' ? [aud] : Array.isArray(aud) ? aud : [];
  return given.some((a) => expected.includes(a));
}

function findKey(keys, kid) {
  return keys.find((k) => k.kid === kid && k.kty === 'RSA' && k.n && k.e);
}

/**
 * Checks the Access token of a request: signature, issuer, audience and expiry.
 * Returns { ok, status, reason }; never throws.
 */
export async function checkAccess(request, env, options = {}) {
  const host = teamHost(env?.ACCESS_TEAM_DOMAIN);
  const expected = audiences(env?.ACCESS_AUD);
  if (!host || !expected.length) return { ok: false, status: 401, reason: 'Access is niet geconfigureerd' };

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return { ok: false, status: 401, reason: DENIED };
  const parts = token.split('.');
  if (parts.length !== 3) return { ok: false, status: 403, reason: DENIED };

  let header;
  let payload;
  try {
    header = jsonFromB64url(parts[0]);
    payload = jsonFromB64url(parts[1]);
  } catch {
    return { ok: false, status: 403, reason: DENIED };
  }
  if (header.alg !== 'RS256' || !header.kid) return { ok: false, status: 403, reason: DENIED };

  const now = options.now ?? Date.now();
  const nowSec = now / 1000;
  if (typeof payload.exp !== 'number' || nowSec > payload.exp + 60) return { ok: false, status: 401, reason: DENIED };
  if (typeof payload.nbf === 'number' && nowSec + 60 < payload.nbf) return { ok: false, status: 401, reason: DENIED };
  if (payload.iss !== `https://${host}`) return { ok: false, status: 403, reason: DENIED };
  if (!audMatches(payload.aud, expected)) return { ok: false, status: 403, reason: DENIED };

  try {
    const fetcher = options.fetcher ?? fetch;
    const fromCache = cache !== null && cache.host === host && cache.until > now;
    let keys = await fetchKeys(host, fetcher, now);
    let jwk = findKey(keys, header.kid);
    if (!jwk && fromCache) {
      // Access rotates its keys: a token signed with a new one is checked against a fresh list.
      clearCertificateCache();
      keys = await fetchKeys(host, fetcher, now);
      jwk = findKey(keys, header.kid);
    }
    if (!jwk) return { ok: false, status: 403, reason: DENIED };
    const key = await crypto.subtle.importKey(
      'jwk',
      { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), data);
    if (!valid) return { ok: false, status: 403, reason: DENIED };
  } catch {
    return { ok: false, status: 401, reason: DENIED };
  }
  return { ok: true, status: 200, reason: '' };
}
