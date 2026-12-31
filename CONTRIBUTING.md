# How to propose a change

You don't need to be a developer. You describe what you want, Claude makes the change on a
copy that belongs to you, you try it out, and you send it to Eric. **Nothing you do here
can change the live apps.** Only Eric can release, after looking at every change.

## The short version

1. Tell Claude what you want to change.
2. Try it in the practice copy.
3. Send it to Eric as a pull request.

A **pull request** is a proposal: "here is my change, please add it."

## Set up, once

Ask Eric to sit with you for this part; it takes the longest and you only do it once.

1. **GitHub account.** Make a free one at [github.com](https://github.com/signup) and turn
   on two-factor sign-in (Settings → Password and authentication). Tell Eric your username.
2. **Your own copy.** On this project's GitHub page, press **Fork**, then **Create fork**.
   A fork is your copy of the code. You can't break anything that matters in it.
3. **Three free programs:** [GitHub Desktop](https://desktop.github.com),
   [Node](https://nodejs.org) (the version marked LTS), and the
   [Claude app](https://claude.com/download), where you need a paid Claude plan. On
   Windows, also [Git for Windows](https://git-scm.com/download/win). On a Mac, if a box
   offers to install "command line developer tools", say yes.
4. **Bring your copy to your computer.** In GitHub Desktop: File → Clone repository →
   `your-username/est-planning-calendar`. When it asks how you plan to use the fork, choose
   **To contribute to the parent project**.
5. **Open it in Claude.** In the Claude app: the **Code** tab → **Local** → choose the
   `est-planning-calendar` folder.

## Make a change

1. **Say what you want**, the way you'd tell a person. For example:
   > In Plan, the button that says "Propose to council" confuses new leads. Can we change
   > it to "Send to council"?

   Claude knows this project's rules. It starts from the latest version, and tells you if
   something needs Eric first.
2. **Try it.** Ask Claude to "start the practice copy". The app opens beside the chat, with
   made-up people and events, and a bar at the bottom where you choose who you are: a
   Program Lead, Tribal Council or a member. Click around as if it were real, in a narrow
   window too, since many leads use a phone. Ask for changes until you like it.
3. **Ask Claude to "get this ready to send".** It runs the checks, saves the change, and
   writes the description for you to paste.
4. **Send it.** In GitHub Desktop press **Publish branch**, then **Create Pull Request**.
   Your browser opens a page addressed to Eric's project. Paste the description and press
   **Create pull request**.
5. **Eric reviews.** You may get a question or be asked for a tweak. Answer on that page,
   or tell Claude what Eric said and press **Push origin** in GitHub Desktop when it's
   done. Once Eric merges it, it's live within a few minutes.

Keep each proposal to one thing. Three small ones get through faster than one big one.

**Only fixing words?** You can skip all of this. Open the file on this project's GitHub
page, press the pencil, make the edit and choose **Propose changes**. The guide leads read
inside Plan is `web/help/guide.md`.

## What to just do, and what to ask about first

| | Examples |
|---|---|
| **Go ahead** | Wording, the help guide, colors and spacing, how a screen is laid out, fixing a typo or a small bug you can see |
| **Ask Eric first**, by opening an issue | A new feature, a new field or step, who can do what, anything about Eventbrite, Google Calendar, emails or sign-in, anything in `proxy/`, `shared/`, `scripts/`, `.github/` or `.claude/` |
| **Not through here** | Changing real events or people (do that in Plan or Mission Control), passwords and accounts |

Asking first isn't about permission to have ideas. It saves you from building something
that has to work differently.

## Three rules

1. **No real people.** Anyone can read this project, including your pull request. Don't put
   a member's name, email or address in it, and take screenshots from the practice copy,
   never from the live apps.
2. **No passwords or keys**, ever, anywhere. You won't need one. If someone or something
   asks you for one, stop and tell Eric.
3. **If a check fails, that's normal.** Copy what it says to Claude. Don't look for a way
   around it.

## If something looks wrong

- **In the live apps:** tell Eric directly, right away if people are affected.
- **A security problem, or you pasted something private:** tell Eric directly, not in an
  issue or pull request. Deleting it isn't enough, because GitHub keeps old versions.
- **The links Netlify adds to your pull request:** they show the screens but can't load any
  events. Use the practice copy.

## Words you'll see

| Word | Meaning |
|---|---|
| Repository, repo | This project's folder of code, with its history |
| Fork | Your own copy of the repo |
| Branch | A separate line of work inside a copy; one per change |
| Commit | A saved step, with a note saying what it did |
| Pull request, PR | A proposal to add your branch to the real thing |
| Checks | Automatic tests that run on each pull request |
| Merge | Eric accepting a pull request. Here, that releases it |
| Issue | A note about a bug or idea, with a discussion under it |
