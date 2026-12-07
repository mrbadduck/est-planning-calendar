# Regression checklist: saves, status flow, Eventbrite draft, venues, gather

A reusable end-to-end pass against the **live** app and Worker. Run it after any change to the
save path (the overlay, `codaWrite`, the merge), the status flow, the Eventbrite or calendar
runners, venues or gather sign-ups. It writes to **prod Coda**, so it runs only with Eric's OK.
Allow about 75 minutes, mostly waiting.

First run: the fast-saves switch-on, 2026-12-07
(`docs/superpowers/plans/2026-12-06-overlay-live-qa.md`; findings #82–#87).

**What it proves.** A saved change is visible **to every reader, from the Worker, within
seconds**, and is still right after Coda applies it and the overlay entry expires (~7.5 min).
A's own screen updates from local state, so it proves nothing: every check reads fresh from the
Worker, as someone else.

Exact on-screen text is in `[[ ]]`.

## Setup (10 min)

- [ ] **Test people:** `docs/qa/test-people.md`. Sign in `tc`, `lead1`, `lead2` and `member`
  with `scripts/qa/qa-auth.mjs` (tokens last; skip any persona already signed in).
- [ ] **Reader A:** Chrome (Claude in Chrome) signed in as **QA Test Council** (`tc`) on plan.
  All edits happen here.
- [ ] **Reader B:** the scripts, as `lead2`:
  - `node scripts/qa/qa-wait.mjs lead2 '<predicate>' 20` polls `GET /rows` until a row
    matches, and prints the elapsed time. Predicates use `r` (row), `v` (values by Coda column
    name) and `rows`. Example: `'r.id==="i-…" && v.Status==="Approved"'`.
  - `node scripts/qa/qa-call.mjs lead2 GET <path>` for one-off reads (`/rows/:id`,
    `/venues/:id`, `/events`, `/me`).
  - A second Chrome tab or profile signed in as QA Test Lead Two on **gather**, for the
    sign-up checks.
- [ ] **Log tail:** `cd proxy && npx wrangler tail --format pretty | tee /tmp/qa-tail.log`,
  left running. Record its PID; stop it by PID at the end.
- [ ] **Baselines:** the newest Publish Log row; today's Durable Objects requests (Cloudflare →
  Workers → est-planning-proxy → Metrics).
- [ ] **QA event:** in A, [[+ New event]], Title `QA test — ignore`, a date ≥ 3 weeks out,
  left Draft. Pick a program if you need one, then **remove its auto-added leads** (they are
  real people) before anything is proposed. Note the row id (`i-…`).

## Pass rule

Every step, unless it says otherwise:

1. A shows **Saved** within ~2 s.
2. **B sees the new value within 10 s** (`qa-wait`, or a fresh tab for on-screen checks).
3. **After the overlay entries expire (wait ~8 min), Coda has it.** Reload B, and read the row
   in Coda directly (see *Driving it*). This is the most important check: a mismatch here means
   a value the overlay showed never reached Coda.

## 1. Smoke

- [ ] Edit the Title. **Saving…** lasts about 2 s (Coda accepting the write), not ~28 s.
- [ ] In the tail, `GET /mutation/<id>` turns `completed: true` within ~30 s.
- [ ] No `overlay:` lines in the tail. The overlay logs only problems.

If this fails, stop. Decide with Eric whether to set `OVERLAY_MODE = "off"` and redeploy.

## 2. Create (shows before Coda applies it)

- [ ] Create `QA overlay 2 — delete me` in A. B's `qa-wait` on its Title matches within 10 s,
  well before the ~28 s apply.
- [ ] Edit its Title within 5 s of create. The app holds that edit until the create applies
  (~30 s; the create pattern), then saves it: B shows the original Title at once and the edited
  one within 10 s of that save. After 60 s more, Coda has the edited Title once, with no
  duplicate row.

## 3. Field matrix (QA event; A edits, B reads)

Edit a few fields per pass, then one B check per pass. Each type exercises a different merge
path.

| # | Field (Coda column) | Type | Edit to | B must show |
|---|---|---|---|---|
| 1 | Title | text | `QA — "quotes" & 'apostrophes' *stars* \`tick\`` | exactly that: no backtick fence, no `\*` escapes |
| 2 | Internal description (Event Description) | text | two paragraphs, a list line, an emoji | same, line breaks kept |
| 3 | Date | date | move it 1 day | the new day on B's calendar (not ±1 from timezone) |
| 4 | Start / End | time | 18:30 → 20:15 | 6:30–8:15 pm, not shifted by UTC |
| 5 | All day | checkbox | on, then off | times hidden, then back |
| 6 | Scheduling → [[Date range]] | select + dates | Window start/end | the range; then back to [[Exact date]] |
| 7 | [[Whole month]] | select | Month | a month item |
| 8 | [[Program(s)]] | relation, multi | add a 2nd program, then remove it | program **names** (not row ids), both, then one. Remove any leads it auto-adds. |
| 9 | [[Leads]] | relation, multi (People) | add QA Test Lead Two | the name appears; then remove it |
| 10 | Venue Type | relation | change it | the new type name |
| 11 | Venue | relation | pick another existing venue | the new venue name and its address line |
| 12 | Capacity | number | 40, then clear | 40, then blank (not 0) |
| 13 | Address visibility | select | [[Registrants only]], then [[Public]] | the label flips |
| 14 | [[Summary]] / Public description | text | text with `#`, `-`, `>` at line start | same, unescaped |
| 15 | Clear a text field | empty | empty [[Summary]] | blank in B (a cleared value merges as blank, not old text) |

Not in the app, so not tested: Planning Notes (column exists, no field), free-text Venue
(other) (shown if stored; the picker offers [[Add venue]] instead).

- [ ] After the last pass, the 8-minute check: every field shows its final value from Coda.
  Edited by = QA Test Council.

## 4. Status flow

- [ ] [[Propose to council]] in A. B: `v.Status==="Proposed"` within 10 s; a fresh tab shows
  [[Needs approval]]. The Planning tab must not show leads that were removed earlier (#83);
  reload if it does, and check Leads in B, which is what counts.
- [ ] **Exposure (accepted by Eric, 2026-12-06):** once Approved, the QA event shows on the
  public *East Side Tribe Events* calendar and to leads in gather until cleanup deletes it.
  Adding it to Eventbrite syncs the calendar at once. No one is emailed: the Worker sets no
  attendees. Keep the title `QA test — ignore`.
- [ ] [[Approve]] in A. Within 10 s, B shows Approved, Approved by = QA Test Council, and
  gather in B lists the event as a preview (the gather snapshot merge). Approved at should be
  today's America/Chicago date; until #84 is fixed it is the UTC date, so tomorrow's after
  6 pm Central (5 pm in summer).
- [ ] Next calendar sweep: the calendar has the QA event once, with the step 3 values.
- [ ] *Optional.* **Reopen** is offered only on a cancelled event, and Cancel only on a
  published one, which this pass never makes. To test it, set the QA event's Status to
  Cancelled in the Coda doc (a hand edit; do it only on the QA row), edit a field in A, and
  click [[Reopen]] about 4 s later: no *still saving* error (the app
  sends `unconfirmed`, the Worker merges), and B shows Draft within 10 s. Then propose and
  approve again.

## 5. Eventbrite: private draft only

Stop at the private draft. Eventbrite notifies followers only on publish, so a draft emails no
one. **Never click [[Publish]], [[Update listing]] or Unpublish.** Deleting the QA event at
cleanup deletes the draft.

- [ ] Edit the Title, then within 5 s [[Add to Eventbrite]]. The draft's title is the
  **edited** one (publish reads the merged row). No 409.
- [ ] Edit [[Summary]]. The panel offers [[Update draft]]. [[Preview listing]] still shows
  Eventbrite's copy, without the edit. Click [[Update draft]]: Preview listing now shows it.
- [ ] Publish Log: a row per step, none with an error.
- [ ] **Runner:** after the next Eventbrite sweep (every 15 min), B still shows the plan's
  edited values. The sweep must not flow the draft's older values back over a newer plan edit.
  Keep the tail lines for that sweep.

## 6. Venues

- [ ] On a test-safe venue, [[Edit address]] → change the suite line → [[Save address]]. The
  dialog shows *Saving address…* for ~2 s (until Coda accepts), then closes, with no ~30 s wait.
  The QA venue added below works as the test-safe venue. B: `qa-call lead2 GET /venues/<id>` shows it within 10 s. Put the
  address back.
- [ ] [[Add venue]] `QA venue — delete me` **with a street** (any type; a home without a street
  fails with [[Add the street]] until #85 is fixed). The dialog stays open until Coda accepts
  (~3 s), then closes. The chip shows a spinner and [[Adding venue… this takes about half a
  minute]], [[Edit address]] is disabled, then **Venue added** and the QA event's Venue is the
  new venue. Focus after the dialog closes goes to the page body today (#86).
- [ ] While the add is pending, a second Add gives *Still adding the last venue…*. The venue
  search and Clear venue are hidden on that event while it's pending, so start the second Add
  from another event's **Where**.
- [ ] B's venue list (`qa-call lead2 GET /ref/venues`) has the new venue within 10 s of **Venue added**.

## 7. gather sign-ups

- [ ] In A, on the QA event's [[Potluck & Volunteers]], add a Volunteer slot `QA slot` with 2
  spots, and a Potluck slot `QA dish` (needed for the type-while-saving check). gather in B
  shows them within 10 s.
- [ ] In B (gather, as QA Test Lead Two), sign up for `QA slot`. It shows signed up at once;
  **Remove my sign-up** is replaced by a disabled *Saving…* with a spinner, and returns within
  ~30 s without a reload.
- [ ] While *Saving…*, type in another slot's form. The 4 s re-fetch must not wipe the text or
  move the caret.
- [ ] A's [[Attendees]] roster shows B's sign-up within 10 s ([[Signed up, not registered]]).
- [ ] B **Remove my sign-up** (gather has no way to edit a note after signing up; the note goes
  in with [[I’m in]]): gone in B within ~2 s, gone from A's
  roster within 10 s, the slot back to 0/2.
- [ ] A removes the slots. An open gather page doesn't update for a removed slot: **reload** B
  within 10 s and it's gone. (Slot labels can't be edited; nothing to test there.)

## 8. Second writer and stress

The second writer is `lead2` through the Worker (`qa-call --write`, body in *Driving it*), or a
second browser signed in as QA Test Lead Two.

- [ ] A and B edit **different** fields of the same event within 2 s of each other. After 10 s
  both edits show for both, and still do after 8 min. Neither overwrites the other.
- [ ] A and B edit the **same** field: the later save wins everywhere, and stays after 8 min.
- [ ] Rapid edits: 10 quick edits to the internal description in A. B ends on the last one, and
  Coda has it after 60 s.
- [ ] Close A's tab **about 4 s** after an edit: no leave prompt. (Coda takes 1.6–2.6 s to
  accept a write, so a prompt inside that window is correct.) Reopen: the edit is there.

## 9. Cleanup

- [ ] [[Delete event]] on both QA events (`confirm()`: see *Driving it*). The Eventbrite draft
  goes too, and the Publish Log shows the calendar removal at once. B:
  `qa-wait lead2 '!rows.some((x) => x.id==="i-…")' 20` within 10 s; gather drops it.
- [ ] **After ~8 min, check the delete applied:** `GET /rows/<id>` in Coda returns 404 and
  `/rows?fresh=1` doesn't have it. A delete accepted but never applied came back in #82; if it
  did, delete again through the Worker and add to #82.
- [ ] Delete `QA venue — delete me` in the Coda doc (the app has no venue delete). Restore the
  test-safe venue's address if not done.
- [ ] Coda: no leftover QA rows in Planning Events, Slots, Claims or Venues. Delete the `new`
  persona's People row if a sign-up created it.
- [ ] Sign the test people out of Chrome ([[Sign out]]) on plan and gather. Stop the tail by
  PID.

## 10. Watch (next 48 h)

- [ ] Workers logs: zero `overlay:` lines, zero `failed` from `/mutation`.
- [ ] The Publish Log has no new error rows.
- [ ] Durable Objects: requests per day in the hundreds, nowhere near the free plan's 100,000;
  storage small.
- [ ] Ask one or two leads whether saving feels instant and whether anything looked wrong after
  a reload.

## Driving it

- **Delete uses `confirm()`**, which blocks browser automation. Stub it for that one call, in
  the page, just before clicking [[Delete event]]:
  `const c = window.confirm; window.confirm = () => { window.confirm = c; return true; };`
  It restores itself on first use. Check afterwards that `window.confirm` is the native one.
- **Saving through the Worker** (the second writer): `PUT /rows/:id` with body
  `{"row":{"cells":[{"column":"Title","value":"…"}]}}`, name-keyed:
  `node scripts/qa/qa-call.mjs lead2 PUT /rows/i-… '<json>' --write`.
- **Coda's applied state:** read Coda directly with `CODA_API_TOKEN` from `proxy/.dev.vars`:
  `GET https://coda.io/apis/v1/docs/DYAz_wCVfv/tables/grid--gYIvdD-cE/rows/<id>?useColumnNames=true`
  (other table ids: `proxy/wrangler.toml`). The Worker's own reads merge the overlay, so they
  can't show whether Coda applied a write. Read only.
- **The tail** (`wrangler tail --format pretty`) shows routes and status codes, not response
  bodies. Use `qa-call` for bodies.
- **Auto-added leads:** picking a program adds its leads, who are real people. Remove them
  before [[Propose to council]] or [[Approve]], so no real lead is attached to a QA event.
- **A People row just created** may not match in `/me` for up to ~5 min (the Worker's People
  cache). As Tribal Council, [[Refresh roles & people]] fixes it.
- **Timings:** Coda accepts a write in ~1.6–2.6 s and applies it ~28 s later (decision 0008).
  The overlay entry lives until ~5.5 min after the apply, so wait ~8 min for the Coda check.

## When something fails

- **Data wrong or lost after the 8-min wait** (Coda doesn't have what the overlay showed): the
  serious case. Collect the field, the time, the row id and the tail lines; file an issue and
  tell Eric. If saves are on the overlay, he decides whether to set `OVERLAY_MODE = "off"` and
  redeploy.
- **Wrong only inside the 10 s window, Coda right at 8 min** (a field shows stale or oddly
  formatted while pending): not data loss. File an issue (usually a merge shape: relation
  names, time or date).
- **409 *still saving* loops, or a stuck *Saving…*:** collect the tail and the request; file
  an issue. If leads are blocked, tell Eric now.
- **A step no longer matches the app** (a button moved, a rule changed): fix this file in the
  same PR as the change, or note it in the pass's issue.
- **Known open bugs:** reference the issue instead of re-filing (#82 delete not applied, #83
  stale leads after Propose, #84 Approved at date, #85 home without a street, #86 focus after
  Add venue). Drop the note here once the fix ships.
