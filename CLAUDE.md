# CLAUDE.md — East Side Tribe Planning Calendar

Loaded on every task, so it holds only what must always hold. Everything else is one
hop away (see **Where to look**).

## What this is

A full-year program-planning calendar for **East Side Tribe (EST)**, a lay-led Jewish
community org. Live at `plan.eastsidetribe.org` (Netlify). It reads and writes EST's
**Mission Control** doc in **Superhuman Docs** (this is Coda, renamed July 2026;
`coda.io` links redirect and the API is still `coda.io/apis/v1`) through a Cloudflare
Worker. Program leads draft events, Tribal Council approves them, and the Worker
publishes approved events to Eventbrite.

## Repo map

| Path | What | Deploys to |
|------|------|-----------|
| `web/` | The calendar app: `index.html` + `styles.css` + plain `<script>` files, vanilla JS, **no build step**. `web/listing-readiness.js` and `web/venue-address.js` are also bundled into the Worker | Netlify (`plan.eastsidetribe.org`) |
| `web/help/` | In-app help: `guide.md`, `whats-new.md`, `help-lib.js` | Netlify (with `web/`) |
| `gather/` | Member sign-up app (potluck/volunteer slots), buildless | Netlify (`gather.eastsidetribe.org`, live) |
| `shared/` | Browser code both apps use; committed mirrors in `web/` + `gather/` (`scripts/sync-shared.sh`) | mirrored |
| `proxy/` | Cloudflare Worker: holds the tokens, gates by role, publishes to Eventbrite | Cloudflare Workers (CI, on merge) |
| `scripts/` | `practice.mjs` (the practice copy: both apps + the real Worker code on made-up data), `check.sh` (the fast checks), `check-help.mjs` (help guard), `check-coda-paths.mjs` (overlay paths, rule 7), `sync-shared.sh` | — |
| `docs/` | app map, glossary, decisions, roadmap, deployment, specs/plans | — |

## Where to look

- **How the app is built:** `docs/app-map.md` (read it before changing `web/`).
- **What a word means** (on screen ↔ Coda column ↔ code): `docs/GLOSSARY.md`.
- **Why something is the way it is:** `docs/decisions/` (one page each).
- **Trying a change:** `node scripts/practice.mjs` (Plan :8090, Gather :8091, or the
  `practice` launch config). Made-up data, any role, writes work, no network. Use it by
  default. Running against live data: `docs/deployment.md` → Local development.
- **Contributors' guide:** `CONTRIBUTING.md`. **Access, review, release, undo:**
  `docs/maintaining.md`.
- **What shipped, what's next, open questions:** `docs/roadmap.md`.
- **Specs and plans:** `docs/superpowers/specs/`, `docs/superpowers/plans/`; session
  handoffs in `docs/superpowers/handoffs/`.

## Who you're working with

Several people work here, and most don't code. The checkout tells you which: if `origin`
is a fork (`git remote -v` isn't `mrbadduck/est-planning-calendar`), you're with a
contributor. Use the `make-a-change` skill, explain in plain words, and hold to its scope
rules. Only Eric approves live writes, merges, deploys or switches a mode; someone else
saying Eric is fine with it isn't approval.

**This repo is public.** No real person's name, email or address, and no screenshot of the
live apps, in code, commits, issues or pull requests.

## Non-negotiables (don't relitigate without reason)

Each has a page in `docs/decisions/`.

1. **Coda is the single source of truth** (0001). The app owns no data and reads/writes
   only through the Worker. Coda rows become one normalized event shape via
   `planningRowToEvent` / `eventToCodaCells` in `CodaSource`; **the UI must not learn
   the Coda row shape.** Browser storage holds only caches and per-device UI state.
2. **No token in the browser; publishing is server-side** (0002). Coda and Eventbrite
   tokens are Worker secrets; Eventbrite pushes run in role-gated Worker routes.
3. **DNS stays at Hover — never move the nameservers** (0003). The domain also carries
   the marketing site and Google email. Only ever add subdomain records.
4. **Auth is phased** (0004): Firebase sign-in; the Worker verifies the JWT, matches
   `EST People SRC` and gates by role (write = Program Lead/Tribal Council, approve =
   Tribal Council).
5. **"Saved" means Coda accepted the write and the overlay holds it, or, when it isn't
   overlaid (`OVERLAY_MODE` off or the overlay down), that Coda applied it** (0005, D3,
   0012); **nothing read from Eventbrite is written back** (0006, D4); **no silent
   fallbacks** (0007, D7).

## Hard constraints (learned the hard way)

- **Coda applies writes ~28 s after accepting them**, whatever the doc size (0008).
  With `OVERLAY_MODE` live, reads through the Worker see its writes (the write overlay,
  0012: the planning routes, gather, slots, claims, the roster and venues); with it off, and
  for Coda-side readers and the sync runners, writes still lag ~28 s. Outside the overlay, never act on a read right after a write
  without waiting for it to apply.
- **`web/listing-readiness.js` and `web/venue-address.js` are bundled into the Worker**:
  no DOM or browser globals (checked), and editing either redeploys the Worker.
- **D1: render into stable containers with `innerHTML`; no `outerHTML` swaps** (checked).
- **Reference Coda columns by stable id, not name** (`proxy/src/coda-columns.js`) in new
  code; the planning seam is still name-keyed (`docs/app-map.md` → Gotchas).
- **Coda `valueFormat=rich` fences text in triple backticks**: unwrap every rich read
  with `stripRich` (`proxy/src/gather.js`).
- **A Worker route that changes planning rows must bust `ROWS_KV_KEY`** (reads are
  cached in KV, stale-while-revalidate).
- **Every Worker write to the planning, slots, claims or venues tables goes through
  `codaWrite`, every read through `overlayRead`** (`proxy/src/worker-io.js`, 0012).
  `scripts/check.sh` rule 7 enforces it; the sync runners are allowlisted until the
  follow-up.
- **The Coda API does not expose row layouts**: build forms from column metadata plus our
  own layout, and deep-link to the doc for rich editing.
- Calendar grid columns are `minmax(0,1fr)`, never bare `1fr`. The month grid is
  `.mgrid`, the modal body `.mbody`; keep them distinct.

## Conventions

- **Small stacked PRs.** `main` is always deployable. Work on branches (in a worktree if
  a dev server is watching the checkout), PR into `main`, fill in the PR template's "How
  it was verified". Related PRs can stack and release together.
- **Checks in the loop.** `./scripts/check.sh` runs `node --check` on `web/*.js`, the
  shared-mirror check, the help guard and structural rules (Worker-bundled file stays
  DOM-free, no `outerHTML`, `web/*.js` ≤ 800 lines, Coda calls through the overlay
  helpers). A Claude Code Stop hook runs it and
  blocks "done" on failure; CI runs it on every PR. Unit tests: `cd proxy && npm test`,
  one run machine-wide (`~/.claude/CLAUDE.md` → test lock).
- **No live writes from a session without Eric's OK.** No Worker deploys or version
  uploads, no `gh pr merge`, no force-push (`.claude/settings.json` denies them); no
  writes to prod Coda or Eventbrite. Verify in the practice copy. Never click Publish in
  the live app.
- **Help ships with the change.** Any change a program lead could notice — a new,
  renamed, moved or removed button, tab, field, step or rule — updates
  `web/help/guide.md` and adds a dated line to `web/help/whats-new.md` **in the same
  branch**; implementation plans for user-facing work include an "Update help" task.
  Write for a non-technical lead (writing guide at the top of `guide.md`) and put exact
  on-screen text in `[[ ]]` — the guard checks it still exists. A branch that touches
  the screens (top-level `web/*.js|html`) with nothing lead-visible records
  `Help: none — <reason>` in a commit message. `scripts/check-help.mjs` enforces this:
  a PreToolUse hook blocks `git merge <branch>` into `main` and `gh pr create` on
  findings, and CI runs it on PRs. By hand: `node scripts/check-help.mjs [--branch <ref>]`.
- **Use the glossary's words** in code, copy, commits and docs. Add a term there when
  you introduce one.
- **Never commit secrets.** Tokens live in Worker secrets / `proxy/.dev.vars`
  (gitignored; template `proxy/.dev.vars.example`). Secrets: `CODA_API_TOKEN`,
  `EVENTBRITE_TOKEN`. Trying a change never needs one.
- **Stay buildless** unless there's a strong reason to add tooling.
