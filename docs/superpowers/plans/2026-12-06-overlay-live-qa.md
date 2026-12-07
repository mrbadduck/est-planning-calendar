# QA plan: fast saves live (`OVERLAY_MODE = "live"`, PR #81)

> **History.** This plan ran on 2026-12-07, after #81 switched fast saves on. Its findings are
> #82–#87. The maintained, reusable checklist is now `docs/qa/regression.md`; update that one,
> not this.

Run after #81 merges and CI deploys. It writes to **prod Coda**, so it runs only with Eric's
OK. Eric runs it, or a session drives it with Claude in Chrome. Allow about 75 minutes,
mostly waiting.

**What it proves.** A saved change is visible **to every reader, from the Worker, within
seconds**, and still right after Coda applies it and the overlay entry expires (~7.5 min).
The app's own screen updates from local state, so it proves nothing. Every check below
reads **fresh from the Worker**: a new tab, or a second browser signed in as someone else.

**Already covered, not repeated here.**
- Unit tests (689): the merge shapes, age rule, keying, the DO alarm, 409s.
- The Nov 23 local QA (PR #42): create, edit mid-create, Propose, Approve, Add to
  Eventbrite, Update draft, Delete; off-mode unchanged.

**New here.**
- gather sign-ups, Add venue and Save address in a real browser. These were never
  clicked (QA report concern 4).
- The field-by-field merge against real column types.
- The live Eventbrite and Google Calendar sync runners, which write Coda *directly*,
  not through the overlay.
- A second reader.

## Setup (5 min)

- [ ] **Test people:** `docs/qa/test-people.md`. Sign in `tc`, `lead1`, `lead2` and `member` with
  `scripts/qa/qa-auth.mjs`. The "B" checks can run as `node scripts/qa/qa-call.mjs lead2 GET /rows`
  instead of a second browser; keep one browser for the on-screen checks.
- [ ] **Two browsers.**
  - **A:** Eric (Tribal Council), plan.
  - **B:** another Program Lead account, or an incognito window as a second lead. Plan,
    plus gather signed in as that lead (gather shows an approved, unpublished event only to leads and council, as a preview).
- [ ] **Logs:** `cd proxy && npx wrangler tail --format pretty | tee /tmp/overlay-qa.log`,
  left running.
- [ ] **Baselines:**
  - Note the newest Publish Log row.
  - Note today's Durable Objects requests in the Cloudflare dashboard (Workers → est-planning-proxy → Metrics).
- [ ] **QA event:**
  - Create it in A with **[[+ New event]]**: Title `QA test — ignore`.
  - Set the date ≥ 3 weeks out and keep it Draft.
  - It must not reach Eventbrite, gather or the calendar until the steps that say so.
- [ ] **Pass rule for every row (unless it says otherwise):**
  - A's button reads Saved within ~2 s.
  - **≤ 10 s later**, a new tab in B (event page and List/calendar) shows the new value exactly as A shows it.

## 1. Smoke (deployment.md step 4)

- [ ] Edit the Title. **Saving…** lasts about 1 s, not ~28 s.
- [ ] In the tail, `GET /mutation/<id>` turns `completed: true` within ~30 s.
- [ ] No `overlay:` lines in the tail. The overlay logs only problems.

**If this fails, stop:** set `OVERLAY_MODE = "off"` and redeploy.

## 2. Create (must show before Coda applies it)

- [ ] Create a second event `QA overlay 2 — delete me` in A.
  - B's List shows it within 10 s, well before the ~28 s apply.
- [ ] Edit its Title in A within 5 s of Create.
  - B's new tab shows the edited Title.
  - Coda (open the row in the doc after 60 s) has the edited Title once, with no duplicate row.

## 3. Field matrix (on the QA event, A edits, B reads)

Edit a few fields per pass, then do one B check per pass. Each type exercises a different
merge path.

| # | Field (Coda column) | Type | Edit to | B must show |
|---|---|---|---|---|
| 1 | Title | text | `QA overlay — "quotes" & 'apostrophes' *stars* \`tick\`` | exactly that: no backticks fence, no `\*` escapes |
| 2 | Internal description (Event Description) | text | two paragraphs, a list line, an emoji | same, line breaks kept |
| 3 | Planning Notes | text | one line | same |
| 4 | Date | date | move it 1 day | event moves on B's calendar to the new day (not ±1 from timezone) |
| 5 | Start / End | time | 18:30 → 20:15 | 6:30–8:15 pm, not shifted by UTC |
| 6 | All day | checkbox | on, then off | times hidden, then back |
| 7 | Scheduling → [[Date range]] | select + dates | Window start/end | range shown; then back to [[Exact date]] |
| 8 | [[Whole month]] | select | Month | shows as a month item |
| 9 | [[Program(s)]] | relation, multi | add a 2nd program, then remove it | program **names** (not row ids), both, then one |
| 10 | [[Leads]] | relation, multi (People) | add B's person | B's name appears; then remove |
| 11 | Venue Type | relation | change it | new type name |
| 12 | Venue | relation | pick another existing venue | new venue name and its address line |
| 13 | Venue (other) | text | free text instead of a venue | shown |
| 14 | Capacity | number | 40, then clear | 40, then blank (not 0) |
| 15 | Address visibility | select | [[Registrants only]], then [[Public]] | label flips |
| 16 | [[Summary]] / Public description | text | text with `#`, `-`, `>` at line start | same, unescaped |
| 17 | Clear a text field | empty | empty Planning Notes | blank in B (a cleared value merges as blank, not old text) |

- [ ] After the last pass, wait **8 minutes** (the overlay entries expire). Reload B: every
  field still shows the final values, now from Coda. **This is the most important check.** A
  mismatch here means a value the overlay showed never reached Coda.
- [ ] Open the row in the Coda doc: same values; Edited by = A's person.

## 4. Status flow and guarded routes

- [ ] [[Propose to council]] in A. B shows [[Needs approval]] within 10 s.
- [ ] Edit a field and **immediately** (≤ 2 s) [[Reopen]].
  - No *still saving* error: the app sends `unconfirmed`, the Worker merges.
  - Then propose again.
- [ ] **Exposure (accepted by Eric, 2026-12-06):** once Approved, the QA event shows on the
  public *East Side Tribe Events* calendar and to leads in gather until step 9 deletes it.
  [[Add to Eventbrite]] also syncs the calendar at once. Adding it emails no one: the
  Worker sets no attendees. Keep the title `QA test — ignore`.
- [ ] [[Approve]] in A, then:
  - B's event page shows Approved, Approved by = A, within 10 s.
  - Within 10 s, gather in B lists the event as a preview. That is the gather snapshot merge.
- [ ] Next calendar sweep: *East Side Tribe Events* has the QA event once, with the field
  values from step 3. The runner reads Coda directly; after ~28 s that's correct.

## 5. Eventbrite (draft only; never [[Publish]])

Stop at the private draft. Eventbrite tells followers about an event only when it's
published, so a draft emails no one. Never click [[Publish]], [[Update listing]] or
**Unpublish**; deleting the QA event in step 9 removes the draft.

- [ ] Edit the Title, then within 5 s [[Add to Eventbrite]] (draft).
  - The Eventbrite draft's title is the **edited** one: publish reads the merged row.
  - No 409.
- [ ] [[Preview listing]] right after another edit: the preview shows the edit.
- [ ] Edit [[Summary]], then [[Update draft]]: the draft has it.
- [ ] Publish Log: rows for these steps, none with an error.
- [ ] **Runner interaction:**
  - Wait for the next EB sweep (*/15), then reload B.
  - The plan values must still be the edited ones. The sweep must not flow the draft's
    older values back over a newer plan edit.
  - Log the tail lines for that sweep.

## 6. Venues (never browser-tested)

- [ ] On a test-safe venue, [[Edit address]] → change the suite line → [[Save address]].
  - The dialog closes **at once**, with no ~30 s wait.
  - B: `GET /venues/:id` (the address line on an event with that venue) shows it within 10 s.
  - Put the address back afterwards.
- [ ] [[Add venue]] `QA venue — delete me` (type Home, no address):
  - The chip shows a spinner and [[Adding venue… this takes about half a minute]].
  - [[Edit address]] is disabled.
  - Then **Venue added**, and the QA event's Venue = the new venue.
  - Check focus after the dialog closes: it should not be lost to the page body.
- [ ] While the add is pending, try a second Add: toast *Still adding the last venue…*.
- [ ] B's venue picker lists the new venue within 10 s of **Venue added**.

## 7. gather sign-ups (never browser-tested)

- [ ] In A, on the QA event's [[Potluck & Volunteers]], use [[+ Add sign-up]] (label
  `QA slot`, 2 spots). gather in B shows the slot within 10 s.
- [ ] In B (gather, signed in as the lead), sign up for `QA slot`:
  - The slot shows signed up at once.
  - **Remove my sign-up** is disabled with a spinner and *Saving…*.
  - It turns enabled within ~30 s, without a reload.
- [ ] While *Saving…*, type in another slot's form. The 4 s re-fetch must not wipe the text
  or move the caret.
- [ ] A's [[Attendees]] roster shows B's sign-up within 10 s ([[Signed up, not registered]]).
- [ ] B edits the sign-up note, then **Remove my sign-up**.
  - Gone in B at once.
  - Gone in A's roster within 10 s.
  - The slot count is back to 0/2.
- [ ] A edits the slot label, then removes the slot. gather in B follows within 10 s.

## 8. Second-writer and stress checks

- [ ] A and B edit **different** fields of the same event within 2 s of each other. After
  10 s, both edits show in both browsers, and still do after 8 min. Neither overwrites the other.
- [ ] A and B edit the **same** field: the later save wins everywhere, and stays after 8 min.
- [ ] Rapid typing: 10 quick edits to Planning Notes in A. The final text in B is the last
  one, and Coda has it after 60 s.
- [ ] Close A's tab 2 s after an edit: no leave prompt. Reopen it: the edit is there.

## 9. Cleanup

- [ ] [[Delete event]] on both QA events. The Eventbrite draft is removed too (as on Nov 23).
  - B's List drops them within 10 s.
  - The next calendar sweep removes the calendar event.
  - gather drops it.
- [ ] Delete `QA venue — delete me` in the Coda doc (the app has no venue delete).
  Restore the test-safe venue's address if not done.
- [ ] Coda: no leftover QA rows in Planning Events, Slots, Claims or Venues.

## 10. Watch (next 48 h)

- [ ] Workers logs: zero `overlay:` lines, zero `failed` from `/mutation`.
- [ ] The Publish Log has no new error rows.
- [ ] Durable Objects: requests per day stay in the hundreds, nowhere near the free plan's
  100,000, and storage stays small.
- [ ] Ask one or two leads whether saving feels instant and whether anything looked wrong
  after a reload.
- [ ] Then the held-back help PR (deployment.md step 5).

## When something fails

- **Any data mismatch after the 8-min wait (a value lost or wrong in Coda):** flip off now
  (`OVERLAY_MODE = "off"`, redeploy). File an issue with the field, the time and the tail lines.
- **A mismatch only inside the 10 s window, with Coda correct at 8 min (a field shows stale
  or wrong while pending):** not data loss. File an issue (likely a merge shape: relation
  names, time or date) and decide whether to stay live.
- **409 *still saving* loops, or a stuck *Saving…*:** collect the tail, flip off if leads are
  blocked.
