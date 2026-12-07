#!/usr/bin/env node
// Call the live Worker as a QA persona (docs/qa/test-people.md). Prints status + JSON.
//
//   node scripts/qa/qa-call.mjs <persona> GET /me
//   node scripts/qa/qa-call.mjs lead2 GET '/rows?fresh=1'
//   node scripts/qa/qa-call.mjs anon GET /events            (no token)
//
// Reads only by default. A write (POST/PUT/PATCH/DELETE) needs --write, and goes to prod Coda:
// run one only inside a QA pass Eric has OK'd.
import { token } from './qa-auth.mjs';

const WORKER = process.env.QA_WORKER || 'https://est-planning-proxy.eastsidetribe.workers.dev';
const args = process.argv.slice(2);
const write = args.includes('--write');
const [persona, method = 'GET', p = '/me', body] = args.filter((a) => a !== '--write');
if (!persona) { console.error('usage: qa-call.mjs <persona|anon> <METHOD> <path> [jsonBody] [--write]'); process.exit(2); }
if (method !== 'GET' && !write) { console.error(`${method} writes to prod: add --write (only in an OK'd QA pass)`); process.exit(2); }

const headers = { Origin: 'https://plan.eastsidetribe.org' };
if (persona !== 'anon') headers.Authorization = `Bearer ${await token(persona)}`;
if (body) headers['Content-Type'] = 'application/json';
const t0 = Date.now();
const r = await fetch(WORKER + p, { method, headers, body });
const text = await r.text();
let out; try { out = JSON.stringify(JSON.parse(text), null, 2); } catch (_) { out = text; }
console.log(`${r.status} ${method} ${p} (${Date.now() - t0} ms)`);
console.log(out);
