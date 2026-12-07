import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import { checkAccess, clearCertificateCache, accessConfigured, audiences, teamHost } from '../lib/access.js';
import { onRequest } from '../functions/api/[[route]].js';

// Made-up team and application: nothing here exists at Cloudflare.
const TEAM = 'voorbeeld.cloudflareaccess.com';
const AUD = 'a'.repeat(64);
const NOW = Date.UTC(2026, 11, 7, 12, 0, 0);

const b64url = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const b64urlJson = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));

let sleutel;
let jwk;
let vreemd;

async function maakSleutel() {
  return crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
}

async function token(payload = {}, { kid = 'k1', alg = 'RS256', met = sleutel } = {}) {
  const kop = b64urlJson({ alg, kid, typ: 'JWT' });
  const inhoud = b64urlJson({ iss: `https://${TEAM}`, aud: [AUD], exp: NOW / 1000 + 3600, ...payload });
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', met.privateKey, new TextEncoder().encode(`${kop}.${inhoud}`));
  return `${kop}.${inhoud}.${b64url(sig)}`;
}

const certs = (keys) => vi.fn(async () => new Response(JSON.stringify({ keys }), { status: 200 }));
const verzoek = (pad, jwt, host = 'vaste-lasten.example') =>
  new Request(`https://${host}/api${pad}`, { headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {} });
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };

beforeAll(async () => {
  sleutel = await maakSleutel();
  vreemd = await maakSleutel();
  jwk = { ...(await crypto.subtle.exportKey('jwk', sleutel.publicKey)), kid: 'k1' };
});
beforeEach(() => clearCertificateCache());

describe('the settings', () => {
  it('reads the team address with or without https and a slash', () => {
    expect(teamHost(' https://voorbeeld.cloudflareaccess.com/ ')).toBe(TEAM);
    expect(teamHost(undefined)).toBe('');
  });
  it('reads one or more audiences', () => {
    expect(audiences(' a , b ,')).toEqual(['a', 'b']);
    expect(audiences(undefined)).toEqual([]);
  });
  it('counts as set up only with both a team and an audience', () => {
    expect(accessConfigured(env)).toBe(true);
    expect(accessConfigured({ ACCESS_TEAM_DOMAIN: TEAM })).toBe(false);
    expect(accessConfigured({ ACCESS_AUD: AUD })).toBe(false);
    expect(accessConfigured({})).toBe(false);
  });
});

describe('checkAccess', () => {
  const check = async (jwt, opties = {}) =>
    checkAccess(verzoek('/lasten', jwt), opties.env ?? env, { now: NOW, fetcher: opties.fetcher ?? certs([jwk]) });

  it('lets a valid token in', async () => {
    expect(await check(await token())).toEqual({ ok: true, status: 200, reason: '' });
  });
  it('accepts any of several audiences', async () => {
    const meer = { ...env, ACCESS_AUD: `${'b'.repeat(64)}, ${AUD}` };
    expect((await check(await token(), { env: meer })).ok).toBe(true);
  });
  it('refuses a request without a token', async () => {
    expect(await check(null)).toMatchObject({ ok: false, status: 401 });
  });
  it('refuses when Access is not set up', async () => {
    expect(await check(await token(), { env: {} })).toMatchObject({ ok: false, status: 401, reason: 'Access is niet geconfigureerd' });
  });
  it('refuses a token for another application', async () => {
    expect(await check(await token({ aud: ['c'.repeat(64)] }))).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses a token from another team', async () => {
    expect(await check(await token({ iss: 'https://ander.cloudflareaccess.com' }))).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses an expired token, with a minute of slack', async () => {
    expect((await check(await token({ exp: NOW / 1000 - 30 }))).ok).toBe(true);
    expect(await check(await token({ exp: NOW / 1000 - 120 }))).toMatchObject({ ok: false, status: 401 });
  });
  it('refuses a token that is not valid yet', async () => {
    expect(await check(await token({ nbf: NOW / 1000 + 600 }))).toMatchObject({ ok: false, status: 401 });
  });
  it('refuses a token signed with another key', async () => {
    expect(await check(await token({}, { met: vreemd }))).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses another algorithm and a token without a key id', async () => {
    expect(await check(await token({}, { alg: 'none' }))).toMatchObject({ ok: false, status: 403 });
    expect(await check(await token({}, { kid: '' }))).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses a changed payload', async () => {
    const [kop, , sig] = (await token()).split('.');
    const anders = b64urlJson({ iss: `https://${TEAM}`, aud: [AUD], exp: NOW / 1000 + 99999 });
    expect(await check(`${kop}.${anders}.${sig}`)).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses nonsense', async () => {
    expect(await check('geen.token')).toMatchObject({ ok: false, status: 403 });
    expect(await check('a.b.c')).toMatchObject({ ok: false, status: 403 });
  });
  it('refuses when the keys cannot be fetched', async () => {
    const stuk = vi.fn(async () => new Response('', { status: 500 }));
    expect(await check(await token(), { fetcher: stuk })).toMatchObject({ ok: false, status: 401 });
  });
  it('keeps the keys for an hour and fetches again for an unknown key', async () => {
    const eerst = certs([jwk]);
    await check(await token(), { fetcher: eerst });
    await check(await token(), { fetcher: eerst });
    expect(eerst).toHaveBeenCalledTimes(1);
    // A token signed with a rotated key: the cached list does not know it, a fresh list does.
    const nieuw = { ...(await crypto.subtle.exportKey('jwk', vreemd.publicKey)), kid: 'k2' };
    const daarna = certs([jwk, nieuw]);
    expect((await check(await token({}, { kid: 'k2', met: vreemd }), { fetcher: daarna })).ok).toBe(true);
    expect(daarna).toHaveBeenCalledTimes(1);
  });
});

describe('who may reach the API', () => {
  const stap = {
    bind() {
      return this;
    },
    all: async () => ({ results: [] }),
    first: async () => null,
    run: async () => ({}),
  };
  const leeg = { prepare: () => stap };
  const vraag = (pad, { env: e = {}, jwt, host, selfHosted } = {}) => {
    const request = new Request(`https://${host ?? 'vaste-lasten.example'}/api${pad}`, {
      headers: jwt ? { 'Cf-Access-Jwt-Assertion': jwt } : {},
    });
    return onRequest({ request, env: { DB: leeg, ...e }, ...(selfHosted ? { selfHosted: true } : {}) });
  };
  const wachtwoord = { AUTH_PASSWORD: 'verzonnen', AUTH_SECRET: 'ook-verzonnen' };

  beforeEach(() => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    vi.stubGlobal('fetch', certs([jwk]));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('refuses everything on a public address when no sign-in is set up', async () => {
    for (const pad of ['/lasten', '/periodes', '/instellingen', '/transacties', '/auth/check']) {
      const r = await vraag(pad);
      expect(r.status, pad).toBe(503);
    }
  });
  it('does not open up for the developer switch on a public address', async () => {
    expect((await vraag('/instellingen', { env: { DEV_BYPASS_AUTH: 'true' } })).status).toBe(503);
    expect((await vraag('/instellingen', { env: { DEV_BYPASS_AUTH: 'true' }, host: 'localhost:8788' })).status).toBe(200);
  });
  it('runs without a sign-in on its own server', async () => {
    expect((await vraag('/instellingen', { selfHosted: true })).status).toBe(200);
    expect(await (await vraag('/auth/check', { selfHosted: true })).json()).toEqual({ authenticated: true, enabled: false });
  });
  it('asks for the password when one is set', async () => {
    expect((await vraag('/instellingen', { env: wachtwoord })).status).toBe(401);
    expect(await (await vraag('/auth/check', { env: wachtwoord })).json()).toEqual({ authenticated: false, enabled: true });
  });
  it('behind Access: refuses without a token and says so on the check', async () => {
    expect((await vraag('/instellingen', { env })).status).toBe(401);
    expect(await (await vraag('/auth/check', { env })).json()).toEqual({ authenticated: false, enabled: false, access: true });
  });
  it('behind Access: a valid token gets in, a wrong one does not', async () => {
    expect((await vraag('/instellingen', { env, jwt: await token() })).status).toBe(200);
    expect(await (await vraag('/auth/check', { env, jwt: await token() })).json()).toEqual({
      authenticated: true,
      enabled: false,
      access: true,
    });
    expect((await vraag('/instellingen', { env, jwt: await token({ aud: ['c'.repeat(64)] }) })).status).toBe(403);
  });
  it('behind Access: the password, the developer switch and the own server open no other way in', async () => {
    const e = { ...env, ...wachtwoord, DEV_BYPASS_AUTH: 'true' };
    expect((await vraag('/instellingen', { env: e })).status).toBe(401);
    expect((await vraag('/instellingen', { env: e, selfHosted: true })).status).toBe(401);
  });
  it('sends the sign-in path home, whatever is set up', async () => {
    for (const e of [{}, env]) {
      const r = await vraag('/aanmelden', { env: e });
      expect(r.status).toBe(302);
      expect(r.headers.get('Location')).toBe('/');
    }
  });
});
