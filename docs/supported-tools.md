# Supported Tools

Every tool in the matrix runs the same BR-OpenSpec workflows, installed as **skills** (no separate slash-command files). Earlier 2.x versions also wrote command files — see [Upgrade to 3.0](upgrade-to-3.md) for what happens to them.

## Where Skills Go

New projects use **global (machine-wide) skills** by default when all selected tools have a global skills directory (`~/.agents/skills/` plus each linked tool's global folder).

With `--scope project`, BR-OpenSpec writes one shared copy into `.agents/skills/` and gives tools that need their own folder a link (or copy on Windows) of each skill.

A project set up with `--scope project` for Claude Code, Cursor, and Codex:

```text
my-project/
├── .agents/skills/
│   ├── .openspec-target           the tools set up here, one per line
│   ├── openspec/SKILL.md          the /openspec router skill (+ references/)
│   └── openspec-propose/SKILL.md  the one copy every tool reads
└── .claude/
    └── skills/openspec-propose    link to ../../.agents/skills/openspec-propose
```

Cursor and Codex read `.agents/skills/` themselves, so they need nothing else. Claude Code gets `.claude/skills/openspec-*`, which link to `.agents/skills/openspec-*`.

Project installs leave `skills-lock.json` alone.

`.openspec-target` is how `openspec update` knows which tools are set up and what belongs to BR-OpenSpec. Each line is one of:

| Line | Meaning |
|---|---|
| `<tool>` | A tool set up in this project, such as `cursor`. |
| `<tool> own-files` | BR-OpenSpec gave the tool links in its own folder, such as `claude own-files`. Delete that folder and `update` removes the tool. |

Vercel's `skills` package places the skills in the folders each agent reads. Windows project installs use copies. Run `openspec init --help` for the full list of supported tool IDs. Existing BR-OpenSpec IDs still work: use `claude` for Claude Code and `windsurf` (alias for `devin`) for Devin Desktop.

With global scope, tools share `~/.agents/skills/` or read from their own global skills folder. Tools without a global folder (or projects opting into GitHub's hosted Copilot coding agent) use project scope.

> [!NOTE]
> Global skills use the same `openspec-*` names under `~/.agents/skills/` as upstream OpenSpec, and both CLIs use the `openspec` command name — they cannot coexist globally on the same machine.

## Support Matrix

Invocations are shown for the apply workflow. Every workflow follows the same shape, and `/openspec` routes plain-language requests to any installed skill. The ID goes to `openspec init --tools <id>` to skip the picker ([CLI](cli.md)).

| Tool | `--tools` id | Skills | Skill invocation |
|---|---|---|---|
| Amp | `amp` | `.agents/skills/` | `/openspec-apply-change` |
| Antigravity | `antigravity` | `.agents/skills/` | `/openspec-apply-change` |
| AtomCode | `atomcode` | `.agents/skills/` | `/openspec-apply-change` |
| Auggie (Augment CLI) | `auggie` | `.agents/skills/` (also in `.augment/skills/`) | `/openspec-apply-change` |
| IBM Bob | `bob` | `.agents/skills/` (also in `.bob/skills/`) | `/openspec-apply-change` |
| Claude Code | `claude` | `.agents/skills/` (also in `.claude/skills/`) | `/openspec-apply-change` |
| Cline | `cline` | `.agents/skills/` | `/openspec-apply-change` |
| CodeArts | `codeartsagent` | `.agents/skills/` (also in `.codeartsdoer/skills/`) | `/openspec-apply-change` |
| CodeBuddy Code (CLI) | `codebuddy` | `.agents/skills/` (also in `.codebuddy/skills/`) | `/openspec-apply-change` |
| Code Studio | `codestudio` | `.agents/skills/` (also in `.codestudio/skills/`) | `/openspec-apply-change` |
| Codex | `codex` | `.agents/skills/` | `$openspec-apply-change` |
| Continue | `continue` | `.agents/skills/` (also in `.continue/skills/`) | `/openspec-apply-change` |
| CoStrict | `costrict` | `.agents/skills/` | `/openspec-apply-change` |
| Crush | `crush` | `.agents/skills/` (also in `.crush/skills/`) | `/openspec-apply-change` |
| Cursor | `cursor` | `.agents/skills/` | `/openspec-apply-change` |
| DeepSeek Harness | `dsh` | `.agents/skills/` | `/openspec-apply-change` |
| Devin Desktop (formerly Windsurf) | `devin` | `.agents/skills/` (also in `.devin/skills/`) | `/openspec-apply-change` |
| EasyCode | `easycode` | `.agents/skills/` | `/openspec-apply-change` |
| Factory Droid | `factory` | `.agents/skills/` | `/openspec-apply-change` |
| ForgeCode | `forgecode` | `.agents/skills/` (also in `.forge/skills/`) | `/openspec-apply-change` |
| Gemini CLI | `gemini` | `.agents/skills/` | `/openspec-apply-change` |
| GigaCode | `gigacode` | `.agents/skills/` | `/openspec-apply-change` |
| GitHub Copilot | `github-copilot` | `.agents/skills/` | `/openspec-apply-change` |
| Grok Build | `grok` | `.agents/skills/` (also in `.grok/skills/`) | `/openspec-apply-change` |
| GSD | `gsd` | `.agents/skills/` | ask for `openspec-apply-change` |
| Hermes Agent | `hermes` | `.agents/skills/` (also in `.hermes/skills/`) | `/openspec-apply-change` |
| iFlow | `iflow` | `.agents/skills/` (also in `.iflow/skills/`) | `/openspec-apply-change` |
| Junie | `junie` | `.agents/skills/` (also in `.junie/skills/`) | `/openspec-apply-change` |
| Kilo Code | `kilocode` | `.agents/skills/` | `/openspec-apply-change` |
| Kimi Code | `kimi` | `.agents/skills/` | `/skill:openspec-apply-change` |
| Kiro | `kiro` | `.agents/skills/` (also in `.kiro/skills/`) | `/openspec-apply-change` |
| Lingma | `lingma` | `.agents/skills/` (also in `.lingma/skills/`) | `/openspec-apply-change` |
| MiniMax Code | `minimax-code` | `.agents/skills/` (also in `.minimax/skills/`) | `/openspec-apply-change` |
| Mistral Vibe | `vibe` | `.agents/skills/` (also in `.vibe/skills/`) | `/openspec-apply-change` |
| Oh My Pi | `oh-my-pi` | `.agents/skills/` | `/openspec-apply-change` |
| OpenCode | `opencode` | `.agents/skills/` | `/openspec-apply-change` |
| Pi | `pi` | `.agents/skills/` | `/openspec-apply-change` |
| Qoder | `qoder` | `.agents/skills/` (also in `.qoder/skills/`) | `/openspec-apply-change` |
| Qwen Code | `qwen` | `.agents/skills/` (also in `.qwen/skills/`) | `/openspec-apply-change` |
| Rovo Dev CLI | `rovodev` | `.agents/skills/` (also in `.rovodev/skills/`) | ask for `openspec-apply-change` |
| Trae | `trae` | `.agents/skills/` (also in `.trae/skills/`) | `/openspec-apply-change` |
| Veai | `veai` | `.agents/skills/` | `/openspec-apply-change` |
| Warp | `warp` | `.agents/skills/` | `/openspec-apply-change` |
| ZCode | `zcode` | `.agents/skills/` (also in `.zcode/skills/`) | `/openspec-apply-change` |
| Zed Agent | `zed` | `.agents/skills/` | `/openspec-apply-change` |
| Zoo Code | `roocode` | `.agents/skills/` (also in `.roo/skills/`) | `/openspec-apply-change` |
| Other / Universal | `agents` | `.agents/skills/` | `/openspec-apply-change` |

Run `openspec init --help` to see every agent supported by the installed `skills` package as well.

## Link Another Tool

A tool that reads `.agents/skills/` needs nothing: pick `agents` at init. A tool that reads only its own folder can be pointed at the shared copy with one link. In your terminal, from the project root:

```bash
mkdir -p .mytool
ln -s ../.agents/skills .mytool/skills
```

On Windows, in Command Prompt:

```cmd
mkdir .mytool
mklink /J .mytool\skills .agents\skills
```

With global skills, make the link in your home folder instead: `ln -s ~/.agents/skills ~/.mytool/skills`.

Replace `.mytool` with your tool's folder. If the tool already has a `skills/` folder of its own, link each skill instead: `ln -s ../../.agents/skills/openspec-propose .mytool/skills/openspec-propose`.

**Committing links**: Git stores links as links. A teammate on Windows should run `git config --global core.symlinks true` (or clone with `git clone -c core.symlinks=true <url>`) and enable Developer Mode so links can be created. Otherwise each link checks out as a small text file, which `openspec update` replaces with a plain copy of the skill. A junction made with `mklink /J` is not committed as a link; recreate it on each machine.

## Per-Tool Notes

### Amazon Q Developer (retired)

BR-OpenSpec 3.0 no longer supports Amazon Q Developer: it cannot load skills, and AWS is retiring it in favor of Kiro. `openspec init --tools amazon-q` stops with that message. In a project set up for it, `openspec update` removes the prompts and skills BR-OpenSpec wrote in `.amazonq/`, and keeps and lists any you edited. Set up Kiro instead: `openspec init --tools kiro`.

### Antigravity

- **Current folder**: Antigravity v1.20.5+ reads workspace skills from `.agents/skills/`.
- **Legacy folder**: after writing replacements, BR-OpenSpec removes untouched legacy files from `.agent/` and old workflows from `.agents/workflows/`. Custom files and changed generated files stay for review.
- **Global skills**: for a machine-wide install, the `skills` package keeps Antigravity's skills in `~/.gemini/config/skills/`, linked to the shared copy (or as copies on Windows). `openspec update` keeps them current.

### Claude Code

Claude Code reads `.claude/skills/openspec-*`, which link to `.agents/skills/openspec-*` (or `~/.claude/skills/openspec-*` for global installs). Legacy command files from 2.x are removed automatically on `openspec update` unless edited. Invoke skills as `/openspec-propose` or `/openspec`.

### Cline

Skills live in the shared `.agents/skills/` folder. Workflows BR-OpenSpec wrote to `.clinerules/workflows/` before 3.0 are removed on update; your own rules there are left alone.

### Codex

- **CLI and IDE extension**: mention `$openspec-propose` with your idea, or run `/skills` to select the skill. Codex does not recognize `/openspec-propose` ([upstream issue](https://github.com/openai/codex/issues/11817)).
- **Desktop app**: open Skills in the sidebar and select `openspec-propose`.
- **Shared folder**: Codex reads the same `.agents/skills/` copy as every other tool.
- **Legacy path**: skills installed under `.codex/skills/` by older versions are migrated on the next `openspec update`.

### DeepSeek Harness

- **Project root**: DSH uses the nearest `.git` ancestor, or the current directory outside Git. Run `openspec init --tools dsh` there.
- **Old copies**: a `.dsh/skills/` copy from before 3.0 would shadow `.agents/skills/`. `openspec update` removes untouched ones and reports any you changed.

### Devin Desktop (formerly Windsurf)

- **Both agents**: Devin Desktop and Devin Local both run the shared skills. Workflows BR-OpenSpec wrote to `.devin/workflows/` before 3.0 are removed on update.
- **Rename**: `--tools windsurf` still resolves to `devin`. A project holding BR-OpenSpec files in `.windsurf/` is offered the move on the next `openspec update`.

### GitHub Copilot

- **Skills**: Copilot loads `.agents/skills/openspec-*/SKILL.md`. Invoke a skill as `/openspec-<skill>`. In the CLI, if a skill disappears while its file still exists, run `/skills reload`, then `/skills info openspec-propose`. In an IDE, restart it.
- **Old prompt files**: legacy `.github/prompts/` files written before 3.0 are removed on update.

#### GitHub Copilot cloud coding agent

GitHub's [Copilot coding agent](https://docs.github.com/en/copilot/using-github-copilot/coding-agent) runs on GitHub in a GitHub Actions environment. BR-OpenSpec can set it up to use the `openspec` CLI by generating:

- `.github/workflows/copilot-setup-steps.yml` — installs `@dynamicworks/br-openspec` in the agent's environment
- `.github/agents/openspec.agent.md` — tells the agent how to drive BR-OpenSpec

Because this writes a GitHub Actions workflow into your repository, it is **opt-in** and requires `--scope project` (hosted Copilot reads skills from the repository):

| How | Behavior |
|---|---|
| `openspec init` (interactive) | Asks whether to set up cloud files. Default is **No**. |
| `openspec init --copilot-cloud` | Sets them up without prompting (for scripts/CI). |
| `openspec init --no-copilot-cloud` | Skips them without prompting, and removes any previously generated ones. |
| `openspec update` | Never prompts. Refreshes the files only if you opted in. |

Your choice is saved in `openspec/config.yaml` as `githubCopilot.cloudAgent: true|false`.

### GSD

GSD reads BR-OpenSpec skills from `.agents/skills/`. Ask GSD to use the `openspec-<workflow>` skill. BR-OpenSpec does not write subagent definitions to `.gsd/agents/`.

### Hermes Agent

BR-OpenSpec links each skill into `.hermes/skills/`. Hermes v2026.6.5+ loads that folder once you trust the repo: run `hermes skills trust` inside the project. On older versions, add `.hermes/skills/` to `skills.external_dirs` in `~/.hermes/config.yaml`.

### MiniMax Code

Project installs use `.minimax/skills/`. Global installs use `~/.minimax/skills/`.

### Warp

Nothing is written to `.warp/`; Warp reads `.agents/skills/` directly. `WARP.md` is not created or edited.

### Other / Universal (shared `.agents` skills)

Pick `agents` for any tool that reads `.agents/skills/` and is not listed above. `AGENTS.md` is never created or edited by `openspec init`.

## Non-Interactive Setup

For CI/CD or scripted setup, use `--tools`, `--scope`, and optionally `--profile`:

```bash
# Global skills (default when all selected tools support global scope)
openspec init --tools claude,cursor

# Project-local skills committed in the repo
openspec init --scope project --tools claude,cursor

# Skip tool configuration (create openspec/ only)
openspec init --tools none

# Override profile for this init run
openspec init --profile core
```

## Generated Skill Names

BR-OpenSpec always includes the `/openspec` router skill alongside your active profile workflows:

- `openspec` (router skill, always installed, includes `references/`)
- **Core profile (default):** `openspec-propose`, `openspec-explore`, `openspec-apply-change`, `openspec-update-change`, `openspec-sync-specs`, `openspec-archive-change`
- **Additional workflows (`openspec config profile`):** `openspec-new-change`, `openspec-continue-change`, `openspec-ff-change`, `openspec-verify-change`, `openspec-code-review`, `openspec-bulk-archive-change`, `openspec-onboard`

## Related

- [Upgrade to 3.0](upgrade-to-3.md) — Moving from 2.x commands to 3.0 skills
- [CLI Reference](cli.md) — Terminal commands (`init`, `update`, `tools`, `install`)
- [Skills Reference](commands.md) — Workflow skills reference
- [Getting Started](getting-started.md) — First-time setup
