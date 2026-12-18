# Lifecycle Actions

> Attach repeatable agent checks and habits to your team's BR-OpenSpec workflow without building a custom schema.

A lifecycle action is an instruction you declare in `openspec/config.yaml` and attach to a workflow hook such as creating a change, applying tasks, or archiving. When a skill runs that step, the CLI returns the matching actions so the assistant can offer or execute them in order.

Actions are advisory instructions for your coding assistant — the `openspec` CLI itself never executes shell commands or spawns agents for lifecycle hooks.

## Built-in hooks

Each of the three change stages has a `before` checkpoint and a `completed` checkpoint:

| Hook | Stage | When it fires | Delivered by |
| --- | --- | --- | --- |
| `change.create.before` | Create | Once, before creating a new change directory | `openspec instructions create --json` |
| `change.create.completed` | Create | Once, right after `openspec new change` succeeds and before planning artifacts are written | `openspec instructions create --json` |
| `change.apply.before` | Apply | Once, before implementing tasks (skipped when Apply is blocked) | `openspec instructions apply --json` |
| `change.apply.completed` | Apply | Once, after tasks complete (skipped if Apply is paused) | `openspec instructions apply --json` |
| `change.archive.before` | Archive | Once, before archiving a change (skipped if cancelled or preflight fails) | `openspec instructions archive --json` |
| `change.archive.completed` | Archive | Once, after moving the change to the archive directory | `openspec instructions archive --json` |

### Built-in workflow coverage

- **Create hooks** apply across all five creation paths: `/openspec-new-change`, `/openspec-propose`, `/openspec-ff-change`, confirmed capture from `/openspec-explore`, and `/openspec-onboard`. Resuming an existing change does not replay Create actions.
- **Apply hooks** run via `/openspec-apply-change`. An already-completed change runs only `change.apply.completed`.
- **Archive hooks** apply to `/openspec-archive-change` and per change during `/openspec-bulk-archive-change`. Completion runs after a successful archive move, even when `--skip-specs` or `skip_specs: true` skips spec syncing.
- **Initial operation list**: workflows read actions from the initial operation request so mid-flight edits do not change checkpoint ordering unpredictably.

## Custom hooks

In addition to the six built-in hooks, you can declare custom hooks whose names start with `custom.` followed by dot-separated kebab-case segments, such as `custom.security-review.completed`.

Built-in workflow skills do not trigger custom hooks on their own, so custom hooks are designed for custom skills, scripts, or CI wrappers that inspect them with:

```bash
openspec lifecycle actions --at custom.security-review.completed --json
```

## Execution modes

Each trigger selects one mode:

- **`suggest`**: the assistant presents the action's title and description, then stops and waits for your confirmation before carrying out the action or continuing to subsequent actions and file edits.
- **`auto`**: the assistant follows the action's instructions directly at the checkpoint without asking first (normal tool permissions still apply).

## Configuring `lifecycle:` in `openspec/config.yaml`

Declare reusable actions under `lifecycle.actions` and bind them to hooks under `lifecycle.triggers`:

```yaml
# openspec/config.yaml
lifecycle:
  actions:
    start-issue:
      title: Link tracking issue
      description: Confirm whether this change should reference a ticket before drafting artifacts.
      instructions: |
        Ask which ticket or issue key this change belongs to, if not already mentioned.
        Record the key in the proposal or .openspec.yaml extension metadata (x-issue).
    check-requirements:
      title: Check linked requirements before implementation
      description: Flag missing or conflicting requirements from the linked issue.
      instructions: |
        Read the change's planning artifacts and any linked issue.
        If no issue is linked, skip this action.
        Report missing or conflicting requirements and ask how to proceed.
    release-notes:
      title: Draft changelog entry
      description: Summarize user-facing behavior changes once archiving finishes.
      instructions: |
        Review the archived delta specs and write a concise bullet summary of
        user-facing changes ready for CHANGELOG or release notes.
  triggers:
    - on: change.create.before
      action: start-issue
      mode: suggest
    - on: change.apply.before
      action: check-requirements
      mode: suggest
    - on: change.archive.completed
      action: release-notes
      mode: auto
```

### Rules and constraints

- **`actions`**: keys are kebab-case action IDs (for example `check-requirements`). Each action requires a non-empty `instructions` string, and accepts optional non-empty `title` (defaults to the action ID) and `description` strings.
- **`triggers`**: ordered list of `{ on, action, mode }` entries. Actions triggered on the same hook run in trigger order.
- **No duplicate `(on, action)` pairs**: the same action cannot be attached twice to the same hook (attaching one action to multiple distinct hooks is allowed).
- **Strict keys**: unknown keys at any level (including `policy` on triggers) invalidate the entire `lifecycle:` block so mistakes never pass silently.

## Inspecting and validating configuration

Check what actions are configured without invoking any agent or modifying files:

```bash
openspec lifecycle actions
openspec lifecycle actions --at change.apply.before
openspec lifecycle actions --at change.apply.before --json
```

Validate `openspec/config.yaml` (including `lifecycle:`) in local checks or CI:

```bash
openspec validate --all
```

- `openspec lifecycle actions` exits `1` when `lifecycle:` is invalid or `--at` is an invalid hook name.
- `openspec validate --all` reports problems on a failing `config/lifecycle` item (`"type": "config"`, `"id": "lifecycle"` in `--json`) and exits `1`.
- `openspec instructions create`, `apply`, and `archive` exit `0` even if `lifecycle:` is invalid, returning `lifecycleError` in JSON (`### Erro na configuração de lifecycle` in text mode, alongside `### Ações de lifecycle` when valid) so planning and diagnostics keep working while alerting the agent to stop mutating actions.

## Using lifecycle actions with presets

A project can combine actions from [Presets](presets.md) and its own `openspec/config.yaml`:

- When both configure lifecycle actions, preset actions come before project actions in `openspec lifecycle actions`.
- Action IDs must be unique across each linked preset and the project's `config.yaml`. If both define the same action ID, BR-OpenSpec stops with an error telling you which ID collides so neither silently overrides the other.

## See also

- [Customization](customization.md#lifecycle-actions-lifecycle) - Full `config.yaml` reference
- [Presets](presets.md) - Sharing schemas, rules, guidance, and lifecycle actions across repositories
- [CLI Reference: `openspec lifecycle actions`](cli.md#openspec-lifecycle-actions) - Flags, JSON shape, and exit codes
