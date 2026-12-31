// The practice copy (scripts/practice.mjs): the real Worker on made-up data. These tests
// hold its two promises: it behaves like the Worker, and nothing leaves it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createPractice, practiceEnv } from '../../scripts/practice/world.mjs';
import { SCHEMA, T, PERSONAS, sampleRows } from '../../scripts/practice/tables.mjs';
import { PLANNING_COLS, SLOT_COLS, CLAIM_COLS, PEOPLE_COLS, VENUE_COLS } from '../src/coda-columns.js';

const blocked = [];
const world = await createPractice({ log: (m) => blocked.push(m) });
async function call(path, { who, method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (who) headers.Authorization = `Bearer ${await world.token(who)}`;
  const r = await world.call(new Request(`https://worker.practice.invalid${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
  return { status: r.status, body: await r.json().catch(() => null) };
}
const row = async (id) => (await call('/rows')).body.items.find((r) => r.id === id);

test('every column the Worker knows exists in the practice doc', () => {
  for (const [table, ids] of [[T.planning, PLANNING_COLS], [T.slots, SLOT_COLS], [T.claims, CLAIM_COLS], [T.people, PEOPLE_COLS], [T.venues, VENUE_COLS]]) {
    const have = new Set(SCHEMA[table].cols.map((c) => c.id));
    for (const [key, id] of Object.entries(ids)) assert.ok(have.has(id), `add "${key}" (${id}) to scripts/practice/tables.mjs`);
    assert.ok(!have.has(undefined), 'a practice column has no id: its key is gone from coda-columns.js');
  }
});

test('sample rows use only known columns and made-up addresses', () => {
  for (const [table, rows] of Object.entries(sampleRows())) for (const { id, ...values } of rows)
    for (const name of Object.keys(values)) assert.ok(SCHEMA[table].cols.some((c) => c.name === name), `${id}: ${name}`);
  const emails = JSON.stringify([sampleRows(), PERSONAS]).match(/[\w.+-]+@[\w.-]+/g);
  assert.ok(emails.length && emails.every((e) => e.endsWith('@practice.example')), String(emails));
});

test('the practice Worker has no real token or address and its syncs are off', () => {
  const env = practiceEnv();
  assert.match(env.CODA_API_BASE, /\.invalid\//);
  assert.equal(env.CODA_API_TOKEN, 'practice');
  for (const k of ['EVENTBRITE_TOKEN', 'GOOGLE_SA_KEY', 'EB_WEBHOOK_SECRET']) assert.equal(env[k], undefined, k);
  for (const k of ['EB_SYNC_MODE', 'GCAL_MODE', 'OVERLAY_MODE']) assert.equal(env[k], 'off', k);
  assert.ok(env.CODA_SLOTS_TABLE, 'the other settings come from wrangler.toml');
});

test('a call to any real service is refused', async () => {
  for (const url of ['https://coda.io/apis/v1/whoami', 'https://www.eventbriteapi.com/v3/users/me/', 'https://est-planning-proxy.eastsidetribe.workers.dev/rows'])
    await assert.rejects(() => fetch(url), /practice copy doesn't call/);
  assert.equal(blocked.length, 3);
});

test('roles hold: a lead proposes, only Tribal Council approves, a member can do neither', async () => {
  const set = (who, value) => call('/rows/i-ev-draft', { who, method: 'PUT', body: { row: { cells: [{ column: 'Status', value }] } } });
  assert.equal((await set(undefined, 'Proposed')).status, 403);
  assert.equal((await set('member', 'Proposed')).status, 403);
  assert.equal((await set('lead', 'Proposed')).status, 202);
  assert.equal((await set('lead', 'Approved')).status, 403);
  assert.equal((await set('council', 'Approved')).status, 202);
  const v = (await row('i-ev-draft')).values;
  assert.equal(v.Status, 'Approved');
  assert.equal(v['Approved by'], PERSONAS.council.name);
});

test('a new event is saved, listed, and gone after a delete', async () => {
  const made = await call('/rows', { who: 'lead', method: 'POST', body: { rows: [{ cells: [{ column: 'Title', value: 'Brand new' }, { column: 'Status', value: 'Draft' }, { column: 'Program(s)', value: ['i-prog1'] }] }] } });
  assert.equal(made.status, 202);
  const id = made.body.addedRowIds[0];
  assert.equal((await call(`/mutation/${made.body.requestId}`, { who: 'lead' })).body.completed, true);
  assert.equal((await row(id)).values['Program(s)'], 'Kabbalat Shabbat');
  assert.equal((await call(`/rows/${id}`, { who: 'lead', method: 'DELETE' })).status, 202);
  assert.equal(await row(id), undefined);
});

test('a member signs up in gather and sees it', async () => {
  const r = await call('/claims', { who: 'member', method: 'POST', body: { slot: 'i-slot-dessert', qty: 1, contributionDetail: 'Pretend pie' } });
  assert.ok(r.status < 300, JSON.stringify(r));
  const mine = (await call('/me/claims', { who: 'member' })).body.items;
  assert.equal(mine.length, 1);
});

test('publishing stops short of Eventbrite', async () => {
  const r = await call('/publish/eventbrite', { who: 'lead', method: 'POST', body: { rowId: 'i-ev-approved' } });
  assert.equal(r.status, 500);
  assert.match(r.body.error, /not configured/);
});

test('an unknown column is refused with where to add it', async () => {
  const r = await call('/rows/i-ev-draft', { who: 'lead', method: 'PUT', body: { row: { cells: [{ column: 'Nope', value: 1 }] } } });
  assert.equal(r.status, 400);
  assert.match(JSON.stringify(r.body), /tables\.mjs/);
});
