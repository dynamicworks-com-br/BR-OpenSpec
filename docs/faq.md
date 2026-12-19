# FAQ

Quick answers to the questions people ask most. If your question is really a "something is broken" question, [Troubleshooting](troubleshooting.md) is the better page. If you want a term defined, see the [Glossary](glossary.md).

## The basics

### What is BR-OpenSpec, in one sentence?

A lightweight layer that gets you and your AI coding assistant to agree on what to build, in writing, before any code is written.

### Why would I want that?

Because AI assistants are confident even when they're wrong. When the requirements live only in a chat thread, the AI fills gaps with guesses, and you find out after the code exists. BR-OpenSpec moves the agreement earlier, where mistakes are cheap to fix. See [Core Concepts at a Glance](overview.md) for the full case.

### Do I have to use it for everything?

No. Use it where agreement matters, which is most non-trivial work. For a one-character typo fix, the ceremony probably isn't worth it, and that's fine.

### Can I use it on a big existing codebase, or only new projects?

Existing codebases are the main event. BR-OpenSpec is brownfield-first: you do not document your whole app up front. You write specs only for what each change touches, and your specs fill in over time around the work you actually do. There's a dedicated guide: [Using BR-OpenSpec in an Existing Project](existing-projects.md).

### Is it tied to one AI tool?

No. BR-OpenSpec works with 30+ assistants, including Claude Code, Cursor, Devin Desktop, GitHub Copilot, Gemini CLI, Codex, and more. The full list and per-tool details are in [Supported Tools](supported-tools.md).

## Running commands

### Where do I type `/openspec-propose`?

In your AI assistant's chat, not your terminal. This is the single most common point of confusion, so it has its own page: [How Commands Work](how-commands-work.md). Short version: `openspec ...` runs in the terminal, `/openspec-...` runs in chat.

### How do I "start interactive mode"?

There isn't a separate mode to start. You open your AI assistant like normal and type a slash command into its chat. The slash command is how you "enter" BR-OpenSpec. (The one genuinely interactive terminal feature is `openspec view`, a dashboard for browsing specs and changes.) Full explanation in [How Commands Work](how-commands-work.md).

### I typed a slash command and nothing happened. Why?

Most likely you typed it in the terminal instead of your AI chat, you used a spelling your tool doesn't register, or the commands aren't installed yet. If the files are missing — or you never set the tool up — run `openspec init`; `openspec update` only refreshes files that already exist. Then restart your assistant and use the form printed under "Getting started" — see [How To Invoke](supported-tools.md#how-to-invoke). [Troubleshooting](troubleshooting.md#commands-dont-show-up) has the full checklist.

### Why is the syntax `/openspec-propose` in one tool and `$openspec-propose` in another?

BR-OpenSpec 3.0 installs the same skills (`openspec`, `openspec-propose`, `openspec-apply-change`, and so on) for every tool. Most assistants invoke skills with a slash (`/openspec-propose`); Codex uses `$openspec-propose` and Kimi Code uses `/skill:openspec-propose`. The `openspec init` "Getting started" line already prints the right form for the tools you picked; the full table is in [How To Invoke](supported-tools.md#how-to-invoke).

### What happened to the old command files (skills vs commands)?

Starting in BR-OpenSpec 3.0, BR-OpenSpec installs **skills only** (`~/.agents/skills/openspec*/SKILL.md` globally or `.agents/skills/openspec*/SKILL.md` per project, with symlinks for tools like Claude Code). The older per-tool command files were retired; running `openspec update` cleans up untouched legacy command files and installs the shared skills. See [Upgrade to 3.0](upgrade-to-3.md).

## The workflow

### Where should I start if I'm not sure what to build?

With `/openspec-explore`. It's a no-stakes thinking partner that reads your codebase, lays out options, and turns a fuzzy problem into a concrete plan, all before any code gets written. It's in the default profile, so it's always available. When the plan is clear, it hands off to `/openspec-propose`. This is the single best habit to form, because it stops an eager AI from confidently building the wrong thing. See [Explore First](explore.md).

### What's the simplest possible flow?

```text
/openspec-explore (optional)   then   /openspec-propose <what you want>   then   /openspec-apply-change   then   /openspec-archive-change
```

Explore to think it through, propose to draft the plan, apply to build it, archive to file it away. Skip explore when you already know exactly what you want.

### What's the difference between `/openspec-propose` and `/openspec-new-change`?

`/openspec-propose` is the default one-step command: it creates the change and drafts all the planning artifacts at once. `/openspec-new-change` is part of the expanded command set and only scaffolds an empty change, leaving you to create artifacts one at a time with `/openspec-continue-change` (or all at once with `/openspec-ff-change`). Use propose unless you want step-by-step control. See [Commands](commands.md).

### What are `core` and expanded profiles?

A profile decides which workflow skills get installed (alongside the `/openspec` router skill). **Core** (the default) gives you `propose`, `explore`, `apply`, `update`, `sync`, `archive`. The **expanded** set adds `new`, `continue`, `ff`, `verify`, `code-review`, `bulk-archive`, and `onboard` for finer control. Switch with `openspec config profile`, then apply with `openspec update`.

### Do I need to run `/openspec-sync-specs`?

Usually not. Sync merges a change's delta specs into your main specs, and `/openspec-archive-change` will offer to do it for you. Run sync manually only when you want the specs merged before archiving, for example on a long-running change. See [Commands](commands.md#openspec-sync-specs).

### How do I edit a proposal, spec, or task after I've started?

Just edit the file. Every artifact is plain Markdown in `openspec/changes/<name>/`, and there's no locked phase or special edit mode. Change it by hand, or ask your AI to revise it ("update the design to use a queue"), then keep going. The AI always works from the current file contents. Full guide: [Editing & Iterating on a Change](editing-changes.md).

### Can I go back and change the plan after implementing some of it?

Yes, at any time. The workflow is fluid, so review and editing aren't phases you get locked out of. Edit the artifact, then continue. If you want a structured check that the code still matches the plan, run `/openspec-verify-change`. See [Editing & Iterating on a Change](editing-changes.md#how-do-i-go-back-to-review-after-implementing).

### I edited the code by hand. How do I reconcile it with the spec?

Bring them back in sync before you archive, since archiving makes your specs the record of truth. If the code is now correct, update the delta spec to match what you shipped; if the spec is correct, keep building until the code agrees. `/openspec-verify-change` surfaces the mismatches. See [Editing & Iterating on a Change](editing-changes.md#i-edited-the-code-by-hand-how-do-i-reconcile-that-with-br-openspec).

### When should I update an existing change versus start a new one?

Update when it's the same work, refined. Start fresh when the intent fundamentally changed or the scope exploded into different work. There's a decision flowchart and examples in [Workflows](workflows.md#when-to-update-vs-start-fresh).

### What if my session runs out of context, or requirements change mid-implementation?

This is where specs earn their keep. Because the plan lives in files (not only in chat history), you can clear your context, start a fresh AI session, and pick up with `/openspec-apply-change`; it reads the artifacts and resumes from the first unchecked task. If requirements change, edit the artifacts to match the new reality and continue. Keeping a clean context window also produces better results; clear it before implementation.

### Should I commit the `openspec/` folder to git?

Yes. Your specs, active changes, and archive are part of your project's history. Commit them like any other source. The archive in particular becomes a durable record of why your system works the way it does.

## Specs and changes

### What goes in a spec versus a design?

A spec describes observable behavior: what the system does, its inputs, outputs, and error conditions. A design describes how you'll build it: the technical approach, architecture decisions, file changes. If implementation could change without changing externally visible behavior, it belongs in the design, not the spec. [Concepts](concepts.md#what-a-spec-is-and-is-not) goes deeper.

### What's a delta spec?

A spec that describes only what's changing, using `ADDED`, `MODIFIED`, and `REMOVED` sections, rather than restating the whole spec. It's how BR-OpenSpec handles edits to existing systems cleanly. See [Concepts](concepts.md#delta-specs).

### Where do archived changes go?

To `openspec/changes/archive/YYYY-MM-DD-<name>/`, with all change artifacts preserved. The change moves out of your active list. A change that explicitly declares `retire_capabilities: true` can also delete a main capability spec when it removes that capability's final requirement.

## Configuration and customization

### How do I tell the AI about my tech stack?

Put it in `openspec/config.yaml` under `context:`. That text is injected into every planning request, so the AI always knows your stack and conventions. See [Customization](customization.md#project-configuration).

### Can I generate specs in a language other than English?

Yes. Add a language instruction to your config's `context:`. [Multi-Language](multi-language.md) has copy-paste snippets for several languages.

### Can I change the workflow itself?

Yes, with custom schemas. A schema defines which artifacts exist and how they depend on each other. Fork the default with `openspec schema fork spec-driven my-workflow`, then edit it. See [Customization](customization.md#custom-schemas).

## Models, privacy, and upgrades

### Which AI model should I use?

BR-OpenSpec works best with high-reasoning models. The README recommends models like Codex 5.5 and Opus 4.8 for both planning and implementation. Also keep your context window clean: clear it before implementation for best results.

### Does BR-OpenSpec collect data?

It collects anonymous usage stats: command names and version only. No arguments, paths, content, or personal data, and it's off automatically in CI. Opt out with `export OPENSPEC_TELEMETRY=0` or `export DO_NOT_TRACK=1`.

### How do I upgrade?

Two steps. Upgrade the CLI (`openspec install` for the standalone binary, or `npm install -g @dynamicworks/br-openspec@latest` for npm), then run `openspec update` once for global skills (or inside each project that keeps project skills). Coming from 2.x? See [Upgrade to 3.0](upgrade-to-3.md).

### How do I uninstall BR-OpenSpec?

There's no uninstall command, because it's just one program plus files on disk. Delete the standalone binary (`~/.local/bin/openspec` or `%LOCALAPPDATA%\Programs\br-openspec`) or uninstall the npm package (`npm uninstall -g @dynamicworks/br-openspec`), and optionally delete the `openspec/` directory and generated skills. Step-by-step, including what's safe to keep, is in [Installation: Uninstalling](installation.md#uninstalling).

## Getting help

### Where do I ask questions or report bugs?

- **GitHub Issues:** [github.com/dynamicworks-com-br/BR-OpenSpec/issues](https://github.com/dynamicworks-com-br/BR-OpenSpec/issues)
- **From your terminal:** `openspec feedback "your message"` opens a GitHub issue for you.

### These docs are wrong or confusing. What do I do?

Tell us, or fix it. Open a [GitHub issue](https://github.com/dynamicworks-com-br/BR-OpenSpec/issues/new/choose) or send a pull request — doc fixes are some of the most useful contributions we get.
