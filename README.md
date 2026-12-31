# Plan and Gather

The two web apps East Side Tribe uses to run its programs.

- **Plan** ([plan.eastsidetribe.org](https://plan.eastsidetribe.org)) is the year's
  planning calendar. Program Leads draft events, Tribal Council approves them, and
  approved events are published to Eventbrite from here.
- **Gather** ([gather.eastsidetribe.org](https://gather.eastsidetribe.org)) is where
  members sign up to bring a dish or lend a hand.

Neither app stores anything itself. Both read and write East Side Tribe's **Mission
Control** doc in Superhuman Docs (formerly Coda) through a small service, the **Worker**,
which holds the passwords and checks who is allowed to do what.

## Want to change something?

Read **[CONTRIBUTING.md](CONTRIBUTING.md)**. It's written for people who don't code, and
it's how every change gets in: you propose it, and Eric reviews and releases it.

Merging to `main` **is** the release. There's no step in between, so only Eric merges.

## Try it on your own computer

    node scripts/practice.mjs

That starts the **practice copy**: Plan at <http://localhost:8090> and Gather at
<http://localhost:8091>, with the real code and made-up people and events. You can create,
approve and delete anything; nothing reaches the real doc, Eventbrite or anyone's inbox.
You need [Node](https://nodejs.org) 22 or newer and this folder. There's nothing to install
and no password to ask for.

To run against the live data instead, see
[`docs/deployment.md`](docs/deployment.md) → *Local development*. Saves there are real, so
that way is for Eric.

## What's in here

| Path | What it is | Goes live through |
|------|-----------|-----------|
| `web/` | Plan: plain HTML, CSS and JavaScript, no build step | Netlify |
| `web/help/` | The help guide and What's new that leads read inside Plan | Netlify, with Plan |
| `gather/` | Gather, built the same way | Netlify |
| `shared/` | Sign-in code both apps use; copies live in `web/` and `gather/` | with each app |
| `proxy/` | The Worker: tokens, roles, reads and writes, Eventbrite, Google Calendar | Cloudflare |
| `scripts/` | Checks, the practice copy, one-off tools | not released |
| `docs/` | How it's built and why | not released |

## Where to read more

- [`CONTRIBUTING.md`](CONTRIBUTING.md): how to propose a change
- [`docs/maintaining.md`](docs/maintaining.md): access, reviewing, releasing, undoing a release
- [`docs/GLOSSARY.md`](docs/GLOSSARY.md): what each word means, on screen and in code
- [`docs/app-map.md`](docs/app-map.md): how Plan is put together
- [`docs/decisions/`](docs/decisions/README.md): why things are the way they are
- [`CLAUDE.md`](CLAUDE.md): the standing rules Claude follows in this repo

## Checks

    ./scripts/check.sh            # quick checks, also run on every pull request
    cd proxy && npm test          # the Worker's and the practice copy's tests
