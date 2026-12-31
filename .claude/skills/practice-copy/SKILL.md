---
name: practice-copy
description: Run Plan and Gather with made-up data so a change can be tried safely. Use when someone says "start the practice copy", "let me see it", "show me" or "try it", and before calling any change to web/, gather/ or proxy/ done.
---

# The practice copy

`node scripts/practice.mjs`, or the `practice` configuration in `.claude/launch.json`.

- Plan: http://localhost:8090. Gather: http://localhost:8091.
- It runs the real Worker code (`proxy/src`) on made-up data. No password, no install, and
  no way to reach Mission Control, Eventbrite, Google or email.
- The bar at the bottom left switches who you are: Program Lead, Tribal Council, Member or
  signed out. **Start over** puts the sample data back. On a phone width the bar folds to
  its name; press it to open.
- Changes to `web/` and `gather/` show on reload. After a change to `proxy/`,
  `web/listing-readiness.js`, `web/venue-address.js` or `scripts/practice/`, restart it.

## What to check

1. The change itself, as each role it affects. A member must not see what only leads should.
2. Wide (1280) and phone (390) width.
3. The browser console and the terminal: no new errors. `practice: blocked a call to …`
   means the code tried to reach a real service.
4. The screens next to the one you changed.

## What it can't show

Eventbrite (adding, publishing, Attendees), Google Calendar, notes docs, the reference
calendars, real sign-in, and the wait while the real doc applies a save (decision 0008). If
the change touches one of those, say in the pull request that it wasn't tried.

If you get "no column …", the code uses a column the practice doc lacks. Check the name,
then add it to `scripts/practice/tables.mjs`. Sample people and places stay invented.

Never switch to the live data to get around a gap. That needs Eric.
