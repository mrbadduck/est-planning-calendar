# QA test people

Test identities for QA against the live app and Worker, used by the regression checklist
`docs/qa/regression.md` (first used for the fast-saves QA,
`docs/superpowers/plans/2026-12-06-overlay-live-qa.md`). They are real rows in
`EST People SRC`, added 2026-12-06 with Eric's OK. Each row's Notes says it is a test account.

| Persona | People row | Email | Leadership Status | Can |
|---|---|---|---|---|
| `tc` | QA Test Council `i-gxyYRBeyP9` | ops+qa-tc@eastsidetribe.org | Tribal Council | write, approve |
| `lead1` | QA Test Lead One `i-Nnqd3aewvS` | ops+qa-lead1@eastsidetribe.org | Program Lead | write |
| `lead2` | QA Test Lead Two `i-BKSAGzLSpG` | ops+qa-lead2@eastsidetribe.org | Program Lead | write |
| `member` | QA Test Member `i-Xp3Tfy_Cie` | ops+qa-member@eastsidetribe.org | none | gather only |
| `new` | none | ops+qa-new@eastsidetribe.org | none | gather's first sign-up creates the row (test find-or-create; delete that row after) |

All the emails are `+` variants of the ops@eastsidetribe.org mailbox
([[est-tech-account]] in memory). Sign-in links for every persona land in that inbox.

## Signing in

**From a script (the second reader):** `scripts/qa/qa-auth.mjs`.
1. `node scripts/qa/qa-auth.mjs send lead2`: Firebase emails a sign-in link to ops+qa-lead2@.
2. Find the link in the ops@ inbox (subject "Sign in to …"). Then
   `node scripts/qa/qa-auth.mjs finish lead2 '<link>'`.
3. After that, `node scripts/qa/qa-call.mjs lead2 GET '/rows'` calls the Worker as that person.
   It refreshes the token by itself; the refresh token is kept in
   `~/.config/est-qa/tokens.json` (mode 600, outside the repo).

4. To wait for a change to reach a reader, `node scripts/qa/qa-wait.mjs lead2 '<predicate>' 20`
   polls `GET /rows` until a row matches and prints the elapsed time (usage in its header).

`qa-call.mjs` reads by default. Any write needs `--write` and goes to prod Coda, so use it only
in a QA pass Eric has OK'd.

**In a browser (Claude in Chrome):** use one Chrome profile or window per persona.
- Click [[Email me a link]] *in that same window* first. The app keeps the email in
  localStorage. Opening a link in a window that didn't ask for it pops a `window.prompt`,
  which blocks browser automation.
- Then navigate that tab to the emailed link.

## Side effects (accepted)

- QA Test Lead One/Two and QA Test Council appear in plan's Leads picker and in role lists
  for real users. The "QA Test" names make them obvious.
- Mailchimp: none. No Mailchimp row matches these emails, and no one should press
  **Add to Mailchimp** on them.

## Cleanup after each QA pass

- Delete QA events. The Eventbrite draft goes with them.
- Delete the `new` persona's People row (gather creates it on first sign-up).
- Delete QA venues, slots and claims in Coda.
- Keep the four persona rows for next time. To retire them, delete the rows and
  `~/.config/est-qa/tokens.json`.
