# Maintaining Plan and Gather

For whoever holds the release button (today, Eric). How to give people access, review what
they send, release it, and undo a release.

## How the protection works

A merge to `main` goes live by itself: Netlify republishes Plan and Gather, and a GitHub
Action redeploys the Worker when `proxy/` changes. So everything rests on who can change
`main`.

| Who | Works in | Can | Can't |
|---|---|---|---|
| Contributor | Their own fork | Propose pull requests, open issues, comment | Push here, merge, deploy, see a secret |
| Maintainer (Eric) | Branches here | Review, merge, change settings | Push straight to `main` (by rule; it goes through a pull request) |

Contributors need **no access to this repo** for that, because it is public. A pull request
from a fork runs the checks without any secret.

Behind it:

- **`.github/rulesets/main.json`**, once imported, makes GitHub enforce it: only a
  repository admin can update `main`, through a pull request, with the `check` and
  `check-help` checks green. No force-push, no deleting `main`.
- **`.github/CODEOWNERS`** asks Eric to review every pull request.
- **`.claude/settings.json`** stops Claude, in anyone's session here, from deploying,
  merging, force-pushing or setting secrets.
- **The practice copy** (`scripts/practice.mjs`) means nobody needs a password or the live
  data to try a change.

## Settings to switch on

In this order, on GitHub, signed in as the owner. The first two should be on before anyone
is told to start.

1. **Protect `main`.** Settings → Rules → Rulesets → New ruleset → **Import a ruleset** →
   pick `.github/rulesets/main.json` from your copy → Create.
   *Check:* the ruleset shows as Active. On your own pull requests, GitHub now offers to
   merge by bypassing the review rule, since you can't approve your own work.
2. **Hold strangers' and newcomers' checks until you look.** Settings → Actions → General →
   *Approval for running fork pull request workflows from contributors* → **Require
   approval for all external contributors**. On the same page set *Workflow permissions* to
   **Read repository contents**.
3. **Block committed secrets.** Settings → Advanced Security → turn on **Secret
   Protection** and **Push protection** (names may differ slightly).
4. **See who already has access.** Settings → Collaborators. It should be only you.
5. **Tidy up.** Settings → General → Pull Requests → **Automatically delete head branches**.

## Reviewing a contribution

Ask Claude to "review pull request N" here; the `review-contribution` skill goes through
this list.

1. **Before approving the checks to run,** look at *Files changed* for anything in
   `.github/`, `.claude/`, `scripts/`, `package.json` or `proxy/`. From a contributor,
   those should match something you agreed in an issue.
2. **Read the description.** Does it say what changed for a lead or a member, and how it was
   tried?
3. **Try it.** Check the branch out and run `node scripts/practice.mjs`. The code runs on
   your computer, so do step 1 first.
4. **Real people:** no names, emails or screenshots from the live apps.
5. **Words:** the help guide changed if a lead would notice. `check-help` enforces it.
6. **Worker changes:** `cd proxy && npm test` passes. The checks on GitHub don't run these
   tests yet (pull request #46 adds that), so run them yourself.

## Releasing, and undoing it

- **Release:** merge. Then watch Actions for the Worker and look at both sites.
- **Undo a change:** on the merged pull request press **Revert**, and merge the new pull
  request it makes.
- **Faster, for Plan or Gather:** Netlify → the site → Deploys → the last good one →
  Publish deploy. Revert as well, or the next merge brings the problem back.
- **Faster, for the Worker:** Cloudflare → Workers → `est-planning-proxy` → Deployments →
  roll back.
- **Turn off a sync or fast saves:** set `EB_SYNC_MODE`, `GCAL_MODE` or `OVERLAY_MODE` to
  `off` in `proxy/wrangler.toml` ([`deployment.md`](deployment.md)).

## Before anyone gets direct access

Forks are enough to propose changes. Direct ("write") access saves a contributor the
syncing, but it also lets them start the Worker's deploy from any branch, and a workflow
they edit can read the deploy token. The ruleset doesn't cover either. So first:

1. Settings → Environments → New environment → `production` → Deployment branches → **Selected
   branches** → `main`.
2. Put `CLOUDFLARE_API_TOKEN` in that environment's secrets, and delete the repository-wide one.
3. In `.github/workflows/deploy-proxy.yml`, add `environment: production` under `deploy:`,
   next to `runs-on`.

## When the repo moves to an East Side Tribe organization

- **Public or private changes the protection.** On GitHub's free plan, rulesets, required
  reviews and environments work only while a repo is **public**. If it goes private on the
  free plan, GitHub stops enforcing `main.json`, and forking is no longer open to everyone.
- **Forks made while it was public stay public,** with the code they had. Contributors would
  need access to the private repo and a new way in.
- **GitHub gives registered nonprofits its Team plan free**
  ([how to apply](https://docs.github.com/en/nonprofit/nonprofit-teams-plan/getting-started-with-the-github-team-plan-for-nonprofits)),
  which keeps those protections on private repos. Get that approved before going private.
- **Netlify's free plan doesn't build from a private repo an organization owns.** The plan is
  to deploy both sites from GitHub Actions first.
- Set the organization's **Base permissions to No permission** (Settings → Member
  privileges), so adding someone for one repo doesn't open the others.
- Import `main.json` again if the ruleset didn't come across, and check that
  `.github/CODEOWNERS` still names the right person.
