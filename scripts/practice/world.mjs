// The practice copy, without the web server: the real Worker code (proxy/src) running
// against FakeCoda, with every other network call refused. practice.mjs serves it;
// proxy/test/practice.test.js tests it.
import { readFileSync } from 'node:fs';
import { CODA_BASE, FakeCoda } from './fake-coda.mjs';
import { PERSONAS } from './tables.mjs';

const KEYS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const b64 = (x) => Buffer.from(typeof x === 'string' ? x : new Uint8Array(x)).toString('base64url');

// [vars] from wrangler.toml, so a new Worker setting is picked up; then the parts that
// could reach anything real are replaced or left out (no Eventbrite, Google or Coda token).
export function practiceEnv() {
  const toml = readFileSync(new URL('../../proxy/wrangler.toml', import.meta.url), 'utf8');
  const vars = (toml.split(/^\[vars\]$/m)[1] || '').split(/^\[/m)[0];
  const env = Object.fromEntries([...vars.matchAll(/^(\w+)\s*=\s*"([^"]*)"/gm)].map((m) => [m[1], m[2]]));
  return {
    ...env, CODA_API_BASE: CODA_BASE, CODA_API_TOKEN: 'practice', ALLOW_WRITES: 'true', ALLOWED_ORIGIN: '',
    EB_SYNC_MODE: 'off', GCAL_MODE: 'off', OVERLAY_MODE: 'off', GCAL_CALENDAR_ID: '',
  };
}

export async function createPractice({ log = () => {} } = {}) {
  const coda = new FakeCoda(), env = practiceEnv();
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'practice', alg: 'RS256', use: 'sig' };

  // The only door out of the Worker. Nothing here opens a network connection.
  async function practiceFetch(input, init) {
    const url = String((input && input.url) || input);
    if (url.startsWith(`${CODA_BASE}/`)) return coda.fetch(url, init);
    if (url === KEYS_URL) return new Response(JSON.stringify({ keys: [jwk] }), { status: 200 });
    log(`blocked a call to ${new URL(url).host}`);
    throw new Error(`The practice copy doesn't call ${new URL(url).host}`);
  }
  globalThis.fetch = practiceFetch;
  const worker = (await import('../../proxy/src/worker.js')).default;

  return {
    coda, env,
    // A sign-in token for one of PERSONAS, signed with this run's throwaway key: it means
    // nothing to the live Worker.
    async token(who) {
      const p = PERSONAS[who]; if (!p) throw new Error(`no such practice person: ${who}`);
      const s = Math.floor(Date.now() / 1000), pid = env.FIREBASE_PROJECT_ID;
      const body = `${b64(JSON.stringify({ alg: 'RS256', kid: 'practice', typ: 'JWT' }))}.${b64(JSON.stringify({ iss: `https://securetoken.google.com/${pid}`, aud: pid, sub: `practice-${who}`, email: p.email, email_verified: true, name: p.name, iat: s, exp: s + 43200 }))}`;
      return `${body}.${b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(body)))}`;
    },
    async call(request) {
      const later = [];
      const r = await worker.fetch(request, env, { waitUntil: (x) => later.push(x) });
      Promise.allSettled(later);
      return r;
    },
  };
}
