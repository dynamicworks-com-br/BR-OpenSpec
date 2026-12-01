# How Commands Work

**The one thing to know: BR-OpenSpec has two kinds of commands, and they run in two different places.**

- `openspec ...` commands run in your **terminal**. (Example: `openspec init`.)
- `/openspec-...` commands run in your **AI assistant's chat**. (Example: `/openspec-propose`.)

If you ever type `/openspec-propose` into your terminal and nothing happens, this page is why. You are talking to the wrong half of BR-OpenSpec. Slash commands are not terminal commands. They are instructions you give to your AI coding assistant, in the same chat box where you'd normally type "add a login form."

That single distinction is the most common stumbling block for new users, so let's make it crystal clear.

## The two halves

BR-OpenSpec is one project wearing two hats.

**The CLI (terminal half).** A program named `openspec` that you install and run from your shell. It sets up your project, lists and validates changes, shows a dashboard, and archives finished work. You type these into iTerm, the VS Code terminal, PowerShell, anywhere you'd run `git` or `npm`.

```bash
openspec init        # set up BR-OpenSpec in this project
openspec list        # see active changes
openspec view        # open the interactive dashboard
```

**The slash commands (chat half).** Short commands like `/openspec-propose` and `/openspec-apply-change` that you type into your AI assistant. These tell the AI to follow the BR-OpenSpec workflow: draft a proposal, write specs, build from the task list, archive when done. You type these into Claude Code, Cursor, Devin Desktop, Copilot, or whichever assistant you use.

```text
/openspec-propose add-dark-mode    (typed in your AI chat)
/openspec-apply-change             (typed in your AI chat)
/openspec-archive-change           (typed in your AI chat)
```

Here's the mental model in one picture:

```text
        YOUR TERMINAL                          YOUR AI ASSISTANT'S CHAT
   ┌──────────────────────┐               ┌───────────────────────────────────┐
   │  $ openspec init     │   installs    │  /openspec-propose add-dark-mode  │
   │  $ openspec list     │  ──────────►  │  /openspec-apply-change           │
   │  $ openspec view     │    skills     │  /openspec-archive-change         │
   └──────────────────────┘               └───────────────────────────────────┘
        run openspec here                         run /openspec-* here
```

Notice the arrow. Running `openspec init` in your terminal is what *installs* the slash commands into your AI tool. The terminal half sets up the chat half. After that, day-to-day driving mostly happens in chat.

## "How do I start interactive mode?"

**There is no separate interactive mode to start.** This question comes up a lot, so it deserves a plain answer.

You don't enter a special BR-OpenSpec mode. You just open your AI coding assistant like you always do, and type a slash command into the chat. The slash command *is* how you "enter" BR-OpenSpec. Your assistant recognizes it, loads the matching BR-OpenSpec skill, and starts following the workflow.

So the real instructions are:

1. Open your AI coding assistant (Claude Code, Cursor, Devin Desktop, and so on) in your project.
2. Type `/openspec-propose` in its chat, the same place you type any other request.
3. Watch the autocomplete: if BR-OpenSpec is installed, you'll see `/openspec-propose`, `/openspec-apply-change`, and friends appear as you type the slash.

That's it. No mode to toggle, no daemon to launch, no separate window.

One thing that *is* genuinely interactive lives in the terminal: `openspec view`. It opens a dashboard for browsing your specs and changes. But that's a viewer, not the thing you propose and build with. The building happens through slash commands in chat.

## Why this split exists

It's worth understanding, because it explains why BR-OpenSpec works with 30+ different AI tools.

The CLI is the **engine**. It knows the rules: what a change folder looks like, which artifacts depend on which, how to merge a delta spec into your source of truth. It's the same everywhere.

The slash commands are the **steering wheel**, and every AI tool has a slightly different one. Claude Code calls them commands. Cursor and Devin Desktop have their own formats. Some tools call them skills. When you run `openspec init`, BR-OpenSpec generates the right kind of file for each tool you selected, so the same `/openspec-propose` intent works no matter which assistant you prefer.

The strength of this design: you learn the workflow once and carry it across tools. The tradeoff: the exact syntax of a command can differ slightly between tools, which is the next section.

## Skill syntax by tool

The intent is identical everywhere. BR-OpenSpec 3.0 installs the same skills (`openspec`, `openspec-propose`, `openspec-apply-change`, and so on) for every tool; only the invocation prefix differs on two tools:

| Tool family | How you type it | Example tools |
|-------------|-----------------|---------------|
| Standard slash skill | `/openspec-propose`, `/openspec` | Claude Code, Cursor, GitHub Copilot, Devin, Gemini CLI, Windsurf, OpenCode, shared `.agents` target |
| Codex skills | `$openspec-propose`, `$openspec` | Codex |
| Kimi Code skills | `/skill:openspec-propose`, `/skill:openspec` | Kimi Code |

Every tool is listed in [How To Invoke](supported-tools.md#how-to-invoke) — that table is the authoritative one.

When in doubt, read the "Getting started" line `openspec init` printed: it already uses the form your tools registered. You can also type `/openspec` (the router skill) followed by what you want in plain language.

## How the skills got there

When you run `openspec init` (or `openspec update`), BR-OpenSpec writes **skills** (`openspec*/SKILL.md`) into one shared location — `~/.agents/skills/` by default (global scope, once per machine) or `.agents/skills/` (project scope, committed to Git) — and symlinks tool-specific directories such as `.claude/skills/openspec-*` or `~/.claude/skills/openspec-*` to it.

Knowing these files exist helps when something goes wrong: if your skills vanish or feel outdated, `openspec update` refreshes them.

See [Supported Tools](supported-tools.md) for the exact paths per tool, and [Upgrade to 3.0](upgrade-to-3.md) if you are coming from 2.x command files.

## Confirming it's installed

Quick checks, fastest first:

1. **Type the skill prefix in your AI chat.** Start typing `/openspec` (or `$openspec` in Codex, `/skill:openspec` in Kimi Code) and watch for autocomplete suggestions. If they appear, you're set.
2. **Look for the files.** Check that `~/.agents/skills/` (global scope) or `.agents/skills/` (project scope) contains `openspec*` folders, and for linked tools like Claude Code check `~/.claude/skills/` or `.claude/skills/`. ([Supported Tools](supported-tools.md) lists every path.)
3. **Re-run setup.** Run `openspec update`. This refreshes the skill files for your configured scope and tools.
4. **Restart your assistant.** Many tools scan for skills at startup, so a fresh window can be the missing step.

## Which commands do I even have?

By default, BR-OpenSpec installs the **core** set of slash commands:

- `/openspec-explore`: think through an idea with the AI before committing to a change (great first step when you're unsure)
- `/openspec-propose`: create a change and draft all its planning artifacts in one step
- `/openspec-apply-change`: build the change by working through its task list
- `/openspec-update-change`: revise a change's planning artifacts and keep them coherent
- `/openspec-sync-specs`: merge a change's spec updates into your main specs (usually automatic)
- `/openspec-archive-change`: finish a change and file it away

A good default rhythm: `explore` when you're figuring out what to do, then `propose`, `apply`, `archive`. The [Explore First](explore.md) guide explains why that opening step pays off.

There's also an **expanded** set for people who want finer control (`/openspec-new-change`, `/openspec-continue-change`, `/openspec-ff-change`, `/openspec-verify-change`, `/openspec-code-review`, `/openspec-bulk-archive-change`, `/openspec-onboard`). You turn it on with `openspec config profile`, then apply it with `openspec update`.

New to all of this? `/openspec-onboard` (in the expanded set) walks you through a complete change on your own codebase, narrating each step. It's the friendliest possible introduction.

For what each command does in detail, see [Commands](commands.md). For when to reach for which, see [Workflows](workflows.md).

## A clean first run

Putting it together, here is the whole sequence with each step labeled by where it happens.

```text
TERMINAL   $ npm install -g @dynamicworks/br-openspec@latest
TERMINAL   $ cd your-project
TERMINAL   $ openspec init
              (installs slash commands into your AI tool)

AI CHAT      /openspec-explore
              (optional: think the idea through with the AI first)

AI CHAT      /openspec-propose add-dark-mode
              (AI drafts proposal, specs, design, tasks)

AI CHAT      /openspec-apply-change
              (AI builds it, checking off tasks)

AI CHAT      /openspec-archive-change
              (change is merged into your specs and filed away)
```

Two terminal steps to set up. Then you live in chat. That's the rhythm.

## Related

- [Getting Started](getting-started.md): the full first-change walkthrough
- [Commands](commands.md): every slash command in detail
- [CLI](cli.md): every terminal command in detail
- [Supported Tools](supported-tools.md): per-tool syntax and file locations
- [FAQ](faq.md): more quick answers
- [Troubleshooting](troubleshooting.md): fixes when commands don't show up
