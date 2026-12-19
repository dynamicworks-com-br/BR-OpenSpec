# BR-OpenSpec — Agent Guide

## Project Overview

BR-OpenSpec is an AI-native system for spec-driven development. It is distributed as standalone Bun-compiled binaries (`openspec install`) and as a Node.js CLI tool (`@dynamicworks/br-openspec` on npm) that helps teams align on what to build before writing code. Each change gets its own folder with a proposal, specs, design, and tasks. BR-OpenSpec 3.0 installs Agent Skills (shared under `~/.agents/skills/` globally by default, or `.agents/skills/` per project, via `skills@1.9.0`) — including the `/openspec` router skill and BR-OpenSpec's `openspec-code-review` skill — across 40+ AI coding assistants (Claude Code, Cursor, Codex, GitHub Copilot, Gemini CLI, Devin, OpenCode, and many others), plus advisory **Lifecycle Actions** declared in `openspec/config.yaml`.

The project uses its own spec-driven workflow. You will find active changes under `openspec/changes/` and archived changes under `openspec/changes/archive/`. The project's own specs live in `openspec/specs/`.

## Technology Stack

- **Runtime**: Node.js ≥22.20.0 (ESM modules only); standalone binaries compiled with Bun (`scripts/binary/`)
- **Language**: TypeScript 5.9+
- **Package Manager**: pnpm 9 (`pnpm@9.15.9`)
- **CLI Framework**: Commander.js
- **Skill Distribution**: `skills@1.9.0` (canonical `.agents/skills/` + tool symlinks + global lock)
- **Validation**: Zod
- **Config / Frontmatter**: YAML
- **Prompts**: @inquirer/prompts (must be dynamically imported — see Code Style)
- **Styling**: chalk 6, ora spinners (loaded on demand)
- **Telemetry**: PostHog (anonymous, opt-out)

## Build & Development Commands

All commands are run via pnpm:

```bash
# Install dependencies
pnpm install

# Build (compiles TypeScript to dist/ via custom build.js)
pnpm run build

# Watch mode for development
pnpm run dev

# Develop CLI locally (builds then runs bin/openspec.js)
pnpm run dev:cli

# Run tests
pnpm test

# Run tests in watch mode
pnpm run test:watch

# Run tests with coverage
pnpm run test:coverage

# Run linting
pnpm lint

# Type check without emitting
pnpm exec tsc --noEmit
```

The build script (`build.js`) cleans `dist/` and invokes `tsc` directly. There is no bundler — the published package uses the raw compiled JavaScript from `dist/`.

## Project Structure

```text
src/
  cli/           # CLI entry point (Commander.js program setup)
  commands/      # Command implementations (change, config, install-standalone, lifecycle, schema, show, spec, validate, workflow)
  core/          # Core business logic
    archive.ts
    artifact-graph/     # Artifact graph engine for workflow schemas
    available-tools.ts
    command-generation/ # Legacy command-path metadata (used for 2.x cleanup/detection)
    completions/        # Shell completion generation (bash, zsh, fish, powershell)
    config.ts           # AI tool registry, retired tools, and constants
    config-prompts.ts
    config-schema.ts
    fork-identity.ts    # BR-OpenSpec repository, package, docs, and release tag constants
    global-config.ts    # XDG-compliant global config management
    global-skills.ts    # Global (~/.agents/skills/) skill install/update via skills@1.9.0
    init.ts             # Project/global initialization command
    lifecycle-actions.ts # Lifecycle Actions parsing, validation, and hook resolution
    profile-sync-drift.ts # Safe upgrade, --dry-run planning, and released fingerprints
    profiles.ts         # Workflow profiles (core vs custom)
    project-config.ts
    project-skills.ts   # Project (.agents/skills/) skill install/update via skills@1.9.0
    retired-tools.ts    # Cleanup and messaging for retired tools (e.g., amazon-q)
    schemas/            # Zod schemas for validation
    shared/             # Shared skill generation and tool detection
    standalone-tip.ts   # One-time tip nudging npm users toward standalone binaries
    templates/          # Workflow skill templates (incl. /openspec router & code-review)
    update.ts           # Safe update + --dry-run / --json
    validation/         # Spec/change/config validation engine
    version-check.ts    # Update check for npm, standalone releases.atom, and Nix
  messages/      # Centralized Brazilian Portuguese (pt-BR) message catalog
  prompts/       # Custom prompt components (searchable multi-select)
  telemetry/     # Anonymous usage analytics (PostHog)
  ui/            # ASCII art, welcome screens, palette
  utils/         # File system, executable path, interactive mode, task progress, etc.
  index.ts       # Public API exports

scripts/
  binary/        # Standalone Bun build, install.sh, install.ps1, smoke/e2e scripts
  generate-skillssh.mjs # Generates committed skills/<name>/SKILL.md + references
  regen-parity-hashes.mjs # Updates parity hashes in skill-templates-parity.test.ts
  upstream-sync-status.mjs # Tracks upstream sync progress against .upstream-sync.json
skills/          # Generated skills.sh distribution (14 skills, incl. router & code-review)
test/            # Mirror of src/ structure; Vitest 5 tests
openspec/        # The project's own spec-driven content
  changes/       # Active and archived change proposals
  explorations/  # Design explorations
  specs/         # Living specifications
  config.yaml    # Project-level BR-OpenSpec config
schemas/         # Built-in workflow schemas (e.g., spec-driven)
docs/            # Markdown documentation (English + pt-BR)
```

## Code Style Guidelines

- **ESM only**: All imports must use `.js` extensions (e.g., `import { foo } from './bar.js'`).
- **Dynamic imports for @inquirer**: `@inquirer/core` and `@inquirer/prompts` **must** be loaded with `import()` at runtime. Static imports of these packages are forbidden by ESLint because they have side effects that can hang the Node.js event loop when stdin is piped (see issue #367). The only exception is `src/core/init.ts`, which is itself dynamically imported from the CLI startup path.
- **Cross-platform paths**: Always use `path.join()` or `path.resolve()`. Never hardcode `/` or `\`. Tests must use `path.join()` for expected path values.
- **Constants over magic strings**: Reuse existing constants (e.g., `OPENSPEC_DIR_NAME`, `AI_TOOLS`) rather than inventing new detection mechanisms.
- **Explicit lookups preferred**: Prefer explicit list lookups over pattern matching or regex when generating or tracking artifacts.
- **TypeScript strict mode**: Enabled. `any` is allowed in existing code but should be avoided in new code.
- **Conventional commits**: Use `type(scope): subject` format for commit messages.

## Testing Strategy

- **Framework**: Vitest 5.x with `globals: true`
- **Pool**: `forks` (process isolation required because tests spawn CLI child processes and make `process.cwd()` assumptions)
- **Max workers**: Capped at 4 (or via `VITEST_MAX_WORKERS` env var) to prevent runaway CPU/memory in CI
- **Test timeout**: 10 seconds default; 3 second teardown timeout
- **Coverage**: `@vitest/coverage-v8`, outputs text/json/html; excludes `dist/`, `bin/`, `test/`, config files
- **Global setup**: `vitest.setup.ts` ensures the CLI is built before tests run
- **E2E tests**: Use `test/helpers/run-cli.ts` to spawn the compiled CLI (or `OPENSPEC_TEST_BINARY` for standalone binary verification) in a child process and capture stdout/stderr
- **Mocking**: Vitest mocks are used heavily for `@inquirer/prompts`, file system modules, and UI components

## CI / CD

### GitHub Actions Workflows

- **`.github/workflows/ci.yml`**: Runs on PRs, merge groups, and pushes to `main`
  - `changes`: Path filter (`docs/**`, `assets/**`, `*.md` skip CLI matrix and run the fast `docs` job)
  - `test_matrix`: Build + test on Ubuntu (Node 22.20.0, 22, 24), macOS, and Windows (Node 22.20.0)
  - `docs`: Runs docs-claims and parity tests on docs-only PRs
  - `lint`: Build, type check (`tsc --noEmit`), lint, and verify `dist/cli/index.js` exists
  - `nix-flake-validate`: Validates Nix flake build and `pnpmDeps.hash` (only when Nix-related files change)
  - `validate-changesets`: Ensures changesets are valid for PRs
  - `required-checks-pr` / `required-checks-main`: Aggregates all required checks

- **`.github/workflows/binaries.yml`**: Builds, smoke-tests, install-checks, and publishes standalone Bun binaries (`linux-x64`, `linux-arm64`, `darwin-arm64`, `darwin-x64`, `windows-x64`) + `SHA256SUMS` to the GitHub Release for `@dynamicworks/br-openspec@X.Y.Z`

- **`.github/workflows/release-prepare.yml`**: Runs on pushes to `main`
  - Uses Changesets action to open/update a "Version Packages" PR
  - Publishes to npm (`NPM_TOKEN`) and dispatches `binaries.yml` for the published release tag
  - Requires a GitHub App token for checkout so that CI runs on the version PR

### Release Process

- Uses [Changesets](https://github.com/changesets/changesets) for versioning and changelog generation
- Run `pnpm changeset` to add a changeset
- The release PR is auto-created; merging it triggers the publish
- `pnpm run release:ci` is the publish script (verifies version then runs `changeset publish`)

## Deployment & Distribution

- **Standalone binaries**: Installed via `curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh` (macOS/Linux), `irm .../install.ps1 | iex` (Windows), or `openspec install [version]` (no Node.js required)
- **npm**: Published as `@dynamicworks/br-openspec` (`npm install -g @dynamicworks/br-openspec@latest`, requires Node.js ≥22.20.0)
- **Nix**: `flake.nix` provides packages, apps, and dev shells for `x86_64-linux`, `aarch64-linux`, `x86_64-darwin`, `aarch64-darwin`
- **Entry points**:
  - CLI: `bin/openspec.js` → `dist/cli/index.js` (and `scripts/binary/entry.mjs` for standalone builds)
  - Library: `dist/index.js` / `dist/index.d.ts`

## Security & Privacy

- **Telemetry**: Anonymous usage stats sent to PostHog. Only command names and version are tracked. No arguments, paths, content, or PII.
  - Opt-out: `export OPENSPEC_TELEMETRY=0` or `export DO_NOT_TRACK=1`
  - Opt-out via global config: `openspec config set telemetry.enabled false` (the env vars above stay hard overrides)
  - Auto-disabled in CI — `CI` set to anything other than an explicit off-value (`false`, `0`, `no`, `off`, or empty); see `src/utils/ci.ts`
- **Sensitive files**: `.env` files are gitignored. No API keys or secrets should be committed.

## Development Conventions

- **Spec-driven**: The project eats its own dog food. Changes should have a proposal and specs in `openspec/changes/` when they are significant.
- **Skills-only & scope system**: BR-OpenSpec 3.0 installs **skills only** via `skills@1.9.0` — one text per skill, stored canonically under `~/.agents/skills/` (default `global` scope, once per machine) or `.agents/skills/` (`project` scope, committed to Git), with symlinks for tools that read vendor-specific skill directories (e.g., `.claude/skills/`). Every profile (`core` or `custom`) also installs the `/openspec` router skill with its `references/` files (including `openspec-code-review`). The `delivery` global config key is retired (retained as a no-op with a retirement notice).
- **Lifecycle Actions**: Advisory workflow hooks (`change.create.before`, `change.create.completed`, `change.apply.before`, `change.apply.completed`, `change.archive.before`, `change.archive.completed`) declared under `lifecycle:` in `openspec/config.yaml`, validated by `openspec validate`, inspected via `openspec lifecycle actions`, and returned by `openspec instructions create|apply|archive --json`.
- **AI tool support**: Supported tools and symlink targets come from `src/core/config.ts` backed by `skills@1.9.0` (`src/core/project-skills.ts`, `src/core/global-skills.ts`). `src/core/command-generation/` is retained only to detect and safely clean up legacy 2.x command files (`src/core/profile-sync-drift.ts`, `src/core/retired-tools.ts`).
- **Shell completions**: New CLI commands should update completion generators in `src/core/completions/`.
- **Legacy cleanup & safe upgrades**: `openspec update` supports `--dry-run` / `--json`, compares legacy files against released upstream and BR-OpenSpec fingerprints (`src/core/released-generated-fingerprints.ts`), removes untouched legacy command files/retired tool directories (e.g., `amazon-q`), and preserves user-edited legacy files.
- **skills.sh distribution**: The committed `skills/<name>/SKILL.md` tree (14 skills, including `openspec` with `references/` and `openspec-code-review`) is generated from the workflow templates — never edit it by hand. Any change to `src/core/templates/workflows/*.ts` or `src/core/shared/skill-generation.ts` requires `pnpm build && pnpm generate:skills && pnpm regen:parity-hashes`; otherwise `test/core/templates/skillssh-parity.test.ts` and `test/core/templates/skill-templates-parity.test.ts` fail.
- **Windows awareness**: Any file system, symlink, or path logic must work on Windows. CI tests on `windows-latest` with PowerShell (and `scripts/binary/install.ps1` stays pure ASCII for PowerShell 5.1 safety).

## Useful Environment Variables

- `OPENSPEC_TELEMETRY=0` — Disable telemetry
- `DO_NOT_TRACK=1` — Disable telemetry (standard)
- `OPENSPEC_SKILLS_SCOPE=global|project` — Override default skill install scope
- `OPENSPEC_INSTALL_DIR=<path>` — Override target directory for standalone binary installation (`openspec install` / `install.sh` / `install.ps1`)
- `OPENSPEC_INSTALL_NAME=<name>` — Override binary filename in standalone installers (default `openspec` / `openspec.exe`)
- `OPENSPEC_VERSION=<x.y.z>` — Pin version for standalone installers
- `OPENSPEC_TEST_BINARY=<path>` — Run CLI E2E tests (`test/helpers/run-cli.ts`) against a compiled standalone binary
- `VITEST_MAX_WORKERS=N` — Override test parallelism
- `OPEN_SPEC_INTERACTIVE=0` — Force non-interactive mode (used in tests)
- `OPENSPEC_CONCURRENCY=N` — Max concurrent validations (default 6)
- `NO_COLOR=1` — Disable colored output (also `--no-color` flag)
- `OPENSPEC_NO_ANIMATION=1` — Disable the `openspec init` welcome animation (also `--no-animation` flag)
- `OPENSPEC_NO_COMPLETIONS=1` — Suppress the shell-completions install tip (also suppressed in CI)
- `CI` — Any value other than an explicit off-value (`false`, `0`, `no`, `off`, empty) disables telemetry, the `openspec update` version check, and the completions tip (`src/utils/ci.ts`)
- `XDG_CONFIG_HOME` — Override global config directory

## Key Files for Agents

| File | Purpose |
|------|---------|
| `src/cli/index.ts` | CLI entry point; all commands are registered here |
| `src/core/config.ts` | AI tool registry (`AI_TOOLS` constant) |
| `src/core/global-config.ts` | XDG-compliant user config |
| `src/core/profiles.ts` | Workflow profile definitions |
| `src/core/init.ts` | Project initialization logic |
| `src/core/validation/validator.ts` | Spec/change validation engine |
| `test/helpers/run-cli.ts` | E2E test helper for CLI spawning |
| `openspec/config.yaml` | This project's own OpenSpec configuration |
| `build.js` | Build script (tsc wrapper) |
| `vitest.config.ts` | Test configuration |
| `eslint.config.js` | ESLint configuration (typescript-eslint) |

## Upstream Sync Strategy (BR-OpenSpec Fork)

BR-OpenSpec is a fork of the original OpenSpec project. All user-facing messages, UI text, workflow templates, and command descriptions are maintained in Brazilian Portuguese (`pt-BR`). When syncing with upstream, follow this process:

### 1. Setup

Ensure the upstream remote is configured:
```bash
git remote add upstream https://github.com/original/openspec.git  # adjust URL as needed
git fetch upstream
```

### 2. Create a Sync Branch and Port Thematically

Do **not** run `git merge upstream/main`: BR-OpenSpec syncs thematically file by file (1 Conventional Commit in PT-BR per theme) following `.claude/commands/sync/upstream.md`, tracked via `.upstream-sync.json` and `node scripts/upstream-sync-status.mjs`.

```bash
git checkout -b sync/upstream_$(date +%Y%m%d)
node scripts/upstream-sync-status.mjs
```

### 3. Resolve Conflicts in Messages Catalog

The central message catalog lives at `src/messages/index.ts`. When merging:
- Preserve existing Portuguese translations
- Add new English keys from upstream to the appropriate sections
- Translate new keys to Brazilian Portuguese immediately
- Maintain the existing domain-based organization (CLI_DESCRIPTIONS, CLI_MESSAGES, CHANGE_MESSAGES, etc.)

### 4. Identify and Translate New User-Facing Strings

After merge, find newly introduced hardcoded English strings:
```bash
git diff upstream/main..HEAD --name-only | grep "^src/"
```

Look for new occurrences of `console.log`, `console.error`, `console.warn`, `.description(`, and `message:` in modified files. Replace them with references to `src/messages/index.ts`.

### 5. Update Project Name References

New upstream code may reference "OpenSpec" instead of "BR-OpenSpec" in user-facing text. Update these in `src/messages/index.ts` and other user-facing locations. Do NOT change: `openspec` (CLI command), `openspec-` (prefixes), `OPENSPEC_` (constants), or technical URLs.

### 6. Update Tests

Run the full test suite:
```bash
pnpm test
```

Update test expectations in `test/` to match the Portuguese translations. Only change string assertions — never test logic.

### 7. Validate

```bash
pnpm run build
pnpm exec tsc --noEmit
pnpm lint
```

### 8. Agent Command (`sync:upstream`)

The step-by-step instructions for an agent-assisted sync live in a single source of truth: `.claude/commands/sync/upstream.md` (Claude Code: `/sync:upstream`). The other agents get thin wrappers that only tell the agent to read and follow that file — edit the Claude command, never the wrappers:

- Cursor: `.cursor/commands/sync-upstream.md` (`/sync-upstream`)
- Antigravity: `.agents/workflows/sync-upstream.md` (`/sync-upstream`)
- OpenCode: `.opencode/commands/sync-upstream.md` (`/sync-upstream`)

### Key Principle

**Never leave English user-facing strings in `src/` after a sync.** All messages displayed to Brazilian users must be in `pt-BR`, centralized in `src/messages/index.ts`, and tested — **except for the reserved terms below**.

### Reserved English Terms (Never Translate)

BR-OpenSpec is PT-BR first, but the spec/change format is a protocol parsed by the tooling (`src/core/parsers/`, `src/core/validation/`). The structural markers and normative keywords are part of that protocol and MUST stay in English, in UPPERCASE, even inside Portuguese prose or examples. Only descriptive content (names, descriptions, narrative) is translated.

- **RFC 2119 keywords:** `MUST`, `MUST NOT`, `REQUIRED`, `SHALL`, `SHALL NOT`, `SHOULD`, `SHOULD NOT`, `RECOMMENDED`, `MAY`, `OPTIONAL`.
- **Delta/spec section headers:** `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, `## RENAMED Requirements`, `## Requirements`, `### Requirement:`, `#### Scenario:`.
- **Scenario clauses (Gherkin):** `WHEN`, `THEN`, `AND`, `GIVEN`, `ELSE`.
- **RENAMED helpers:** `FROM`, `TO`.
- **Change-document section headers parsed/validated by the tooling:** `## Why`, `## What Changes` (the parser extracts them by name via `findSection` and the validator requires them).
- **Artifact-scaffold section headings** (in `schemas/<schema>/templates/*.md` and the section names in `schema.yaml`): the heading *structure* of proposal/design/spec/tasks (e.g., `## Capabilities`, `### New/Modified Capabilities`, `## Impact`, `## Context`, `## Goals / Non-Goals`, `## Decisions`, task-group numbering) stays in English. Since `## Why`/`## What Changes` are protocol-locked, keeping the sibling headings English too avoids mixed-language documents and keeps the structure aligned with upstream. Only the **guidance** under them (HTML comments and descriptive prose) is translated to pt-BR. (This applies to artifact scaffolds — ordinary documentation headings in `docs/` and `README` ARE translated.)
- **Protocol & config identifiers:** YAML keys (`lifecycle:`, `schema:`, `context:`, `rules:`, `operations:`, `skillsScope`), lifecycle hook names (`change.create.before`, `change.create.completed`, `change.apply.before`, `change.apply.completed`, `change.archive.before`, `change.archive.completed`), lifecycle modes (`suggest`, `auto`), CLI subcommands/flags, and machine-readable JSON keys/error codes (e.g., `no_openspec_root`, `lifecycleError`) stay in English.

### PT-BR Terminology Glossary

To keep CLI messages, skills, and docs consistent:

- **escopo** (*scope*): where skills are installed (`global` in `~/.agents/skills/` vs `project` in `.agents/skills/`).
- **ação de lifecycle** (*lifecycle action*): an advisory hook entry declared under `lifecycle:` in `openspec/config.yaml`.
- **skill roteadora** (*router skill*): the `/openspec` skill that routes plain-language requests to the right workflow skill.

**Rule of thumb:** any UPPERCASE word that expresses a normative rule, a delta operation (ADD/REMOVE/RENAME), or a scenario clause — and any section heading or config/JSON identifier the tooling parses or validates — stays in English. Omitting `SHALL`/`MUST` from a requirement makes `openspec validate` emit a WARNING (an error only under `--strict`); translating the structural markers breaks spec/change parsing outright. Everything else that the Brazilian developer reads or writes (CLI strings, workflow-template prose, and the guidance/comments in `schemas/<schema>/schema.yaml` and `schemas/<schema>/templates/*.md`) IS translated to pt-BR. The same reserved-terms note is duplicated at the top of `src/messages/index.ts`.
