---
name: make-a-change
description: Take a contributor from "I want to change X" to a pull request Eric can review. Use whenever someone other than Eric asks for a change to Plan, Gather or the help guide, when the checkout is a fork, or when they say "get this ready to send" or "open a pull request".
---

# Make a change

The person you're with probably doesn't code. Talk about what they'll see on screen, not
about files, and explain a GitHub word the first time you use it. They follow
`CONTRIBUTING.md`; you do the technical half.

## 1. Agree on what and check the scope

Say back in a sentence or two what will be different on screen and for whom. Then place it:

- **Go ahead:** wording, `web/help/*.md`, styles, layout, a small visible bug in `web/` or
  `gather/`.
- **Eric first:** a new feature, field or step; who can do what; Eventbrite, Google
  Calendar, email or sign-in; anything in `proxy/`, `shared/`, `scripts/`, `.github/`,
  `.claude/`, `netlify.toml` or `docs/decisions/`. Look for an issue where Eric agreed to
  it. If there is none, stop, draft the issue text for them to post, and offer any part
  that can go ahead now.
- **Not here:** changing a real event, person or account. Point them to Plan or Mission
  Control.

If a small change turns out to need something on the second list, stop and say so. Don't
work around it.

## 2. Start from the latest version

If there are uncommitted changes, find out what they are before you touch anything. Then:

    git remote get-url upstream || git remote add upstream https://github.com/mrbadduck/est-planning-calendar.git
    git fetch upstream main
    git switch -c <short-name-for-the-change> upstream/main

One change per branch. For a tweak to a pull request they already sent, stay on its branch.

## 3. Build it

Read `docs/app-map.md` before editing `web/`, and use the words in `docs/GLOSSARY.md`.
Change as little as does the job. If a lead would notice, update `web/help/guide.md` and add
a dated line to `web/help/whats-new.md` in the same branch.

## 4. Let them try it

Use the `practice-copy` skill. Tell them where to click and which role to choose. Look at
it yourself too, wide and at phone width. Go round again until they're happy.

## 5. Get it ready to send

1. Run `./scripts/check.sh`, and `cd proxy && npm test` if you touched `proxy/`, `shared/`,
   `scripts/` or a file those use. Fix the cause of a failure. Never loosen a check to pass it.
2. Read the whole diff (`git diff upstream/main`). Take out anything they didn't ask for, any
   real person's name, email or address, and anything that looks like a key.
3. Commit. If screens changed and no lead would notice, the message needs the line
   `Help: none — <reason>`.
4. Write the description from `.github/pull_request_template.md` and give it to them in one
   block to copy. Open with what a lead or member will see, before and after. Tick only
   what was really done.
5. Tell them the next two presses in GitHub Desktop: **Publish branch**, then **Create Pull
   Request**. In a cloud session, push the branch to their fork yourself; the fork's page on
   GitHub then offers **Compare & pull request**. Either way it goes to
   `mrbadduck/est-planning-calendar`, branch `main`.

They send it, not you. Nobody but Eric merges.
