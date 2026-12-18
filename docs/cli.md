# CLI Reference

The BR-OpenSpec CLI (`openspec`) provides terminal commands for project setup, validation, status inspection, and management. These commands complement the AI slash commands (like `/openspec-propose`) documented in [Commands](commands.md).

## Summary

| Category | Commands | Purpose |
|----------|----------|---------|
| **Setup** | `init`, `update`, `install`, `tools` | Initialize, update skills, manage tools, or install the standalone binary |
| **Browsing** | `list`, `view`, `show`, `version` | Explore changes, specs, and CLI version/install info |
| **Validation** | `validate` | Check changes, specs, and lifecycle config for issues |
| **Lifecycle** | `archive`, `lifecycle actions` | Finalize completed changes and inspect lifecycle checkpoints |
| **Workflow** | `status`, `instructions`, `templates`, `schemas`, `new change` | Artifact-driven workflow support |
| **Schemas** | `schema init`, `schema fork`, `schema validate`, `schema which` | Create and manage custom workflows |
| **Presets** | `preset add`, `preset update`, `preset extract` | Link, update, and extract shared project presets |
| **Config** | `config` | View and modify settings |
| **Utility** | `feedback`, `completion` | Feedback and shell integration |

---

## Human vs Agent Commands

Most CLI commands are designed for **human use** in a terminal. Some commands also support **agent/script use** via JSON output.

### Human-Only Commands

These commands are interactive and designed for terminal use:

| Command | Purpose |
|---------|---------|
| `openspec init` | Initialize project (interactive prompts) |
| `openspec view` | Interactive dashboard |
| `openspec config edit` | Open config in editor |
| `openspec feedback` | Submit feedback via GitHub |
| `openspec completion install` | Install shell completions |

### Agent-Compatible Commands

These commands support `--json` output for programmatic use by AI agents and scripts:

| Command | Human Use | Agent Use |
|---------|-----------|-----------|
| `openspec list` | Browse changes/specs | `--json` for structured data |
| `openspec show <item>` | Read content | `--json` for parsing |
| `openspec validate` | Check for issues | `--all --json` for bulk validation |
| `openspec status` | See artifact progress | `--json` for structured status; `--all --json` for every active change in one report |
| `openspec instructions` | Get next steps | `--json` for agent instructions (`create`, artifact IDs, `apply`, `archive`) |
| `openspec lifecycle actions` | Inspect configured hooks | `--at <hook> --json` for read-only lifecycle actions |
| `openspec update --dry-run` | Preview update changes | `--dry-run --json` for planned file changes |
| `openspec version` | Check version/install info | `--json` (and `--check --json`) for structured version report |
| `openspec templates` | Find template paths | `--json` for path resolution |
| `openspec schemas` | List available schemas | `--json` for schema discovery |

The JSON shape is language-neutral and matches upstream: field names, artifact
ids, statuses, diagnostic codes (`change_error`, `severity: "error"`), and issue
levels (`ERROR`, `WARNING`, `INFO`) are stable. The human-readable text carried
inside those fields is Portuguese, because BR-OpenSpec's message catalog is
pt-BR. That covers `issues[].message` from `openspec validate --json` and from
`openspec validate --archived --json`, `status[].message` from
`openspec status --all --json`, and `warning` from both
`openspec instructions --json` and `openspec show --json --diff`. Parse on the
keys and codes, never on the message text. (Some illustrative sample outputs on
this page keep English placeholder text for readability; the shipped strings are
pt-BR.)

---

## Global Options

These options work with all commands:

| Option | Description |
|--------|-------------|
| `--version`, `-V` | Show version number |
| `--no-color` | Disable color output |
| `--help`, `-h` | Display help for command |

---

## Setup Commands

### `openspec init`

Initialize BR-OpenSpec in your project. Creates the folder structure and configures AI tool integrations.

Default behavior installs **skills only** using global config defaults: profile `core` (`propose, explore, apply, update, sync, archive`, plus the `/openspec` router skill) and global scope when all selected tools have a global skills directory. See [Upgrade to 3.0](upgrade-to-3.md).

```
openspec init [path] [options]
```

Use `--language <language>` to add a language instruction to a new project's
`openspec/config.yaml`. For an existing project, edit the config's `context`
field so BR-OpenSpec never overwrites project-specific guidance.

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `path` | No | Target directory (default: current directory) |

**Options:**

| Option | Description |
|--------|-------------|
| `--tools <list>` | Configure AI tools non-interactively. Use `all`, `none`, or comma-separated list. Without `--force`, exits `1` if it would discard edited global skills |
| `--scope <scope>` | Where skills live: `global` (this machine, shared across projects; default when all chosen tools support it) or `project` (committed in `.agents/skills/`) |
| `--language <language>` | Write artifacts in this language when creating a new config |
| `--force` | Auto-cleanup legacy files and discard affected global skill edits without prompting |
| `--profile <profile>` | Override global profile for this init run (`core` or `custom`) |
| `--no-animation` | Show a static welcome screen instead of the animated one |
| `--copilot-cloud` | Set up GitHub Copilot [cloud coding-agent files](supported-tools.md#github-copilot-cloud-coding-agent) without prompting |
| `--no-copilot-cloud` | Skip GitHub Copilot cloud coding-agent files without prompting |

`--profile custom` uses whatever workflows are currently selected in global config (`openspec config profile`).

For new setups, BR-OpenSpec resolves skill scope in this order: `1. --scope` → `2. OPENSPEC_SKILLS_SCOPE` → `3. Global skillsScope setting` (defaulting to global unless a chosen tool requires project scope or hosted Copilot is enabled). Existing projects keep their repo skills unless you pass `--scope global`, which installs global skills first and then removes the project's managed copies.

The welcome animation is also skipped when the `OPENSPEC_NO_ANIMATION` environment variable is set (any value, including empty), when `NO_COLOR` is set to a non-empty value, or when the OS reduced-motion preference is enabled (macOS Reduce Motion, GNOME animations disabled).

> Run `openspec init --help` for the full list of supported tool IDs (including agents discovered via the `skills` package). See [Supported Tools](supported-tools.md) for where skills are installed.

**Examples:**

```bash
# Interactive initialization
openspec init

# Initialize in a specific directory
openspec init ./my-project

# Non-interactive: configure for Claude and Cursor
openspec init --tools claude,cursor

# Non-interactive: configure global MiniMax Code skills
openspec init --tools minimax-code

# Configure for all supported tools
openspec init --tools all

# Override profile for this run
openspec init --profile core

# Skip prompts and auto-cleanup legacy files
openspec init --force
```

**What it creates (with `--scope project`):**

```
openspec/
├── specs/              # Your specifications (source of truth)
├── changes/            # Proposed changes
└── config.yaml         # Project configuration

.agents/skills/         # Shared skills (+ .openspec-target)
.claude/skills/         # Links to .agents/skills/openspec-* (if claude selected)
```

With the default global scope, skills live in `~/.agents/skills/` (plus linked global folders like `~/.claude/skills/`) and only `openspec/` is created in the project.

---

### `openspec update`

Update BR-OpenSpec skills after upgrading the CLI. Refreshes installed skills for your current global profile and selected workflows, removes untouched legacy command files from 2.x, and preserves any command files you edited.

```
openspec update [path] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `path` | No | Target directory (default: current directory) |

**Options:**

| Option | Description |
|--------|-------------|
| `--force` | Force update even when files are up to date |
| `--dry-run` | Report what the update would change without writing anything |
| `--json` | With `--dry-run`, print the planned changes as JSON |

**Example:**

```bash
# Refresh skills after upgrading the CLI
openspec update

# Preview what update would change without writing anything
openspec update --dry-run --json
```

**Previewing an update (`--dry-run`):**

`--dry-run` reports every file `update` would add, change, or delete without writing to disk (and skips the CLI upgrade check). With `--dry-run --json`, stdout contains one JSON document with `changes`, `notes`, `failures`, `asks` (whether an interactive run would prompt; always `false` with `--force`), and optional `globalSkills` when global skill files could change (`write`: `"definite"` | `"possible"`, `changes[]` with `path`, `action`, and `edit`: `"clean"` | `"edited"` | `"unknown"`, plus optional `toolSelectionPending`). On failure, a `status` array is emitted with exit code `1`. Check both the exit code and `failures` even when `asks` is `false`.

**Edited global skills:**

When replacing or removing global skill files you have edited or BR-OpenSpec cannot verify, an interactive update asks before overwriting. Declining (or running non-interactively when confirmation is required) exits `1` without changing global or project skills; pass `--force` to discard affected global edits without changing scope.

**Switching a project to global skills:**

Run `openspec init --scope global` to move an existing project to global skills, even after saving `skillsScope: project`. When run interactively in a project that currently stores skills locally without `skillsScope: project`, `openspec update` also asks whether to keep skills in the project (writing `skillsScope: project` to `openspec/config.yaml`) or switch to global skills. Non-interactive runs keep the current scope.

**Standalone and Nix update hints:**

For standalone binary installs, `openspec update` checks GitHub Releases (only releases with `SHA256SUMS` attached) and suggests `openspec install`. For Nix store installs, it advises updating through Nix instead of npm.

---

### `openspec install`

Install the standalone `openspec` binary (runs without Node.js). Run it from a package-manager install to switch, or from an existing standalone binary to upgrade in place.

```bash
openspec install          # newest complete release
openspec install 3.0.0    # a specific release
```

- **From a package manager**: downloads and verifies the archive against `SHA256SUMS`, installs to `~/.local/bin` (Windows: `%LOCALAPPDATA%\Programs\br-openspec`), and prints the command to uninstall your old package-manager copy without removing it automatically.
- **From a standalone binary**: replaces the running executable in place, keeping its folder and filename.

---

### `openspec version`

Report the installed BR-OpenSpec version and install context (`global`, `project`, `temporary`, `source`, or `standalone`), without contacting the network unless `--check` is passed.

```bash
openspec version                 # local version and install details
openspec version --json          # structured report (schemaVersion: 1)
openspec version --check         # also check for a newer release
openspec version --check --json  # structured report with update info
```

Because `--check` is an explicit request, it runs even when telemetry is disabled (`OPENSPEC_TELEMETRY=0`, `DO_NOT_TRACK=1`, `telemetry.enabled: false`) or in CI; only `OPENSPEC_NO_UPDATE_CHECK` (or an unsafe non-HTTPS registry override for npm installs) disables it. For standalone binaries, `--check` queries GitHub Releases and only offers releases whose `SHA256SUMS` is already attached.

Upgrade the package first. Instruction files are generated by the installed CLI, so running `openspec update` against a stale install reports everything up to date without adding the workflows newer releases ship.

To make that visible, `openspec update` asks the npm registry whether a newer CLI has been published. When yours is behind, it offers to upgrade (the CLI's own messages are in Portuguese):

```text
Uma nova versão da CLI do BR-OpenSpec está disponível (v2.2.0 → v2.3.0).
  Executando a partir de: /usr/local/lib/node_modules/@dynamicworks/br-openspec
? Atualizar para v2.3.0 agora? (Y/n)
```

Answer yes and it runs `npm install -g @dynamicworks/br-openspec@latest`, then re-runs the update with the new CLI so the new workflows land in the same command. It confirms the upgrade by asking the installed binary its version rather than trusting npm's exit code, so if another install earlier on your `PATH` is still answering, it tells you instead of claiming success. Answer no and it prints the command and updates with the CLI you have. Ctrl-C stops the command.

The offer appears only in an interactive terminal, and only when npm owns the install — the one case `npm install -g` actually fixes. Everything else gets the command that matches how it was installed instead:

| How BR-OpenSpec is installed | What you get |
|---------------------------|--------------|
| Global npm install | The prompt, and the upgrade run for you — in an interactive terminal; piped output gets the printed command instead |
| Global pnpm, bun, yarn, or volta install | That manager's own command: `pnpm add -g …@latest`, `bun add -g …@latest`, `yarn global add …@latest`, or `volta install …@latest` |
| A dependency of the project | A note to update the dependency, since its package manager owns the lockfile |
| An `npx` / `dlx` cache | `npx @dynamicworks/br-openspec@latest update` — that command is the update, so there is no second step |
| A git clone | Nothing — your version is whatever the branch says |

Whenever anything is printed, it names the directory the running CLI was loaded from — the thing to check when you did upgrade but a stale shim still owns your `PATH`.

It asks the registry in `npm_config_registry` when npm exports it, and `https://registry.npmjs.org` otherwise. No `.npmrc` is read: letting file contents choose where an outbound request goes is a flow worth avoiding, and a project's `.npmrc` travels with the repository. On a private mirror, export `npm_config_registry` — or set `OPENSPEC_NO_UPDATE_CHECK` to skip the check entirely. The check is skipped when `CI` is set to anything but an explicit off-value (`false`, `0`, `no`, `off`, or empty), under `NODE_ENV=test`, and whenever `OPENSPEC_NO_UPDATE_CHECK` (any value), `DO_NOT_TRACK=1`, or `OPENSPEC_TELEMETRY=0` is set. It runs before the update and can delay it by at most 1.5 seconds — it gives up after that even when the network drops packets silently, and stays quiet when the registry is unreachable.

**How "up to date" is decided:** skill files record the version that generated
them, so BR-OpenSpec compares that against the installed CLI. Command files carry no
version stamp, so for a tool that has commands but no skills (delivery
`commands`), BR-OpenSpec compares the file contents against what it would generate
now — edits to those files count as drift and are overwritten. With delivery
`skills` or `both`, only the recorded version is checked, so a hand-edited file
whose version still matches is left alone; use `--force` to rewrite it. Either
way, generated files are BR-OpenSpec's to own — keep your own instructions
elsewhere.

---

## Browsing Commands

### `openspec list`

List changes or specs in your project.

```
openspec list [options]
```

**Options:**

| Option | Description |
|--------|-------------|
| `--specs` | List specs instead of changes |
| `--changes` | List changes (default) |
| `--sort <order>` | Sort by `recent` (default) or `name` |
| `--json` | Output as JSON |

**Examples:**

```bash
# List all active changes
openspec list

# List all specs
openspec list --specs

# JSON output for scripts
openspec list --json
```

**Output (text):**

```
Active changes:
  add-dark-mode     UI theme switching support
  fix-login-bug     Session timeout handling
```

---

### `openspec view`

Display an interactive dashboard for exploring specs and changes.

```
openspec view
```

Opens a terminal-based interface for navigating your project's specifications and changes.

---

### `openspec show`

Display details of a change or spec.

```
openspec show [item-name] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `item-name` | No | Name of change or spec (prompts if omitted) |

**Options:**

| Option | Description |
|--------|-------------|
| `--type <type>` | Specify type: `change` or `spec` (auto-detected if unambiguous) |
| `--json` | Output as JSON |
| `--no-interactive` | Disable prompts |

**Change-specific options:**

| Option | Description |
|--------|-------------|
| `--deltas-only` | Show only delta specs (JSON mode) |
| `--diff` | Append per-requirement diffs of the delta specs against the main specs (text mode), or attach `diff`/`warning` to MODIFIED deltas (JSON mode). Ignored with a warning for specs |

**Spec-specific options:**

| Option | Description |
|--------|-------------|
| `--requirements` | Show only requirements, exclude scenarios (JSON mode) |
| `--no-scenarios` | Exclude scenario content (JSON mode) |
| `-r, --requirement <id>` | Show specific requirement by 1-based index (JSON mode) |

**Examples:**

```bash
# Interactive selection
openspec show

# Show a specific change
openspec show add-dark-mode

# Show a specific spec
openspec show auth --type spec

# JSON output for parsing
openspec show add-dark-mode --json

# Proposal followed by per-requirement diffs
openspec show add-dark-mode --diff
```

For a change, `--diff` prints the proposal first, then a `Specifications Changed (diffs)` section. ADDED requirements include their full text. REMOVED requirements retain the authored Reason and Migration. RENAMED requirements show FROM and TO. MODIFIED requirements show a unified diff against the matching main requirement.

If a MODIFIED header matches only after folding case or whitespace, the output includes both the diff and a warning that archive matching is exact. If the main spec or requirement is missing, the output warns and prints the full delta block. A MODIFIED block with no textual difference prints `(no textual changes)`.

`--json --diff` keeps the same top-level shape as `--json`. A MODIFIED delta gains a `diff` string, a `warning` string, or both. Other operations are unchanged. An empty `diff` string means the main and delta blocks are textually identical. The exit code is `1` if a delta spec or a main spec cannot be read.

---

## Validation Commands

### `openspec validate`

Validate changes and specs for structural issues, and check a change's MODIFIED requirements against the main specs they would replace.

```
openspec validate [item-name] [options]
```

A change with zero spec deltas fails validation unless its `.openspec.yaml` declares `skip_specs: true` (for pure refactors, tooling, or docs work — see [Recipe 5](examples.md#recipe-5-a-refactor-with-no-behavior-change)).

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `item-name` | No | Specific item to validate (prompts if omitted) |

**Options:**

| Option | Description |
|--------|-------------|
| `--all` | Validate all changes, specs, and project `lifecycle:` config (`type: "config"`, `id: "lifecycle"`) |
| `--changes` | Validate all changes |
| `--specs` | Validate all specs |
| `--archived` | Validate that archived changes have all tasks completed (for pre-commit linting) |
| `--type <type>` | Specify type when name is ambiguous: `change` or `spec` |
| `--strict` | Enable strict validation mode: warnings become failures — a requirement with no `SHALL`/`MUST`, ambiguous task numbering, or a `## Purpose` left as a placeholder |
| `--json` | Output as JSON |
| `--concurrency <n>` | Max parallel validations (default: 6, or `OPENSPEC_CONCURRENCY` env) |
| `--no-interactive` | Disable prompts |

`--archived` is its own scope: it does not validate spec deltas (already applied at archive time), it verifies that every change under `changes/archive/` has all of its `tasks.md` checkboxes ticked, exiting non-zero if any are unchecked. This catches changes that were archived with unfinished work — handy in a pre-commit hook.

**Examples:**

```bash
# Interactive validation
openspec validate

# Validate a specific change
openspec validate add-dark-mode

# Validate all changes
openspec validate --changes

# Validate everything with JSON output (for CI/scripts)
openspec validate --all --json

# Strict validation with increased parallelism
openspec validate --all --strict --concurrency 12

# Fail if any archived change still has unchecked tasks
openspec validate --archived
```

**Output (text):**

```
Validating add-dark-mode...
  ✓ proposal.md valid
  ✓ specs/ui/spec.md valid
  ⚠ design.md: missing "Technical Approach" section

1 warning found
```

**Output (JSON):**

```json
{
  "version": "1.0.0",
  "results": {
    "changes": [
      {
        "name": "add-dark-mode",
        "valid": true,
        "warnings": ["design.md: missing 'Technical Approach' section"]
      }
    ]
  },
  "summary": {
    "total": 1,
    "valid": 1,
    "invalid": 0
  }
}
```

With `--all`, when `openspec/config.yaml` declares a `lifecycle:` block, validation also includes a `config/lifecycle` item (`"type": "config"`, `"id": "lifecycle"`, adding a `config` entry under `summary.byType`). Invalid `lifecycle:` config fails validation with `Details: openspec lifecycle actions` (in PT-BR: `Detalhes: openspec lifecycle actions`). `--changes`, `--specs`, and single-item runs never validate `lifecycle:`.

---

## Lifecycle Commands

### `openspec archive`

Archive a completed change and merge delta specs into main specs.

```
openspec archive [change-name] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `change-name` | No | Change to archive (prompts if omitted; required when nothing can answer the prompt) |

**Options:**

| Option | Description |
|--------|-------------|
| `-y, --yes` | Skip confirmation prompts. Required when nothing can answer them — an AI agent, a CI job, or any run with stdin closed |
| `--skip-specs` | Skip spec updates for one archive run. A change that permanently has no spec deltas should declare `skip_specs: true` in its `.openspec.yaml` instead — it archives with no flag |
| `--no-validate` | Skip validation (requires confirmation). Also disables capability retirement — with no validator verdict, nothing is retired |

**Examples:**

```bash
# Interactive archive (asks which change, then confirms)
openspec archive

# Archive specific change
openspec archive add-dark-mode

# Archive without prompts (agents, CI, scripts)
openspec archive add-dark-mode --yes

# Archive a tooling change that doesn't affect specs
openspec archive update-ci-config --skip-specs
```

**Retire a capability:** Add the retirement marker to the change metadata:

```yaml
# openspec/changes/retire-legacy/.openspec.yaml
schema: spec-driven
retire_capabilities: true
```

Then archive the change normally:

```bash
openspec archive retire-legacy --yes
```

**Keep your own metadata:** a top-level key starting with a lowercase `x-` is
yours. BR-OpenSpec never reads, writes or reports it, so `openspec validate
--strict` stays green on a change that carries tool-specific data:

```yaml
# openspec/changes/add-dark-mode/.openspec.yaml
schema: spec-driven
x-tracker: SB-5497
x-jiraKey: ABC-1
```

The name after the prefix is yours to choose, in any case or spelling, as long
as it is not empty and has no whitespace in it. The prefix itself is lowercase,
so `X-Tracker` is still reported. Extensions are top-level only. Any other
unrecognized top-level key is still reported as having no effect.

When the change removes the capability's last requirement, BR-OpenSpec deletes its
live `spec.md`. Other capability deltas in the same change still update their
main specs. Without the marker, archive stops before changing any files and
tells you to add it.

**What it does:**

1. Validates the change (unless `--no-validate`)
2. Prompts for confirmation (unless `--yes`)
3. Claims the archive destination before changing any main spec
4. Validates and merges the active delta specs into `openspec/specs/` — a capability whose last requirement the change removes is retired, and its spec file deleted, but only when the change's `.openspec.yaml` declares `retire_capabilities: true` next to its `schema:`
5. Moves the change folder to `openspec/changes/archive/YYYY-MM-DD-<name>/`
6. If a spec mutation or final move fails before a complete archive is secured, restores the specs and leaves or returns the change at its active path
7. If a verified fallback copy completes but staged-source cleanup fails, retains the complete archive and committed spec state for recovery

**Without a terminal:** an AI agent, a CI job, or any run with stdin closed cannot
answer step 2, so archive stops before touching anything, exits 1, and names the
command to rerun — `openspec archive <name> --yes`, carrying whatever other flags
you passed. Pass `--yes` (and the change name) up front to skip the round trip.

---

### `openspec lifecycle actions`

Inspect lifecycle actions declared under `lifecycle:` in `openspec/config.yaml` (and any linked presets). Read-only — never executes commands or modifies files. See [Lifecycle Actions](lifecycle-actions.md).

```bash
openspec lifecycle actions
openspec lifecycle actions --at change.apply.before
openspec lifecycle actions --at change.apply.before --json
```

**Options:**

| Option | Description |
|--------|-------------|
| `--at <hook>` | Filter to one built-in hook (`change.create.before`, `change.create.completed`, `change.apply.before`, `change.apply.completed`, `change.archive.before`, `change.archive.completed`) or a `custom.` hook, displaying action instructions |
| `--json` | Output structured JSON (`root: { path }`, `hooks` or `actions`, optional `presets` list, or `status` on failure) |

**JSON and exit codes:**

- Without `--at`, `--json` returns `{ root: { path }, hooks: [{ hook, actions }] }` (plus `presets: [{ name, hooks | error }]` when presets are linked).
- With `--at <hook>`, `--json` returns `{ hook, root: { path }, actions }` (with instructions, `actions: []` if no triggers match, plus `presets` when linked). Text mode shows each preset under `Preset: <name>` and prints BR-OpenSpec's `Ações de lifecycle (...)` header.
- Exits `0` when valid (including when no actions match); exits `1` on an invalid hook name (`invalid_lifecycle_hook`), invalid `lifecycle:` config (`invalid_lifecycle_config`), or broken preset links (`preset_*`).

---

## Workflow Commands

These commands support the artifact-driven OPSX workflow. They're useful for both humans checking progress and agents determining next steps.

### `openspec new change`

Create a change directory in the project's `openspec/changes/` folder.

```bash
openspec new change <name> [options]
```

Change names must use lowercase kebab-case: lowercase letters, numbers, and
single hyphens. They cannot contain spaces, underscores, uppercase letters,
consecutive hyphens, or leading/trailing hyphens. A leading number is allowed,
so you can prefix names to order or tier changes, for example `100-add-feature`
or `00001-add-auth`.

**Options:**

| Option | Description |
|--------|-------------|
| `--description <text>` | Description to add to the change's `README.md` |
| `--preset <name>` | Linked [preset](presets.md) to use (default: first linked preset in `openspec/config.yaml`). Cannot be combined with `--schema` |
| `--schema <name>` | Workflow schema to use (without a preset). Cannot be combined with `--preset` |

**Examples:**

```bash
openspec new change add-billing-api
openspec new change add-billing-api --preset lightweight-tdd
openspec new change ticket-123-add-notifications --schema spec-driven
```

When a project links presets, `.openspec.yaml` stores `preset: <name>` instead of `schema: <name>`, and the output prints a `Preset:` line below `Esquema:`. When the selected schema has no artifact that writes under `specs/` — a proposal-plus-tasks workflow, say — `new change` writes `skip_specs: true` into the change's `.openspec.yaml` for you, so the change is valid from the start. You only add the marker by hand for a change whose schema does have a specs artifact.

---

### `openspec status`

Display artifact completion status for one change or every active change.

```
openspec status [options]
```

**Options:**

| Option | Description |
|--------|-------------|
| `--change <id>` | The change to report on, by folder name |
| `--all` | Report every active change, sorted by name. Cannot be combined with `--change` |
| `--schema <name>` | Schema override (auto-detected from change's config). An unknown name is an error |
| `--json` | Output as JSON |

When active changes exist, use exactly one of `--change` or `--all`. Without either, status exits 1 and lists the available changes, even when only one exists:

```
✖ Error: Missing required option --change (or --all for every active change). Available changes:
  add-dark-mode
```

When the project has no active changes, status prints `No active changes. Create one with: openspec new change <name>` and exits 0 even without either flag. With `--json` (with or without `--all`), the same empty state is `{ "changes": [], "message": "..." }`.

**Examples:**

```bash
# Status for a specific change
openspec status --change add-dark-mode

# JSON for agent use
openspec status --change add-dark-mode --json

# Every active change, one text block each
openspec status --all

# One batch report for every active change
openspec status --all --json
```

**Output (text):**

```
Change: add-dark-mode
Schema: spec-driven
Progress: 2/4 artifacts complete

[x] proposal
[x] specs
[ ] design
[-] tasks (blocked by: design)
```

A change that declares `skip_specs: true` shows its specs stage as `[~] specs (skipped: change declares skip_specs)` and excludes it from the progress count. If the change uses a [preset](presets.md), a `Preset:` line follows `Esquema:` (`Schema:`) in text mode, and `--json` includes `"preset": "<name>"`.

With `--all`, the same block is printed once per change, separated by a blank line. A change that fails to load is printed as `✗ <change>: <error>` and the others still appear.

**Output (JSON):**

```json
{
  "changeName": "add-dark-mode",
  "schemaName": "spec-driven",
  "isPlanningComplete": false,
  "isComplete": false,
  "applyRequires": ["tasks"],
  "artifacts": [
    {"id": "proposal", "outputPath": "proposal.md", "status": "done", "requires": []},
    {"id": "specs", "outputPath": "specs/**/*.md", "status": "done", "requires": ["proposal"]},
    {"id": "design", "outputPath": "design.md", "status": "ready", "requires": ["proposal"]},
    {"id": "tasks", "outputPath": "tasks.md", "status": "blocked", "requires": ["specs", "design"], "missingDeps": ["design"]}
  ]
}
```

`isPlanningComplete` reports whether every non-skipped planning artifact exists;
skipped artifacts count as satisfied without being created. It does not report
whether implementation tasks are complete. `isComplete` is retained as a
compatibility alias with the same value.

Artifacts are listed in dependency order - a dependency never appears after
something that requires it - and artifacts that become ready at the same time
(spec-driven's `specs` and `design` both need only `proposal`) keep the order the
schema declares them rather than an alphabetical one. So the first `ready` entry
is the artifact to write next.

**Output (JSON, `--all`):**

`changes` contains the same status object for each change, sorted by change name. This example trims the per-change fields shown above:

```json
{
  "changes": [
    {
      "changeName": "add-dark-mode",
      "schemaName": "spec-driven",
      "isPlanningComplete": false,
      "isComplete": false,
      "applyRequires": ["tasks"],
      "artifacts": []
    }
  ]
}
```

If one change can't load, the batch continues. Its entry contains `changeName` and a `status` diagnostic (`[{ "severity": "error", "code": "change_error", "message": "..." }]`) while the other entries remain available. The command exits 1, including in JSON mode, so CI doesn't accept an incomplete report as successful. JSON output remains one parseable document.

**Exit codes:**

- `0`: every requested status printed; an empty `--all` report also exits 0.
- `1`: a requested change failed to load, `--change` or `--all` is missing, the two flags were combined, the change doesn't exist, or the schema override is unknown.

---

### `openspec instructions`

Get enriched instructions for creating an artifact or applying tasks. Used by AI agents to understand what to create next.

```
openspec instructions [artifact] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `artifact` | No | Artifact ID, or workflow input surface: `create`, `apply`, or `archive` |

**Options:**

| Option | Description |
|--------|-------------|
| `--change <id>` | Change name (required in non-interactive mode) |
| `--preset <name>` | Linked [preset](presets.md) to use with `create` (default: first linked preset). Cannot be combined with `--schema` |
| `--schema <name>` | Schema override (with `create`, opts out of presets) |
| `--json` | Output as JSON |

**Special cases:** Use `create` to fetch pre-creation lifecycle inputs (`root`, `lifecycle`, `lifecycleError`) before calling `openspec new change` (exits 1 with `root: null` and `code: "no_openspec_root"` when no `openspec/` directory exists). Use `apply` to get task implementation instructions and Apply lifecycle actions. Use `archive` to fetch read-only archive inputs (`context`, `operationGuidance`, and Archive lifecycle actions) for a valid change; it does not archive or mutate anything.

**Examples:**

```bash
# Get instructions for next artifact
openspec instructions --change add-dark-mode

# Get specific artifact instructions
openspec instructions design --change add-dark-mode

# Get apply/implementation instructions
openspec instructions apply --change add-dark-mode

# Get current archive operation inputs without archiving
openspec instructions archive --change add-dark-mode --json

# JSON for agent consumption
openspec instructions design --change add-dark-mode --json
```

**Output includes:**

- Template content for the artifact
- Project context and preset settings (including `Preset:` in text output and `preset` in JSON when active)
- Content from dependency artifacts
- Per-artifact rules from config
- Current project context and matching operation guidance for `apply`/`archive`
- For `create`, `apply`, and `archive`: an optional `lifecycle` object (`before`, `completed`, `handling`) when actions are triggered (`### Ações de lifecycle` in text mode), or `lifecycleError` (`message`, `issues`, `fix`) when `lifecycle:` is invalid (`### Erro na configuração de lifecycle` in text mode, still exiting `0`)

Operation inputs are read fresh from the current project on every invocation.
Project context is a required prompt-level input: agents read it and apply
relevant project facts, conventions, and constraints. Operation guidance is
optional additive advice: agents consider every entry and follow only entries
that are applicable and compatible with the built-in workflow. Both fields
remain separate from explicit user choices, CLI-controlled state, built-in
instructions, and artifact rules. Conflicting context is reported; conflicting
or inapplicable guidance is not followed and the reason is explained. These are
behavioral contracts for generated agents, not enforceable CLI checks.
`instructions archive` returns only the selected change and the optional
inputs; it does not include the static archive workflow.

For an artifact skipped via `skip_specs: true`, the output is a warning only (JSON adds `skipped`/`warning` fields) — the artifact must not be created.

---

### `openspec templates`

Show resolved template paths for all artifacts in a schema.

```
openspec templates [options]
```

**Options:**

| Option | Description |
|--------|-------------|
| `--schema <name>` | Schema to inspect (default: `spec-driven`) |
| `--json` | Output as JSON |

**Examples:**

```bash
# Show template paths for default schema
openspec templates

# Show templates for custom schema
openspec templates --schema my-workflow

# JSON for programmatic use
openspec templates --json
```

**Output (text):**

```
Schema: spec-driven

Templates:
  proposal  → ~/.openspec/schemas/spec-driven/templates/proposal.md
  specs     → ~/.openspec/schemas/spec-driven/templates/specs.md
  design    → ~/.openspec/schemas/spec-driven/templates/design.md
  tasks     → ~/.openspec/schemas/spec-driven/templates/tasks.md
```

---

### `openspec schemas`

List available workflow schemas with their descriptions and artifact flows.

```
openspec schemas [options]
```

**Options:**

| Option | Description |
|--------|-------------|
| `--json` | Output as JSON |

**Example:**

```bash
openspec schemas
```

**Output:**

```
Available schemas:

  spec-driven (package)
    The default spec-driven development workflow
    Flow: proposal → specs → design → tasks

  my-custom (project)
    Custom workflow for this project
    Flow: research → proposal → tasks
```

---

## Schema Commands

Commands for creating and managing custom workflow schemas.

### `openspec schema init`

Create a new project-local schema.

```
openspec schema init <name> [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | Yes | Schema name (kebab-case) |

**Options:**

| Option | Description |
|--------|-------------|
| `--description <text>` | Schema description |
| `--artifacts <list>` | Comma-separated artifact IDs (default: `proposal,specs,design,tasks`) |
| `--default` | Set as project default schema: writes `schema: <name>` to the existing `openspec/config.yaml` or `openspec/config.yml` (creates `openspec/config.yaml` if neither exists). New changes use this schema |
| `--no-default` | Don't prompt to set as default |
| `--force` | Overwrite existing schema |
| `--json` | Output as JSON |

Schema creation and the `--default` config update are one operation. If BR-OpenSpec cannot validate or write the config, it leaves both the config and any existing schema unchanged.

**Examples:**

```bash
# Interactive schema creation
openspec schema init research-first

# Non-interactive with specific artifacts
openspec schema init rapid \
  --description "Rapid iteration workflow" \
  --artifacts "proposal,tasks" \
  --default
```

**What it creates:**

```
openspec/schemas/<name>/
├── schema.yaml           # Schema definition
└── templates/
    ├── proposal.md       # Template for each artifact
    ├── specs.md
    ├── design.md
    └── tasks.md
```

---

### `openspec schema fork`

Copy an existing schema to your project for customization.
The forked `schema.yaml` keeps the source's comments and formatting; only `name` is updated.

```
openspec schema fork <source> [name] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `source` | Yes | Schema to copy |
| `name` | No | New schema name (default: `<source>-custom`) |

**Options:**

| Option | Description |
|--------|-------------|
| `--force` | Overwrite existing destination |
| `--json` | Output as JSON |

**Example:**

```bash
# Fork the built-in spec-driven schema
openspec schema fork spec-driven my-workflow
```

---

### `openspec schema validate`

Validate a schema's structure and templates.

```
openspec schema validate [name] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | No | Schema to validate (validates all if omitted) |

**Options:**

| Option | Description |
|--------|-------------|
| `--verbose` | Show detailed validation steps |
| `--json` | Output as JSON |

**Example:**

```bash
# Validate a specific schema
openspec schema validate my-workflow

# Validate all schemas
openspec schema validate
```

---

### `openspec schema which`

Show where a schema resolves from (useful for debugging precedence).

```
openspec schema which [name] [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `name` | No | Schema name |

**Options:**

| Option | Description |
|--------|-------------|
| `--all` | List all schemas with their sources |
| `--json` | Output as JSON |

**Example:**

```bash
# Check where a schema comes from
openspec schema which spec-driven
```

**Output:**

```
spec-driven resolves from: package
  Source: /usr/local/lib/node_modules/@dynamicworks/br-openspec/schemas/spec-driven
```

**Schema precedence:**

1. Project: `openspec/schemas/<name>/`
2. User: `~/.local/share/openspec/schemas/<name>/`
3. Package: Built-in schemas

---

## Preset Commands

Link, update, and extract shared [presets](presets.md) defined in `openspec/config.yaml`.

### `openspec preset add <preset...> <repo-or-path>`

Link one or more presets from a Git repository URL or a local directory path in `openspec/config.yaml`.

```bash
openspec preset add strict-tdd lightweight-tdd https://github.com/acme/openspec-presets
openspec preset add strict-tdd ../openspec-presets
```

- Git repositories are pinned to the latest commit `sha` on their default branch; if the repo is already linked, the existing pinned commit is reused (run `openspec preset update` first to move to a newer commit).
- Local paths are saved relative to `openspec/` (or as-is when absolute). Linking a preset from a Git repo replaces an existing local-folder link for that preset name.
- Exits `1` if the preset cannot be downloaded/validated or if its name collides with another linked preset, leaving `openspec/config.yaml` unchanged.

### `openspec preset update [repo]`

Move linked repository presets to the latest commit on each repo's default branch (`repo` narrows updates to one repository). Presets linked via `path:` stay unchanged.

```bash
openspec preset update
openspec preset update https://github.com/acme/openspec-presets
```

Prints a Markdown diff of changed presets and schemas suitable for pull requests. Exits `1` without changing `openspec/config.yaml` if a repo is unreachable or invalid.

### `openspec preset extract <preset> <path>`

Move the current project's `rules`, `operations`, `lifecycle`, and default schema into `presets/<preset>.yaml` inside `<path>` (creating `<path>` if missing), link the new preset in `openspec/config.yaml`, and switch active changes using that default schema to the preset. Project `context` stays in the project.

```bash
openspec preset extract strict-tdd ../openspec-presets
```

---

## Configuration Commands

### `openspec config`

View and modify global BR-OpenSpec configuration.

```
openspec config <subcommand> [options]
```

**Subcommands:**

| Subcommand | Description |
|------------|-------------|
| `path` | Show config file location |
| `list` | Show all current settings |
| `get <key>` | Get a specific value |
| `set <key> <value>` | Set a value |
| `unset <key>` | Remove a key |
| `reset` | Reset to defaults |
| `edit` | Open in `$EDITOR` |
| `profile [name]` | Configure workflow profile interactively or by name |

**Examples:**

```bash
# Show config file path
openspec config path

# List all settings
openspec config list

# Get a specific value
openspec config get telemetry.enabled

# Set a value (disable anonymous usage telemetry)
openspec config set telemetry.enabled false

# Set a string value explicitly
openspec config set user.name "My Name" --string

# Remove a custom setting
openspec config unset user.name

# Reset all configuration
openspec config reset --all --yes

# Edit config in your editor
openspec config edit

# Configure profile with action-based wizard
openspec config profile

# Shortcut: switch workflows to core
openspec config profile core
```

**Telemetry opt-out:** `telemetry.enabled` defaults to on when unset (opt-out model).
Set it to `false` to disable anonymous usage stats and the `openspec update` version check.
Environment variables take precedence over config: `OPENSPEC_TELEMETRY=0`, `DO_NOT_TRACK=1`,
and a truthy `CI` value (e.g. `true`/`1`/`yes`) always disable telemetry regardless of the config value.
The one-time notice about telemetry is printed on stderr, never stdout, and a `--json` run defers it
to the next readable run, so a piped payload is never contaminated.

**Retired `delivery` setting:** BR-OpenSpec 3.0 installs skills only ([Upgrade to 3.0](upgrade-to-3.md)). Setting `delivery` via `openspec config set delivery ...` is still accepted for backwards compatibility, but has no effect and prints:

```text
Nota: delivery não altera mais nada; o BR-OpenSpec 3.0 instala apenas skills.
```

**Skills scope (`skillsScope`):** Set `openspec config set skillsScope global` or `openspec config set skillsScope project` to choose the default scope for new `openspec init` runs on this machine.

`openspec config profile` starts with a current-state summary and lets you toggle which workflows are installed (always paired with the `/openspec` router skill).
If you keep current settings, no changes are written and no update prompt is shown.
Pressing `Ctrl+C` cancels cleanly and exits with code `130`.
In the workflow checklist, `[x]` means the workflow is selected in global config. To apply those selections, run `openspec update` (or confirm when prompted inside a project).

---

## Utility Commands

### `openspec feedback`

Submit feedback about BR-OpenSpec. Creates a GitHub issue.

```
openspec feedback <message> [options]
```

**Arguments:**

| Argument | Required | Description |
|----------|----------|-------------|
| `message` | Yes | Feedback summary; long text is shortened in the issue title and preserved in the body |

**Options:**

| Option | Description |
|--------|-------------|
| `--body <text>` | Additional details included after the summary |

**Requirements:** GitHub CLI (`gh`) must be installed and authenticated.

**Example:**

```bash
openspec feedback "Add support for custom artifact types" \
  --body "I'd like to define my own artifact types beyond the built-in ones."
```

---

### `openspec completion`

Manage shell completions for the BR-OpenSpec CLI.

```
openspec completion <subcommand> [shell]
```

**Subcommands:**

| Subcommand | Description |
|------------|-------------|
| `generate [shell]` | Output completion script to stdout |
| `install [shell]` | Install completion for your shell |
| `uninstall [shell]` | Remove installed completions |

**Supported shells:** `bash`, `zsh`, `fish`, `powershell`

**Examples:**

```bash
# Install completions (auto-detects shell)
openspec completion install

# Install for specific shell
openspec completion install zsh

# Generate script for manual installation (bash)
openspec completion generate bash > ~/.bash_completion.d/openspec

# Uninstall
openspec completion uninstall
```

**Windows (PowerShell):** Install completions for the current PowerShell host:

```powershell
$env:PROFILE = $PROFILE
openspec completion install powershell
. $PROFILE
```

`$env:PROFILE` tells OpenSpec which profile to configure in this session. The
installer creates missing profile directories and adds a managed block that loads
`OpenSpecCompletion.ps1`. Reloading the profile enables completions immediately.

To uninstall from the current host, run:

```powershell
$env:PROFILE = $PROFILE
openspec completion uninstall powershell
```

Restart PowerShell after uninstalling to clear completions from the current session.

Completions are opt-in. The CLI mentions them once, on stderr, the first time you
run a command in an interactive terminal, and never again — it also stays quiet
if you already have completions installed. Set `OPENSPEC_NO_COMPLETIONS=1` to
suppress that tip entirely.

---

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `1` | Error (validation failure, missing files, etc.) |

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENSPEC_TELEMETRY` | Set to `0` to disable telemetry and the `openspec update` version check (overrides `telemetry.enabled` in global config) |
| `DO_NOT_TRACK` | Set to `1` to disable telemetry and the `openspec update` version check (standard DNT signal; overrides config) |
| `OPENSPEC_CONCURRENCY` | Default concurrency for bulk validation (default: 6) |
| `EDITOR` or `VISUAL` | Editor for `openspec config edit` |
| `NO_COLOR` | Disable color output when set |
| `OPENSPEC_NO_ANIMATION` | Disable the `openspec init` welcome animation when set |
| `OPENSPEC_NO_COMPLETIONS` | Set to `1` to suppress the one-time tip about shell completions |
| `OPENSPEC_NO_UPDATE_CHECK` | Disable the `openspec update` and `openspec version --check` check for a newer published CLI when set (any value, including empty). Passive checks are also skipped in CI or `NODE_ENV=test` |
| `OPENSPEC_SKILLS_SCOPE` | Default scope for `openspec init`: `global` or `project` (overridden by `--scope`) |
| `OPENSPEC_INSTALL_DIR` | Target directory for `openspec install` and `install.sh`/`install.ps1` |
| `OPENSPEC_INSTALL_NAME` | Target filename for `openspec install` and `install.sh`/`install.ps1` |
| `OPENSPEC_VERSION` | Release version to install via `install.sh`/`install.ps1` (e.g. `3.0.0`) |
| `npm_config_registry` | Registry the npm version check asks. Must be an `https://` URL (cleartext URLs disable the check). No `.npmrc` file is read |
| `XDG_DATA_HOME` | Overrides the preset download cache directory to `$XDG_DATA_HOME/openspec/presets/` |

---

## Related Documentation

- [Commands](commands.md) - AI slash commands (`/openspec-propose`, `/openspec-apply-change`, etc.)
- [Workflows](workflows.md) - Common patterns and when to use each command
- [Customization](customization.md) - Create custom schemas and templates
- [Presets](presets.md) - Share schemas, rules, guidance, and lifecycle actions across projects
- [Lifecycle Actions](lifecycle-actions.md) - Declarative checkpoints for Create, Apply, and Archive
- [Getting Started](getting-started.md) - First-time setup guide
