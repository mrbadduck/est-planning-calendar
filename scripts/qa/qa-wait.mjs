#!/usr/bin/env node
// The "B" reader for QA (docs/qa/regression.md): poll GET /rows on the live Worker as a QA
// persona until a row matches, then print how long it took and that row's non-empty values.
//
//   node scripts/qa/qa-wait.mjs <persona> '<predicate>' [seconds=45]
//   node scripts/qa/qa-wait.mjs lead2 'r.id==="i-abc123" && v.Status==="Approved"' 20
//   node scripts/qa/qa-wait.mjs lead2 'v.Title==="QA test — ignore"'
//   node scripts/qa/qa-wait.mjs lead2 '!rows.some((x) => x.id==="i-abc123")' 20   (a delete: matches every row once it's gone)
//
// The predicate is a JS expression over r (the row: r.id, r.values), v (r.values, keyed by
// Coda column name) and rows (the whole list). It polls every 1.5 s and exits 0 on a match,
// 1 on no match in time. Reads only.
import { token } from './qa-auth.mjs';

const WORKER = process.env.QA_WORKER || 'https://est-planning-proxy.eastsidetribe.workers.dev';
const [persona, expr, limitS = '45'] = process.argv.slice(2);
if (!persona || !expr) { console.error("usage: qa-wait.mjs <persona> '<predicate over r, v, rows>' [seconds]"); process.exit(2); }

const pred = new Function('r', 'v', 'rows', `return (${expr});`);
const nonEmpty = (v) => v !== '' && v != null && !(Array.isArray(v) && !v.length);
const t0 = Date.now();
const secs = () => ((Date.now() - t0) / 1000).toFixed(1);

while (Date.now() - t0 < Number(limitS) * 1000) {
  const res = await fetch(WORKER + '/rows', {
    headers: { Origin: 'https://plan.eastsidetribe.org', Authorization: `Bearer ${await token(persona)}` },
  });
  if (!res.ok) { console.error(`${res.status} GET /rows: ${(await res.text()).slice(0, 300)}`); process.exit(1); }
  const j = await res.json();
  const rows = j.items || j.rows || j;
  const hit = rows.filter((x) => { try { return pred(x, x.values || {}, rows); } catch (_) { return false; } });
  if (hit.length) {
    console.log(`MATCH after ${secs()} s (${hit.length} row${hit.length === 1 ? '' : 's'})`);
    const shown = hit.slice(0, 3).map((h) => ({ id: h.id, ...Object.fromEntries(Object.entries(h.values || {}).filter(([, v]) => nonEmpty(v))) }));
    console.log(JSON.stringify(shown, null, 1).slice(0, 4000));
    process.exit(0);
  }
  await new Promise((s) => setTimeout(s, 1500));
}
console.log(`NO MATCH in ${limitS} s`);
process.exit(1);
