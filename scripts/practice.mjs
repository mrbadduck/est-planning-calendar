#!/usr/bin/env node
// The practice copy: Plan and Gather on your own computer, with the real Worker code and
// made-up data. Nothing you do in it reaches Mission Control, Eventbrite, Google Calendar
// or anyone's inbox. Needs Node 20 or newer and nothing else: no install, no passwords.
//
//   node scripts/practice.mjs          Plan   http://localhost:8090
//                                      Gather http://localhost:8091
//
// Changes to web/ and gather/ show when you reload the page. After a change to proxy/ or
// scripts/practice/, stop it (Ctrl+C) and start it again. Data starts fresh each time.
//
// How it stays safe: the Worker runs in this process with fetch replaced by one that only
// answers from memory (scripts/practice/world.mjs), it listens on this computer only, and
// each page is served with a rule that stops the browser calling any other site's API.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPractice } from './practice/world.mjs';
import { PERSONAS } from './practice/tables.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITES = { web: Number(process.env.PRACTICE_PORT) || 8090 };
SITES.gather = SITES.web + 1;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.webp': 'image/webp' };
const HEADERS = { 'Cache-Control': 'no-store', 'Content-Security-Policy': "connect-src 'self'; form-action 'self'" };

const world = await createPractice({ log: (m) => console.log(`practice: ${m}`) });

const local = (site) => `http://localhost:${SITES[site]}`;
// Links between the two apps stay inside the practice copy.
const relink = (s) => s.replaceAll('https://plan.eastsidetribe.org', local('web')).replaceAll('https://gather.eastsidetribe.org', local('gather'));

async function serveFile(site, path) {
  if (path === '/auth-firebase.js') {
    const js = await readFile(join(ROOT, 'scripts/practice/browser.js'), 'utf8');
    return { type: TYPES['.js'], body: js.replace('__PEOPLE__', JSON.stringify(PERSONAS)) };
  }
  const base = join(ROOT, site) + sep, file = normalize(join(base, path.endsWith('/') ? `${path}index.html` : path));
  if (!file.startsWith(base)) return null;
  const type = TYPES[extname(file)] || 'application/octet-stream';
  let body;
  try { body = await readFile(file); } catch (_) { return null; }
  if (!/html|javascript/.test(type)) return { type, body };
  let text = relink(body.toString('utf8'));
  // Point the page at the practice Worker before any app script runs.
  if (extname(file) === '.html') text = text.replace(/<head>/i, `<head><script>localStorage.setItem('est-proxy-base', location.origin + '/__worker')</script>`);
  return { type, body: text };
}

async function handle(site, req, res) {
  const url = new URL(req.url, local(site));
  const send = (status, headers, body) => { res.writeHead(status, { ...HEADERS, ...headers }); res.end(body); };
  if (url.pathname.startsWith('/__worker/')) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const has = req.method !== 'GET' && req.method !== 'HEAD';
    const headers = {}; for (const k of ['authorization', 'content-type', 'accept']) if (req.headers[k]) headers[k] = req.headers[k];
    const r = await world.call(new Request(`https://worker.practice.invalid${url.pathname.slice('/__worker'.length)}${url.search}`, { method: req.method, headers, ...(has ? { body: Buffer.concat(chunks) } : {}) }));
    return send(r.status, { 'Content-Type': r.headers.get('Content-Type') || 'application/json' }, Buffer.from(await r.arrayBuffer()));
  }
  if (url.pathname === '/__practice/token') return send(200, { 'Content-Type': 'text/plain' }, await world.token(url.searchParams.get('who')));
  if (url.pathname === '/__practice/reset' && req.method === 'POST') { world.coda.reset(); return send(204, {}, ''); }
  const f = await serveFile(site, decodeURIComponent(url.pathname));
  return f ? send(200, { 'Content-Type': f.type }, f.body) : send(404, { 'Content-Type': 'text/plain' }, 'Not found');
}

for (const [site, port] of Object.entries(SITES)) {
  http.createServer((req, res) => handle(site, req, res).catch((e) => { console.error(`practice: ${req.method} ${req.url}: ${e.message}`); if (!res.headersSent) res.writeHead(500); res.end('Something went wrong; see the terminal'); }))
    .on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is in use. Is the practice copy already running? Stop it, or set PRACTICE_PORT to another number.` : e.message); process.exit(1); })
    .listen(port, '127.0.0.1', () => console.log(`${site === 'web' ? 'Plan  ' : 'Gather'} practice copy: ${local(site)}`));
}
