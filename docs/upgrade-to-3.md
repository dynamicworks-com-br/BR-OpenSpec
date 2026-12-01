# Upgrade to 3.0

> What changes in BR-OpenSpec 3.0 (synced with OpenSpec 2.x), and how to move a project over.

To upgrade from 2.x, update the CLI, then run `openspec update` in each project. BR-OpenSpec refreshes its built-in skills and removes old generated commands. It keeps command files you edited.

> [!WARNING]
> `update` replaces each built-in skill folder in `.agents/skills/` whole and keeps no copy. An edit you made inside one, and any file you added to it, is removed without a message. Save them first: [Skills you customized](#skills-you-customized). `openspec update --dry-run` shows what will change.

## What changes

| | 2.x | 3.0 |
|---|---|---|
| Where skills live | A copy in each tool's own folder | Global by default (`~/.agents/skills/`), or one shared project copy in `.agents/skills/` with links for tools that need them |
| Command files (`/opsx:propose`) | Installed beside the skills | Gone. Use the skills, which do the same work |
| The `delivery` setting | Skills, commands, or both | Retired: everything is skills |
| Amazon Q Developer | Prompt files and skills | Retired: it can't load skills. `update` removes its BR-OpenSpec files; use Kiro |
| Router skill | None | `/openspec` routes plain-language requests to the right workflow (including `code-review`) |
| Standalone binary | Node.js required | Single executable via `install.sh` / `install.ps1` or `openspec install` (no Node.js needed); npm installs now require Node.js 22.20.0+ |
| Lifecycle actions | None | Declarative `lifecycle:` checkpoints in `openspec/config.yaml` for Create, Apply, and Archive |

[Supported Tools](supported-tools.md#where-skills-go) shows the new layout and which tools get links.

## Upgrade a project

Commit your work first, so you can go back to it. That commit is also the only copy of any edit you made inside a skill in `.agents/skills/`. `git stash` can't hold the upgrade itself, because git can't stash a folder that became a link.

**1. Update the CLI** the way you installed it ([Updating](installation.md#updating)).

**2. Run update in each project.** In your terminal:

```bash
openspec update
```

In an interactive terminal, `openspec update` asks where to keep the project's skills:

```text
Onde o BR-OpenSpec deve manter as skills deste projeto?

❯ Manter neste projeto   Mantém as skills neste repositório.
  Mudar para global      Instala as skills globalmente, para todos os projetos desta máquina.
```

- **Keep in this project (Manter neste projeto)**: presses Enter to keep skills in `.agents/skills/` and records `skillsScope: project` in `openspec/config.yaml`. Commit `openspec/config.yaml` so teammates are not prompted again. Choose this if you use GitHub's hosted Copilot coding agent. You can switch later with `openspec init --scope global`.
- **Switch to global (Mudar para global)**: installs the skills once on your machine (`~/.agents/skills/` and linked global folders) and removes the project copies. Commit the removals; teammates pull, run `openspec update`, and confirm when offered to set up skills on their machine.

Nothing changes until you choose. In CI or from an agent there is no question: `update` refreshes the skills where they are.

**3. Commit the result.**

Running `update` again changes nothing.

> [!NOTE]
> Global skills use the same `openspec-*` directory names under `~/.agents/skills/` as upstream OpenSpec, and both CLIs share the `openspec` binary name. They cannot coexist globally on the same machine.

## If a script sets up your repos

In 2.x, `openspec init --tools claude` wrote skills into the repo. In 3.0 it installs them globally when every selected tool supports global skills. To keep them in your project repo, add `--scope project`:

```bash
openspec init --scope project --tools claude
```

## What update does

- **Project skills**: the installer writes to `.agents/skills/` and places each skill where the chosen tools can read it. On Windows it uses copies.
- **Old skill copies**: the copies earlier versions wrote into each tool's folder are removed.
- **Command files**: the command files earlier versions generated are removed.
- **Old commands you edited**: update keeps them and lists them for review.
- **Skills BR-OpenSpec installs**: refreshed in place, as every 2.x update did. An edit inside one is replaced.
- **Links**: never followed out of the project.
- **Global skills**: updated only if the project uses global skills.
- **Other changes outside the project**: `update` may change your global config and list of known projects. It removes old BR-OpenSpec prompts in `~/.codex/prompts/` only with `--force` or your confirmation.

## Old commands and their skills

Each 2.x command has a skill with the same instructions:

| 2.x command | 3.0 skill |
|---|---|
| `/opsx:propose` | `openspec-propose` |
| `/opsx:explore` | `openspec-explore` |
| `/opsx:apply` | `openspec-apply-change` |
| `/opsx:update` | `openspec-update-change` |
| `/opsx:sync` | `openspec-sync-specs` |
| `/opsx:archive` | `openspec-archive-change` |
| `/opsx:new` | `openspec-new-change` |
| `/opsx:continue` | `openspec-continue-change` |
| `/opsx:ff` | `openspec-ff-change` |
| `/opsx:verify` | `openspec-verify-change` |
| `/opsx:code-review` | `openspec-code-review` |
| `/opsx:bulk-archive` | `openspec-bulk-archive-change` |
| `/opsx:onboard` | `openspec-onboard` |

You can also invoke the `/openspec` router or ask for the work in plain words ("propose a change to add dark mode"). To invoke a skill by name, type `/openspec-propose` in Claude Code and most other tools, or `$openspec-propose` in Codex. [Supported Tools](supported-tools.md#support-matrix) lists the spelling for each tool.

## Command files you edited

`update` removes only command files that match what BR-OpenSpec (or upstream OpenSpec) generated. It keeps one you changed and lists it:

```text
Mantido 1 arquivo de comando que não corresponde ao que o BR-OpenSpec gerou (provavelmente editado):
  .claude/commands/opsx/apply.md
Mova o que valer a pena manter para a skill e depois exclua manualmente.
```

Your tool may still show a kept file as a command. Delete it once you've moved what you need.

A project set up before 1.0 has older files, such as `.claude/commands/openspec/`. When they're unchanged from an earlier release, `update` removes them without asking. Otherwise it asks first, and a non-interactive run leaves them alone. With `--force` it removes them without asking, edited or not, so back them up first.

## Skills you customized

Save edits to built-in skills before updating, along with any file you added inside a built-in skill folder. BR-OpenSpec replaces each of those folders with the instructions for your CLI's version.

To keep a customization across updates, put it somewhere `update` doesn't write:

- **Project instructions**: `context`, `rules`, `operations`, and `lifecycle` in `openspec/config.yaml` give the agent your instructions without editing a skill ([Customization](customization.md)).
- **A skill of your own**: a skill with a different name from any built-in, such as `.agents/skills/team-propose/`. `update` never touches it.

## Set up Windows for committed links

The links are committed like any other file. A teammate on Windows needs two settings to check them out as links:

**1. Turn on links in git.** In your terminal:

```bash
git config --global core.symlinks true
```

Or clone with `git clone -c core.symlinks=true <url>`.

**2. Turn on Developer Mode** in Windows settings, so links can be created.

Without these, each link checks out as a small text file. `openspec update` replaces it with a plain copy of the skill.

## Link a tool that BR-OpenSpec doesn't

Most tools read `.agents/skills/` directly. If yours reads only its own folder, [Link another tool](supported-tools.md#link-another-tool) shows the one command to point it at the shared copy.

## Teams on mixed versions

Upgrade the team's CLIs before switching a repo to global skills. Earlier CLIs only understand project skills. If teammates run different releases against the same installed skills, each update restores the instructions from that CLI's own version.

## Skills you already installed globally

**Installed the official skills with `npx skills add`?** Keep that install and run `openspec update`. It refreshes the built-in workflows for your profile in Portuguese.

**Set up global skills by hand?** Save any edits and move custom skills to their own names. Remove any links you made from the repo to your home folder before switching. Use `openspec init --scope global --tools <id>` to set up the tool's supported paths.

## Stay on 2.x

You don't have to upgrade yet. 2.x keeps working as it is. Pin it on npm in your terminal:

```bash
npm install -g @dynamicworks/br-openspec@2
```

When `openspec update` offers to upgrade the CLI, decline. To stop the offer, set `OPENSPEC_NO_UPDATE_CHECK=1`.
