#!/usr/bin/env node
// QA test identities (docs/qa/test-people.md): Firebase ID tokens for the QA People rows,
// so a script can call the Worker as a Tribal Council member, a lead or a member.
//
//   node scripts/qa/qa-auth.mjs send <persona>          email a sign-in link (to the ops@ inbox)
//   node scripts/qa/qa-auth.mjs finish <persona> <link> exchange the emailed link for tokens
//   node scripts/qa/qa-auth.mjs token <persona>         print a fresh ID token (refreshes as needed)
//
// Tokens live in ~/.config/est-qa/tokens.json (mode 600, outside the repo). A refresh token is a
// credential for a test account only: it can't act as a real person. Delete the file to revoke locally.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PERSONAS = {
  tc:     'ops+qa-tc@eastsidetribe.org',      // QA Test Council  (Tribal Council)
  lead1:  'ops+qa-lead1@eastsidetribe.org',   // QA Test Lead One (Program Lead)
  lead2:  'ops+qa-lead2@eastsidetribe.org',   // QA Test Lead Two (Program Lead)
  member: 'ops+qa-member@eastsidetribe.org',  // QA Test Member   (no role)
  new:    'ops+qa-new@eastsidetribe.org',     // no People row: gather's first sign-up creates one
};
const API_KEY = 'AIzaSyDPxvSqK7Rnj6x2W7Nemo5pR4ymZPWJOqY';   // the public Firebase web key (web/auth-firebase.js)
const CONTINUE = 'https://plan.eastsidetribe.org/';
const STORE = path.join(os.homedir(), '.config', 'est-qa', 'tokens.json');

const load = () => { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')); } catch (_) { return {}; } };
const save = (s) => { fs.mkdirSync(path.dirname(STORE), { recursive: true }); fs.writeFileSync(STORE, JSON.stringify(s, null, 2), { mode: 0o600 }); };
const emailOf = (p) => { const e = PERSONAS[p]; if (!e) throw new Error(`unknown persona "${p}" (${Object.keys(PERSONAS).join(', ')})`); return e; };

async function post(url, body, form = false) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json', Referer: CONTINUE },
    body: form ? new URLSearchParams(body) : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j.error || j)}`);
  return j;
}

export async function sendLink(persona) {
  await post(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${API_KEY}`,
    { requestType: 'EMAIL_SIGNIN', email: emailOf(persona), continueUrl: CONTINUE, canHandleCodeInApp: true });
}

export async function finish(persona, link) {
  const u = new URL(link);
  const oob = u.searchParams.get('oobCode') || new URL(u.searchParams.get('link') || link).searchParams.get('oobCode');
  if (!oob) throw new Error('no oobCode in that link');
  const j = await post(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithEmailLink?key=${API_KEY}`, { email: emailOf(persona), oobCode: oob });
  const s = load();
  s[persona] = { email: emailOf(persona), refreshToken: j.refreshToken, idToken: j.idToken, exp: Date.now() + (Number(j.expiresIn) - 300) * 1000 };
  save(s);
}

export async function token(persona) {
  const s = load(); const t = s[persona];
  if (!t) throw new Error(`no tokens for "${persona}": run send + finish first`);
  if (t.idToken && t.exp > Date.now()) return t.idToken;
  const j = await post(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, { grant_type: 'refresh_token', refresh_token: t.refreshToken }, true);
  Object.assign(t, { idToken: j.id_token, refreshToken: j.refresh_token, exp: Date.now() + (Number(j.expires_in) - 300) * 1000 });
  save(s);
  return t.idToken;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, persona, link] = process.argv.slice(2);
  try {
    if (cmd === 'send') { await sendLink(persona); console.log(`sign-in link sent to ${emailOf(persona)}`); }
    else if (cmd === 'finish') { await finish(persona, link); console.log(`signed in: ${persona}`); }
    else if (cmd === 'token') { process.stdout.write(await token(persona)); }
    else { console.error('usage: qa-auth.mjs send|finish|token <persona> [link]'); process.exit(2); }
  } catch (e) { console.error(String(e.message || e)); process.exit(1); }
}
