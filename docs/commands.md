# Skills (Chat Commands)

This is the reference for BR-OpenSpec's skills, invoked in your AI coding assistant's chat interface (e.g., Claude Code, Cursor, Codex, Devin).

For workflow patterns and when to use each skill, see [Workflows](workflows.md). For CLI commands, see [CLI](cli.md).

Starting in BR-OpenSpec 3.0, every workflow ships as a skill under `.agents/skills/` (or `~/.agents/skills/` for the default global install). Most tools invoke skills with `/openspec-<name>`; Codex uses `$openspec-<name>` and Kimi Code uses `/skill:openspec-<name>`. You can also use the `/openspec` router skill and describe what you want in plain language. Check [How To Invoke](supported-tools.md#how-to-invoke) for your tool, or see [Upgrade to 3.0](upgrade-to-3.md) if you are coming from 2.x command files.

## Quick Reference

### Router Skill (installed with every profile)

| Skill | Purpose |
|-------|---------|
| `/openspec` | Route plain-language requests to the right BR-OpenSpec skill (including `openspec-code-review`) |

### Default Quick Path (`core` profile)

| Skill | Purpose |
|-------|---------|
| `/openspec-propose` | Create a change and generate planning artifacts in one step |
| `/openspec-explore` | Think through ideas before committing to a change |
| `/openspec-apply-change` | Implement tasks from the change |
| `/openspec-update-change` | Revise a change's planning artifacts and keep them coherent |
| `/openspec-sync-specs` | Merge delta specs into main specs |
| `/openspec-archive-change` | Archive a completed change |

### Expanded Workflow Skills (custom workflow selection)

| Skill | Purpose |
|-------|---------|
| `/openspec-new-change` | Start a new change scaffold |
| `/openspec-continue-change` | Create the next artifact based on dependencies |
| `/openspec-ff-change` | Fast-forward: create all planning artifacts at once |
| `/openspec-verify-change` | Validate implementation matches artifacts |
| `/openspec-code-review` | Review diffs, branches, PRs, or files with project context |
| `/openspec-bulk-archive-change` | Archive multiple changes at once |
| `/openspec-onboard` | Guided tutorial through the complete workflow |

The default global profile is `core`. To enable expanded workflow skills, run `openspec config profile`, select workflows, then run `openspec update`.

---

## Command Reference

### `/openspec-propose`

Create a new change and generate planning artifacts in one step. This is the default start command in the `core` profile.

**Syntax:**
```text
/openspec-propose [change-name-or-description]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name-or-description` | No | Kebab-case name or plain-language change description |

**What it does:**
- Creates `openspec/changes/<change-name>/`
- Generates artifacts needed before implementation (for `spec-driven`: proposal, specs, design, tasks)
- Stops when the change is ready for `/openspec-apply-change`

**Example:**
```text
You: /openspec-propose add-dark-mode

AI:  Created openspec/changes/add-dark-mode/
     ✓ proposal.md
     ✓ specs/ui/spec.md
     ✓ design.md
     ✓ tasks.md
     Ready for implementation. Run /openspec-apply-change.
```

**Tips:**
- Use this for the fastest end-to-end path
- If you want step-by-step artifact control, enable expanded workflows and use `/openspec-new-change` + `/openspec-continue-change`

---

### `/openspec-explore`

> **Start here when you're unsure.** Explore is a no-stakes thinking partner: it reads your codebase, compares options, and sharpens a fuzzy idea into a concrete plan before any code gets written. It ships in the default profile. For the full case and more examples, see the [Explore First](explore.md) guide.

Think through ideas, investigate problems, and clarify requirements before committing to a change.

**Syntax:**
```
/openspec-explore [topic]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `topic` | No | What you want to explore or investigate |

**What it does:**
- Opens an exploratory conversation with no structure required
- Investigates the codebase to answer questions
- Compares options and approaches
- Creates visual diagrams to clarify thinking
- Captures the exploration when you ask, or when you say yes to its offer: scaffolds a change with `openspec new change` and writes the planning artifacts you name, or updates an existing change's artifacts
- Can transition to `/openspec-propose` (default) or `/openspec-new-change` (expanded workflow) when insights crystallize

**Example:**
```text
You: /openspec-explore

AI:  What would you like to explore?

You: How should we handle authentication for the mobile app?

AI:  Let me investigate your current auth setup...
     [Analyzes codebase]

     I see you're using session-based auth for the web app.
     For mobile, we have three main options:

     1. JWT tokens (stateless, works offline)
     2. OAuth2 (if you need third-party login)
     3. Extend current sessions (simpler, but requires connectivity)

     Your API already has CORS configured. Which direction interests you?

You: Let's go with JWT.

AI:  That's a decision worth keeping. Want me to start a change called
     add-jwt-auth? Just the change folder, nothing else yet.

You: Yes.

AI:  Started openspec/changes/add-jwt-auth/. Say the word and I'll
     write the proposal, specs, and tasks from what we just worked out.
```

**Tips:**
- Use when requirements are unclear or you need to investigate
- It never writes code, and writes nothing else unless you ask, or say yes when it offers
- Good for comparing multiple approaches before deciding
- Can read files and search the codebase

---

### `/openspec-new-change`

Start a new change scaffold. Creates the change folder and waits for you to generate artifacts with `/openspec-continue-change` or `/openspec-ff-change`.

This command is part of the expanded workflow set (not included in the default `core` profile).

**Syntax:**
```
/openspec-new-change [change-name] [--schema <schema-name>]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Name for the change folder (prompted if not provided) |
| `--schema` | No | Workflow schema to use (default: from config or `spec-driven`) |

**What it does:**
- Creates `openspec/changes/<change-name>/` directory
- Creates `.openspec.yaml` metadata file in the change folder
- Shows the first artifact template ready for creation
- Prompts for change name and schema if not provided

**What it creates:**
```
openspec/changes/<change-name>/
└── .openspec.yaml    # Change metadata (schema, created date)
```

**Example:**
```
You: /openspec-new-change add-dark-mode

AI:  Created openspec/changes/add-dark-mode/
     Schema: spec-driven

     Ready to create: proposal
     Use /openspec-continue-change to create it, or /openspec-ff-change to create all artifacts.
```

**Tips:**
- Use descriptive names: `add-feature`, `fix-bug`, `refactor-module`
- Avoid generic names like `update`, `changes`, `wip`
- Schema can also be set in project config (`openspec/config.yaml`)

---

### `/openspec-continue-change`

Create the next artifact in the dependency chain. Creates one artifact at a time for incremental progress.

**Syntax:**
```
/openspec-continue-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to continue (inferred from context if not provided) |

**What it does:**
- Queries the artifact dependency graph
- Shows which artifacts are ready vs blocked
- Creates the first ready artifact
- Reads dependency files for context
- Shows what becomes available after creation

**Example:**
```
You: /openspec-continue-change

AI:  Change: add-dark-mode

     Artifact status:
     ✓ proposal    (done)
     ◆ specs       (ready)
     ◆ design      (ready)
     ○ tasks       (blocked - needs: specs, design)

     Creating specs...

     [Reads proposal.md, creates specs based on requirements]

     ✓ Created openspec/changes/add-dark-mode/specs/ui/spec.md

     Now available: design
     Run /openspec-continue-change to create the next artifact.
```

**Tips:**
- Use when you want to review each artifact before proceeding
- Good for complex changes where you want control
- Multiple artifacts may become ready simultaneously
- You can edit created artifacts before continuing

---

### `/openspec-ff-change`

Fast-forward through artifact creation. Creates all planning artifacts at once.

**Syntax:**
```
/openspec-ff-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to fast-forward (inferred from context if not provided) |

**What it does:**
- Creates all artifacts in dependency order
- Tracks progress via todo list
- Stops when all `apply-required` artifacts are complete
- Reads each dependency before creating the next artifact

**Example:**
```
You: /openspec-ff-change add-dark-mode

AI:  Fast-forwarding add-dark-mode...

     ✓ Creating proposal.md
     ✓ Creating specs/ui/spec.md
     ✓ Creating design.md
     ✓ Creating tasks.md

     All planning artifacts complete!
     Ready for implementation. Run /openspec-apply-change to begin.
```

**Tips:**
- Use when you have a clear picture of what you're building
- Faster than `/openspec-continue-change` for straightforward changes
- You can still edit artifacts afterward
- Good for small to medium features

---

### `/openspec-apply-change`

Implement tasks from the change. Works through the task list, writing code and checking off items.

**Syntax:**
```
/openspec-apply-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to implement (inferred from context if not provided) |

**What it does:**
- Reads `tasks.md` and identifies incomplete tasks
- Works through tasks one by one
- Writes code, creates files, runs tests as needed
- Marks tasks complete with checkboxes `[x]`

**Example:**
```
You: /openspec-apply-change

AI:  Implementing add-dark-mode...

     Reading tasks.md:
     - [ ] 1.1 Create ThemeContext
     - [ ] 1.2 Add CSS custom properties
     - [ ] 1.3 Implement localStorage persistence

     Working on 1.1: Create ThemeContext...
     [Creates src/context/ThemeContext.tsx]

     ✓ 1.1 Complete

     Working on 1.2: Add CSS custom properties...
     [Updates src/styles/globals.css]

     ✓ 1.2 Complete
     ...
```

**Tips:**
- Can resume where you left off if interrupted
- Use for parallel changes by specifying the change name
- Completion state is tracked in `tasks.md` checkboxes

---

### `/openspec-update-change`

Revise a change's existing planning artifacts and keep them coherent with one another. Planning artifacts only - it never edits code.

**Syntax:**
```
/openspec-update-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to update (inferred from context if not provided) |

**What it does:**
- Reads the change's artifacts via `openspec status --change <name> --json`
- Applies your requested revision, or reviews the artifacts for contradictions if you didn't name one
- Reconciles the other existing artifacts in any direction (a design edit may ripple back to the proposal)
- Confirms every edit with you before writing, one artifact at a time
- Ends by recommending the next step: `/openspec-continue-change` (unstarted artifacts), `/openspec-apply-change` (carry a revised plan into code), or `/openspec-archive-change` (all done)

**Missing files:**

- For a glob artifact such as `specs/**/*.md` with at least one existing file, update can propose a missing companion file. It uses the schema's instructions and asks you to confirm the concrete path before creating it.
- Artifacts with no files yet remain with `/openspec-continue-change`. Intentionally skipped artifacts stay untouched.
- New files must stay inside the change directory. If a file appears at the confirmed path before creation, update stops instead of overwriting it.

**Example:**
```
You: /openspec-update-change add-dark-mode - we're storing the theme in a cookie now, not localStorage

AI:  Reading add-dark-mode artifacts...

     The design references localStorage in two places; tasks 1.3 covers
     localStorage persistence; the proposal doesn't mention storage.

     Proposed revisions:
     1. design.md - swap localStorage decision for cookie storage
     2. tasks.md - reword task 1.3 to cookie persistence

     Apply revision 1? (design.md)
```

**Tips:**
- It won't start an artifact with no existing files. Enable `/openspec-continue-change` for that, or use `openspec status` and `openspec instructions` if that optional workflow isn't installed.
- If the change was already implemented, follow up with `/openspec-apply-change` so the code matches the revised plan
- If your revision changes the *intent* of the change, start fresh with a new change instead (see [When to Update vs. Start Fresh](opsx.md#when-to-update-vs-start-fresh))

---

### `/openspec-verify-change`

Validate that implementation matches your change artifacts. Checks completeness, correctness, and coherence.

**Syntax:**
```
/openspec-verify-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to verify (inferred from context if not provided) |

**What it does:**
- Checks three dimensions of implementation quality
- Searches codebase for implementation evidence
- Reports issues categorized as CRITICAL, WARNING, or SUGGESTION
- Does not block archive, but surfaces issues

**Verification dimensions:**

| Dimension | What it validates |
|-----------|-------------------|
| **Completeness** | All tasks done, all requirements implemented, scenarios covered |
| **Correctness** | Implementation matches spec intent, edge cases handled |
| **Coherence** | Design decisions reflected in code, patterns consistent |

**Example:**
```
You: /openspec-verify-change

AI:  Verifying add-dark-mode...

     COMPLETENESS
     ✓ All 8 tasks in tasks.md are checked
     ✓ All requirements in specs have corresponding code
     ⚠ Scenario "System preference detection" has no test coverage

     CORRECTNESS
     ✓ Implementation matches spec intent
     ✓ Edge cases from scenarios are handled
     ✓ Error states match spec definitions

     COHERENCE
     ✓ Design decisions reflected in code structure
     ✓ Naming conventions consistent with design.md
     ⚠ Design mentions "CSS variables" but implementation uses Tailwind classes

     SUMMARY
     ─────────────────────────────
     Critical issues: 0
     Warnings: 2
     Ready to archive: Yes (with warnings)

     Recommendations:
     1. Add test for system preference detection
     2. Update design.md to reflect Tailwind usage, or refactor to use CSS variables
```

**Tips:**
- Run before archiving to catch mismatches early
- Warnings don't block archive but indicate potential issues
- Good for reviewing AI's work before committing
- Can reveal drift between artifacts and implementation

---

### `/openspec-code-review`

Review changed code with project-specific context. Unlike `/openspec-verify-change`, this command can review a working tree, staged diff, branch, PR, or explicit files even when there is no OpenSpec change.

**Syntax:**
```
/openspec-code-review [target]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `target` | No | Branch, PR, diff, working tree, staged changes, file path, or review scope |

**What it does:**
- Reads project guidance such as README, AGENTS.md, OpenSpec config, docs, manifests, and CI files
- Infers stack and validation commands from local files
- Uses related OpenSpec artifacts as extra context when available
- Reports findings first, ordered by severity with file/line references
- Does not modify files unless you explicitly ask for fixes

**Tips:**
- Use before committing, opening a PR, or merging AI-generated changes
- Use `/openspec-verify-change` instead when the goal is specifically to validate a named OpenSpec change against its artifacts

---

### `/openspec-sync-specs`

**Optional command.** Merge delta specs from a change into main specs. Archive will prompt to sync if needed, so you typically don't need to run this manually.

**Syntax:**
```
/openspec-sync-specs [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to sync (inferred from context if not provided) |

**What it does:**
- Reads delta specs from change folder
- Parses ADDED/MODIFIED/REMOVED/RENAMED sections
- Merges changes into main `openspec/specs/` directory
- Preserves existing content not mentioned in delta
- Does not archive the change (remains active)

**Example:**
```text
You: /openspec-sync-specs

AI:  Syncing add-dark-mode delta specs...

     Reading: openspec/changes/add-dark-mode/specs/ui/spec.md
     Target:  openspec/specs/ui/spec.md

     Changes to apply:
     ✓ ADDED: Theme Selection requirement (2 scenarios)
     ✓ ADDED: Accessibility requirement (1 scenario)

     Merging...
     ✓ openspec/specs/ui/spec.md updated

     Change remains active. Run /openspec-archive-change when ready to complete.
```

**When to use manually:**

| Scenario | Use sync? |
|----------|-----------|
| Long-running change, want specs in main before archiving | Yes |
| Multiple parallel changes need the updated base specs | Yes |
| Want to preview/review the merge separately | Yes |
| Quick change, going straight to archive | No (archive handles it) |

**Tips:**
- Sync is intelligent, not copy-paste
- Can add scenarios to existing requirements without duplicating
- Change stays active after sync (not archived)
- Most users will never need to call this directly—archive prompts if needed

---

### `/openspec-archive-change`

Archive a completed change. Finalizes the change and moves it to the archive folder.

**Syntax:**
```
/openspec-archive-change [change-name]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Which change to archive (inferred from context if not provided) |

**What it does:**
- Checks artifact completion status
- Checks task completion (warns if incomplete)
- Offers to sync delta specs if not already synced
- Moves change folder to `openspec/changes/archive/YYYY-MM-DD-<name>/`
- Preserves all artifacts for audit trail

**Example:**
```text
You: /openspec-archive-change

AI:  Archiving add-dark-mode...

     Artifact status:
     ✓ proposal.md exists
     ✓ specs/ exists
     ✓ design.md exists
     ✓ tasks.md exists (8/8 tasks complete)

     Delta specs: Not yet synced
     → Sync now? (recommended)

You: Yes

AI:  ✓ Synced specs to openspec/specs/ui/spec.md
     ✓ Moved to openspec/changes/archive/2025-01-24-add-dark-mode/

     Change archived successfully.
```

**Tips:**
- Archive won't block on incomplete tasks, but will warn
- Delta specs can be synced during archive or beforehand
- Archived changes are preserved for history
- Use `/openspec-verify-change` first to catch issues

---

### `/openspec-bulk-archive-change`

Archive multiple completed changes at once. Handles spec conflicts between changes.

**Syntax:**
```
/openspec-bulk-archive-change [change-names...]
```

**Arguments:**
| Argument | Required | Description |
|----------|----------|-------------|
| `change-names` | No | Specific changes to archive (prompts to select if not provided) |

**What it does:**
- Lists all completed changes
- Validates each change before archiving
- Detects spec conflicts across changes
- Resolves conflicts by checking what's actually implemented
- Archives in chronological order

**Example:**
```
You: /openspec-bulk-archive-change

AI:  Found 3 completed changes:
     - add-dark-mode (8/8 tasks complete)
     - fix-login-bug (3/3 tasks complete)
     - update-footer (2/2 tasks complete)

     Checking for spec conflicts...
     ⚠ add-dark-mode and update-footer both touch specs/ui/

     Inspecting codebase to resolve...
     Both changes are implemented. Will merge in chronological order:
     1. add-dark-mode (created Jan 20)
     2. update-footer (created Jan 22)

     Archive all 3 changes?

You: Yes

AI:  ✓ Archived add-dark-mode
     ✓ Archived fix-login-bug
     ✓ Archived update-footer
     Specs merged: add-dark-mode → update-footer
```

**Tips:**
- Good for parallel work streams
- Conflict resolution is agentic (checks codebase)
- Changes are archived in order of creation
- Prompts before overwriting spec content

---

### `/openspec-onboard`

Guided onboarding through the complete BR-OpenSpec workflow. An interactive tutorial using your actual codebase.

**Syntax:**
```
/openspec-onboard
```

**What it does:**
- Walks through a complete workflow cycle with narration
- Scans your codebase for real improvement opportunities
- Creates an actual change with real artifacts
- Implements actual work (small, safe changes)
- Archives the completed change
- Explains each step as it happens

**Phases:**
1. Welcome and codebase analysis
2. Finding an improvement opportunity
3. Creating a change (`/openspec-new-change`)
4. Writing the proposal
5. Creating specs
6. Writing the design
7. Creating tasks
8. Implementing tasks (`/openspec-apply-change`)
9. Verifying implementation
10. Archiving the change
11. Summary and next steps

**Example:**
```
You: /openspec-onboard

AI:  Welcome to BR-OpenSpec!

     I'll walk you through the complete workflow using your actual codebase.
     We'll find something small to improve, create a proper change for it,
     implement it, and archive it.

     Let me scan your codebase for opportunities...

     [Analyzes codebase]

     I found a few things we could work on:
     1. Add input validation to the contact form
     2. Improve error messages in the auth flow
     3. Add loading states to async buttons

     Which interests you? (or suggest something else)
```

**Tips:**
- Best for new users learning the workflow
- Uses real code, not toy examples
- Creates a real change you can keep or discard
- Takes 15-30 minutes to complete

---

## Skill Invocation by AI Tool

BR-OpenSpec 3.0 installs the same skill directories (`openspec`, `openspec-propose`, `openspec-apply-change`, and so on) for every tool. How you invoke them depends only on your tool's skill syntax:

| Tool family | Syntax example | Example tools |
|-------------|----------------|---------------|
| Standard slash skill | `/openspec-propose`, `/openspec-apply-change`, `/openspec` | Claude Code, Cursor, Devin, GitHub Copilot, Gemini CLI, Windsurf, OpenCode, shared `.agents` target |
| Codex skills | `$openspec-propose`, `$openspec-apply-change`, `$openspec` | Codex |
| Kimi Code skills | `/skill:openspec-propose`, `/skill:openspec` | Kimi Code |

The intent is the same across tools. [How To Invoke](supported-tools.md#how-to-invoke) lists every supported tool and where its skills live.

> **Coming from 2.x?** The older `/opsx:*` command files were retired in 3.0. Running `openspec update` removes untouched legacy command files and installs the shared skills. See [Upgrade to 3.0](upgrade-to-3.md).

---

## Legacy Commands

These older "all-at-once" commands are retired. Use the BR-OpenSpec skills above (such as `/openspec-propose`, `/openspec-apply-change`, and `/openspec-archive-change`). Existing changes remain compatible.

| Legacy command | Replacement skill |
|----------------|-------------------|
| `/openspec:proposal` | `/openspec-propose` |
| `/openspec:apply` | `/openspec-apply-change` |
| `/openspec:archive` | `/openspec-archive-change` |

---

## Troubleshooting

### "Change not found"

The skill couldn't identify which change to work on.

**Solutions:**
- Specify the change name explicitly: `/openspec-apply-change add-dark-mode`
- Check that the change folder exists: `openspec list`
- Verify you're in the right project directory

### "No artifacts ready"

All artifacts are either complete or blocked by missing dependencies.

**Solutions:**
- Run `openspec status --change <name>` to see what's blocking
- Check if required artifacts exist
- Create missing dependency artifacts first

### "Schema not found"

The specified schema doesn't exist.

**Solutions:**
- List available schemas: `openspec schemas`
- Check spelling of schema name
- Create the schema if it's custom: `openspec schema init <name>`

### Skills not recognized

The AI tool doesn't recognize BR-OpenSpec skills.

**Solutions:**
- Ensure BR-OpenSpec is initialized: `openspec init`
- Regenerate skills: `openspec update`
- Check that `~/.agents/skills/openspec-*` (global scope) or `.agents/skills/openspec-*` (project scope) exists, and that linked tools (such as `.claude/skills/openspec-*`) point to it
- Restart your AI tool to pick up new skills

### Artifacts not generating properly

The AI creates incomplete or incorrect artifacts.

**Solutions:**
- Add project context in `openspec/config.yaml`
- Add per-artifact rules for specific guidance
- Provide more detail in your change description
- Use `/openspec-continue-change` instead of `/openspec-ff-change` for more control

---

## Next Steps

- [Workflows](workflows.md) - Common patterns and when to use each command
- [CLI](cli.md) - Terminal commands for management and validation
- [Customization](customization.md) - Create custom schemas and workflows
