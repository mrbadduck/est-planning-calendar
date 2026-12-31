// A stand-in for the Superhuman Docs (Coda) API, in memory: just the calls the Worker makes.
// Differences from the real thing, on purpose: writes apply at once (the real doc takes
// about 28 s, decision 0008), formulas and buttons do only what the apps need, and an
// unknown column is refused with a message that says where to add it.
import { SCHEMA, T, sampleRows } from './tables.mjs';

export const CODA_BASE = 'https://coda.practice.invalid/apis/v1';
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const list = (v) => (v == null || v === '' ? [] : Array.isArray(v) ? v : [v]);
const isBlank = (v) => v == null || v === '' || (Array.isArray(v) && !v.length);

export class FakeCoda {
  constructor(now = new Date()) { this.now = now; this.reset(); }
  reset() {
    this.n = 0; this.tables = {};
    for (const [id, rows] of Object.entries(sampleRows(this.now)))
      this.tables[id] = new Map(rows.map(({ id: rowId, ...values }) => [rowId, values]));
  }
  nameOf(tableId, rowId) { const row = this.tables[tableId].get(rowId); return row ? String(row[SCHEMA[tableId].display] || '') : ''; }

  // One stored value as Coda would return it: names for relations, or {rowId, name} and
  // backtick-fenced text in `rich`.
  cell(kind, v, rich) {
    if (isBlank(v)) return kind === 'bool' ? false : '';
    if (kind.startsWith('rel:')) {
      const target = T[kind.slice(4)];
      const out = list(v).filter((id) => this.tables[target].has(id)).map((rowId) => rich
        ? { '@type': 'StructuredValue', additionalType: 'row', name: this.nameOf(target, rowId), rowId, tableId: target }
        : this.nameOf(target, rowId));
      return out.length === 0 ? '' : out.length === 1 ? out[0] : out;
    }
    if (kind === 'date') return /^\d{4}-\d\d-\d\d$/.test(v) ? `${v}T00:00:00.000-06:00` : v;
    if (kind === 'time') return /^\d\d:\d\d$/.test(v) ? `1899-12-30T${v}:00.000-06:00` : v;
    if (kind === 'text' && rich) return `\`\`\`${v}\`\`\``;
    return v;
  }
  row(tableId, rowId, { byName, rich }) {
    const values = {}, stored = this.tables[tableId].get(rowId);
    for (const c of SCHEMA[tableId].cols) values[byName ? c.name : c.id] = this.cell(c.kind, stored[c.name], rich);
    return { id: rowId, type: 'row', name: this.nameOf(tableId, rowId), values };
  }
  // Cells as the Worker writes them (column = id or name) onto a stored row.
  apply(tableId, stored, cells) {
    for (const { column, value } of cells || []) {
      const c = SCHEMA[tableId].cols.find((x) => x.id === column || x.name === column);
      if (!c) throw new Error(`The practice copy has no column "${column}". If the real doc has it, add it to scripts/practice/tables.mjs.`);
      stored[c.name] = c.kind.startsWith('rel:') || c.kind === 'list' ? list(value) : value;
    }
    if (tableId === T.people) {   // formulas in the real doc
      if (stored['First Name'] || stored['Last Name']) stored['Full Name'] = [stored['First Name'], stored['Last Name']].filter(Boolean).join(' ');
      if (!list(stored['All Emails']).length) stored['All Emails'] = list(stored['Email (Manual Input)']);
    }
    return stored;
  }

  async fetch(url, init = {}) {
    const u = new URL(url), method = (init.method || 'GET').toUpperCase();
    const p = u.pathname.replace(/^\/apis\/v1\//, '').split('/').map(decodeURIComponent);
    const requestId = `practice-${++this.n}`;
    if (p[0] === 'mutationStatus') return reply(200, { completed: true });
    const [, , , tableId, what, rowId, sub] = p;   // docs/<doc>/tables/<table>/rows[/<row>[/buttons/<id>]]
    const table = this.tables[tableId];
    if (p[0] !== 'docs' || !table) return reply(404, { message: `The practice copy has no table ${tableId}` });
    if (what === 'columns' && method === 'GET') return reply(200, { items: SCHEMA[tableId].cols.map((c) => ({ id: c.id, name: c.name })) });
    if (what !== 'rows') return reply(404, { message: `The practice copy doesn't do ${method} ${u.pathname}` });
    if (rowId && !table.has(rowId)) return reply(404, { message: 'Row not found' });
    if (method === 'GET') {
      const how = { byName: u.searchParams.get('useColumnNames') === 'true', rich: u.searchParams.get('valueFormat') === 'rich' };
      return reply(200, rowId ? this.row(tableId, rowId, how) : { items: [...table.keys()].map((id) => this.row(tableId, id, how)) });
    }
    if (sub === 'buttons') return reply(400, { message: 'Notes docs are switched off in the practice copy' });
    let body = {};
    try { body = init.body ? JSON.parse(init.body) : {}; } catch (_) { return reply(400, { message: 'bad body' }); }
    try {
      if (method === 'DELETE' && rowId) { table.delete(rowId); return reply(202, { id: rowId, requestId }); }
      if (method === 'PUT' && rowId) { table.set(rowId, this.apply(tableId, { ...table.get(rowId) }, body.row && body.row.cells)); return reply(202, { id: rowId, requestId }); }
      if (method === 'POST' && !rowId) {
        const added = (body.rows || []).map((r) => ({ id: `i-practice-${++this.n}`, values: this.apply(tableId, {}, r.cells) }));
        for (const a of added) table.set(a.id, a.values);
        return reply(202, { requestId, addedRowIds: added.map((a) => a.id) });
      }
    } catch (e) { return reply(400, { message: e.message }); }
    return reply(405, { message: `${method} isn't supported here` });
  }
}
