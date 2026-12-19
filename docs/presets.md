# Presets

> Use the same BR-OpenSpec setup across many projects: create a preset collection, link presets at a pinned commit, and roll updates out across repositories.

A preset is a YAML file that holds a reusable BR-OpenSpec configuration: a schema, plus optional context, per-artifact rules, operation guidance, and lifecycle actions. You store presets in one place — a **preset collection** — and link them from each project that uses them.

> [!IMPORTANT]
> Everyone who works in a project must [update BR-OpenSpec](installation.md#updating) before you link a preset, and so must its CI. Older versions ignore the `presets:` field without a warning.

## Create a preset

If a project already has the setup you want to share, extract it into a preset. Otherwise, write one from scratch.

### Use your project's setup

Run this inside your project with a preset name and a folder for the preset collection:

```bash
openspec preset extract strict-tdd ../openspec-presets
```

BR-OpenSpec does three things:

- Moves your `rules`, `operations`, `lifecycle`, and default schema into the preset (moving schemas from `openspec/schemas/` or copying from your machine-wide schema directory).
- Links the new preset in your project's `openspec/config.yaml`.
- Switches active changes that use the default schema over to the preset.

Your project-specific `context` and any other schemas stay in the project.

### Write one yourself

**1. Create a preset collection.** It is a Git repository or folder with preset files under `presets/`:

```text
openspec-presets/
├── presets/
│   └── strict-tdd.yaml
└── schemas/
    └── tdd/
        ├── schema.yaml
        └── templates/
            └── ...
```

You need `schemas/` only if a preset references a [custom schema](customization.md#custom-schemas) rather than a built-in schema such as `spec-driven`.

**2. Write the preset.** Put only supported preset fields in `presets/<name>.yaml`:

```yaml
schema: spec-driven

rules:
  tasks:
    - Write a failing test before each implementation task
```

The filename determines the preset name (kebab-case, case-sensitive). Every preset must declare `schema` (`schema`, `context`, `rules`, `operations`, and `lifecycle` are the only allowed keys).

## Link a preset

> [!WARNING]
> Read a preset before you link it. Your assistant follows its instructions and runs its `auto` lifecycle actions without asking you first.

Run this in your project with one or more preset names and the collection's Git repository URL:

```bash
openspec preset add strict-tdd https://github.com/acme/openspec-presets
```

This records the link in `openspec/config.yaml` pinned to the latest commit on the repository's default branch:

```yaml
presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a7b5d4c0e9f8a1b2c3d4e5f6a7b8c9d0e
    use: [strict-tdd]
```

Commit `openspec/config.yaml`. Everyone who clones or pulls the repo gets that exact version of the preset.

### Try a preset before sharing it

Link it from a local folder while developing or testing:

```bash
openspec preset add strict-tdd ../openspec-presets
```

Edits to the preset file take effect immediately on your next command. Relative paths are stored relative to the `openspec/` directory (for example `../../openspec-presets`); absolute paths are stored as-is:

```yaml
presets:
  - path: ../../my-presets
    use: [experimental]
```

Once the preset collection is pushed to Git, run `openspec preset add` again with the repository URL to replace the local path link with a shareable `repo` + `sha` link.

## Update presets

Move your project to the latest commit of its linked preset repositories:

```bash
openspec preset update
```

This updates `sha` in `openspec/config.yaml` and prints a Markdown summary and diff suitable for a pull request description. Active changes automatically use the updated version once pulled.

If a teammate added a new preset to an already-linked repository, run `openspec preset update` before running `openspec preset add <new-preset> <repo>`, because `add` resolves against the commit already pinned in `config.yaml`.

> [!NOTE]
> Presets linked from a local `path:` stay unchanged during `openspec preset update`, and `openspec update` (which refreshes workflow skills) never touches `presets:`.

## Get presets on another machine

BR-OpenSpec downloads Git-linked presets on demand using `git` into a local cache directory:

- **macOS / Linux**: `~/.local/share/openspec/presets/` (or `$XDG_DATA_HOME/openspec/presets/`)
- **Windows**: `%LOCALAPPDATA%\openspec\presets\` (or `$XDG_DATA_HOME/openspec/presets/`)

After a teammate pulls `openspec/config.yaml`, the next BR-OpenSpec command downloads the pinned commits:

- **Private repos**: uses your existing Git credentials.
- **CI**: give CI read access to private preset collections (for example with a deploy key).
- **Agents in a sandbox**: if the coding agent has no network access, run `openspec list` once in your terminal to cache the linked commits locally.
- **Offline environments**: clone the collection repo locally and link it via `path:`.

## Choose a preset for a change

New changes use the first linked preset by default:

```bash
openspec new change add-login
```

To select another linked preset:

```bash
openspec new change add-login --preset lightweight-tdd
```

To opt out of presets for one change and use a schema directly:

```bash
openspec new change add-login --schema spec-driven
```

A change keeps its assigned `preset:` in `.openspec.yaml` until it is archived. To inspect which preset a change uses:

```bash
openspec status --change add-login
```

```text
Change: add-login
Schema: spec-driven
Preset: strict-tdd
```

Do not unlink a preset while an active change still references it; commands targeting that change stop until the preset is linked again.

## Combine a preset with your project's settings

A change merges its preset's configuration with your project's `openspec/config.yaml`:

| Setting | What a change receives |
| --- | --- |
| `schema` | The preset's schema |
| `context` | The preset's `context`, followed by the project's `context` |
| `rules` | The preset's `rules`, followed by the project's `rules` |
| `operations` | The preset's `operations` guidance, followed by the project's |
| `lifecycle` | The preset's lifecycle actions, followed by the project's |

A change created with `--schema` (and no preset) uses only your project's `config.yaml` settings.

Give preset lifecycle actions distinct kebab-case IDs (for example `acme-run-tests`). If both a preset and the project define an action with the same ID, commands stop with an error naming the conflict; inspect all configured actions with `openspec lifecycle actions`.

## Roll out presets across repositories

### Decide what goes in a preset

Split shared process from repo-specific facts:

- **In the preset**: schema, shared artifact rules, operation guidance, and organization-wide lifecycle actions.
- **In each repo's `openspec/config.yaml`**: repo-specific `context` (tech stack, local conventions) and rules that only that repository needs.

### Write one preset per workflow style

Each change uses one preset. If your team plans features and bug fixes differently, define multiple presets in the same collection and link both so every repo tracks a single commit:

```yaml
presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a7b5d4c0e9f8a1b2c3d4e5f6a7b8c9d0e
    use: [strict-tdd, lightweight-tdd]
```

Put the most common preset first so `openspec new change <name>` picks it automatically.

### Update safely across repos

A repository stays pinned to its recorded `sha` until updated via `openspec preset update`. Do not rename or delete a preset that repositories still link: `openspec preset update` fails cleanly on those repositories and leaves `openspec/config.yaml` untouched.

## Stop using presets

1. **Keep the schema.** If any active change uses a schema from your preset collection, copy that schema folder into `openspec/schemas/` in your project.
2. **Switch active changes.** In each active change's `.openspec.yaml`, replace `preset:` with `schema:`:

```yaml
schema: spec-driven
```

3. **Unlink the presets.** Remove `presets:` from `openspec/config.yaml`, copying over any `rules`, `operations`, `context`, or `lifecycle` entries you want to keep in the project.

## See also

- [CLI Reference: `openspec preset`](cli.md#preset-commands) - Detailed reference for `add`, `update`, and `extract`
- [Customization](customization.md#presets-presets) - Project config fields and schema precedence
- [Lifecycle Actions](lifecycle-actions.md) - Checkpoints and hooks that presets can bundle
