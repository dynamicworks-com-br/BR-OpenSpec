# Installation

## Install

BR-OpenSpec is available as a single standalone executable — no Node.js or other runtime required (on Alpine Linux, first run `apk add libstdc++ libgcc`).

macOS and Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh
```

Windows (PowerShell):

```powershell
irm https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.ps1 | iex
```

The installer picks the newest release whose files are all attached and the right archive for your machine, verifies it against `SHA256SUMS`, and installs it to `~/.local/bin` (Windows: `%LOCALAPPDATA%\Programs\br-openspec`, added to your user `PATH`). Set `OPENSPEC_INSTALL_DIR` to choose another folder, or `OPENSPEC_VERSION=3.0.0` to pin a release. Prefer npm or another package manager? See [Package Managers](#package-managers).

### Download by hand

Each release attaches one archive per platform:

| Platform | File |
|---|---|
| macOS 13+ (Apple Silicon / Intel) | `openspec-darwin-arm64.tar.gz` / `openspec-darwin-x64.tar.gz` |
| Linux (glibc 2.17+) | `openspec-linux-x64.tar.gz` / `openspec-linux-arm64.tar.gz` |
| Alpine 3.17+ (needs `apk add libstdc++ libgcc`) | `openspec-linux-x64-musl.tar.gz` / `openspec-linux-arm64-musl.tar.gz` |
| Windows 10+ | `openspec-windows-x64.zip` / `openspec-windows-arm64.zip` |

1. **Download** your archive from the [latest release](https://github.com/dynamicworks-com-br/BR-OpenSpec/releases/latest).
2. **Unpack** it (`tar -xzf openspec-darwin-arm64.tar.gz`, or Extract All on Windows).
3. **On macOS**, run `xattr -d com.apple.quarantine openspec` if downloaded with a browser; the install script avoids this.
4. **Move** `openspec` (`openspec.exe` on Windows) into a folder on your `PATH` (such as `~/.local/bin` or `%LOCALAPPDATA%\Programs\br-openspec`) and make it executable on Unix (`chmod +x openspec`).

### Verify a download

To verify that a release archive was built by BR-OpenSpec's release workflow, use the [GitHub CLI](https://cli.github.com):

```bash
gh attestation verify openspec-darwin-arm64.tar.gz --repo dynamicworks-com-br/BR-OpenSpec
```

The install script already verifies every download against the release's `SHA256SUMS`, so this step is optional.

## Install with your AI assistant

Rather not do this by hand? Paste the prompt below into any coding assistant that can run shell commands — Claude Code, Codex, Cursor, Gemini CLI, Copilot, and the rest of the [supported tools](supported-tools.md). It installs the CLI, initializes this project, and reports back what actually happened.

The manual steps on this page are the source of truth — the prompt just runs them for you. If your assistant stops and hands something back, that's by design: it asks before anything privileged and never edits your shell startup files. Finish those bits yourself with [Install](#install) and [Troubleshooting](troubleshooting.md).

```text
Install BR-OpenSpec in this project and set it up for me. Follow these steps
in order, and stop where a step tells you to stop.

1. INSTALL. Run `openspec --version` first. If it prints a version, BR-OpenSpec
   is already installed: run `openspec version --check`, which prints the update
   command for how it was installed when it can tell, offer to run that, and
   skip to step 3. If I installed it with a package manager, mention once that
   `openspec install` switches to the standalone install, but only switch if I
   ask; never switch it to a different install method on your own. Otherwise
   install the standalone BR-OpenSpec binary, which needs no Node.js. Show me
   the command for my OS and run it only once I confirm, then skip to step 3:
     macOS / Linux:        curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh
     Windows (PowerShell): irm https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.ps1 | iex
   If I'd rather use a package manager, or the installer fails, go to step 2.

2. PACKAGE MANAGER (only if step 1 did not install it). Run `node --version`:
   this needs Node.js 22.20.0 or higher. If Node is missing or older, say so and
   stop — don't install Node, switch versions, or reconfigure my version manager
   for me. Otherwise use whichever package manager is already on my PATH,
   preferring npm:
     npm install -g @dynamicworks/br-openspec@latest
     pnpm add -g @dynamicworks/br-openspec@latest
     bun add -g @dynamicworks/br-openspec@latest
     yarn global add @dynamicworks/br-openspec@latest   (Yarn 1.x only)
   Don't pick based on this project's lockfile — a global install has nothing to
   do with how this repo's own dependencies are installed. If none of those four
   is available, stop and tell me — don't improvise an install. (If I'm on Nix,
   point me at the Nix section of the BR-OpenSpec installation docs instead.)
   Show me the exact command and let me confirm before you run it; this installs
   software outside the project, and I may want a different package manager to
   own it.
   Stop and ask me again if the install needs sudo or admin rights, fails with a
   permissions error, or reports that its global bin directory is missing or
   unconfigured. Never edit my shell startup files (.bashrc, .zshrc, .profile,
   fish, PowerShell profile), and never run a setup command that edits them for
   me — show me the change and let me make it.

3. PATH. Run `openspec --version`. If the command isn't found, it may just be
   missing from this shell: tell me where it was installed (the standalone
   installer prints the folder, ~/.local/bin by default; a package manager has
   its own global bin folder) and how to add that folder to PATH for my shell
   and OS, then stop until I confirm. On Windows the standalone installer adds
   it for me; a new terminal picks it up. If it prints an older version than the
   one the install just reported, an earlier copy is shadowing it on PATH — tell
   me both versions instead of continuing. If I use a version manager, say so
   rather than editing PATH around it: with nvm or fnm the CLI is tied to the
   Node version that was active when you installed it, and with asdf or volta a
   shim may need regenerating.

4. INITIALIZE. Ask me which AI coding tool or tools I use and map each to an id
   from `openspec init --help` (Copilot is `github-copilot`, Zoo Code is
   `roocode`). `--tools` takes a comma-separated list, so name all of them.
   Confirm whether I want global skills (default, shared across all projects on
   this machine) or project-local skills (`--scope project`).
   `openspec init --tools <ids>` deletes untouched leftovers from older versions
   automatically — including `opsx-*.md` prompt files in my home directory
   (Codex keeps them in ~/.codex/prompts). Before running it, check for those:
   `.../commands/openspec/` folders, BR-OpenSpec marker blocks in files like
   CLAUDE.md or AGENTS.md, and home-directory `opsx-*.md` prompts. List whatever
   you find and wait for my go-ahead; if you find nothing, say so and carry on
   without asking. An existing `openspec/` folder is not a problem — init
   refreshes it and leaves my specs and changes alone.
   Confirm I'm in the right folder too: init creates `openspec/` wherever it
   runs, including inside a monorepo package.
   Then run: openspec init --tools <ids>

5. REPORT. Don't assume what should exist — tell me what init actually printed:
   how many skills it installed and where (global `~/.agents/skills/` or project
   `.agents/skills/` plus any tool links), the config file line, any "Setup
   required" note, and what to restart or reload. Finish by telling me how to
   invoke BR-OpenSpec in my tool: `/openspec-propose` in most tools,
   `$openspec-propose` in Codex, `/skill:openspec-propose` in Kimi Code, or
   `/openspec` to route any request.
```

Nothing in the prompt is vendor-specific: it's plain instructions plus the same commands documented on this page. It works on macOS, Linux, and Windows, and it deliberately stops rather than improvising when a step needs your permission. Your assistant does need to be able to run shell commands — a few IDE integrations can't.

## Package Managers

Installing with a package manager requires **Node.js 22.20.0 or higher** (check with `node --version`).

### npm

```bash
npm install -g @dynamicworks/br-openspec@latest
```

### pnpm

```bash
pnpm add -g @dynamicworks/br-openspec@latest
```

### yarn

```bash
yarn global add @dynamicworks/br-openspec@latest
```

Yarn 2 and later (Berry) removed the `global` command. On those versions, install BR-OpenSpec with the standalone installer or with npm, pnpm, or bun instead — a global CLI doesn't need to share your project's package manager.

### deno

Deno sometimes has issues parsing the `@latest` tag, so you can specify a version range while installing initially (such as `@^3.0.0`):

```bash
deno install --global \
  --allow-read --allow-write --allow-env --allow-sys=cpus,homedir --allow-net=edge.openspec.dev \
  npm:@dynamicworks/br-openspec@latest
# or
deno install --global \
  --allow-read --allow-write --allow-env --allow-sys=cpus,homedir --allow-net=edge.openspec.dev \
  npm:@dynamicworks/br-openspec@^3.0.0
```

Note: If your subcommands launch external tools, like `config edit` or `feedback`, you may need a scoped `--allow-run=<program>`.

### bun

Bun can install BR-OpenSpec globally, but the npm package runs on Node.js.
You still need Node.js 22.20.0 or higher available on `PATH`.

```bash
bun add -g @dynamicworks/br-openspec@latest
```

## Nix

Run BR-OpenSpec directly without installation:

```bash
nix run github:dynamicworks-com-br/BR-OpenSpec -- init
```

Or add it to your profile:

```bash
nix profile add github:dynamicworks-com-br/BR-OpenSpec
```

If `add` is unavailable, use `nix profile install github:dynamicworks-com-br/BR-OpenSpec` instead.

Or add to your development environment in `flake.nix`:

```nix
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    openspec.url = "github:dynamicworks-com-br/BR-OpenSpec";
  };

  outputs = { nixpkgs, openspec, ... }: {
    devShells.x86_64-linux.default = nixpkgs.legacyPackages.x86_64-linux.mkShell {
      buildInputs = [ openspec.packages.x86_64-linux.default ];
    };
  };
}
```

## Verify Installation

```bash
openspec --version
```

## Switch from npm to the standalone install

Switching is optional; npm keeps working. Your settings and projects carry over; only the program changes.

1. Run `openspec install`. It installs the standalone copy and prints the command that removes your old one.
2. Run that command, for example `npm uninstall -g @dynamicworks/br-openspec`. Until then the old copy keeps running first on your `PATH`.
3. In a new terminal, run `openspec version`. It should print `BR-OpenSpec <version> (standalone)`. If it names a package manager, another copy is still on your `PATH`: `which -a openspec` (Windows: `where.exe openspec`) lists them.

## Updating

Upgrade the CLI, then refresh your skills:

- **Standalone install**: run `openspec install` (replaces the binary in place).
- **Package manager**: `npm install -g @dynamicworks/br-openspec@latest` (or pnpm/yarn/bun equivalent).
- **Nix**: `nix profile upgrade BR-OpenSpec` (re-running `nix profile add` keeps the already-installed revision).

Then refresh your installed skills:

```bash
openspec update   # run once for global skills, or inside each project that keeps project skills
```

`openspec update` refreshes the skills for your configured tools and profile. It also checks whether a newer CLI has been published (checking GitHub releases for standalone binaries and npm for package installs) — see [CLI Reference](cli.md#openspec-update) and [Upgrade to 3.0](upgrade-to-3.md).

## Uninstalling

There's no `openspec uninstall` command, because BR-OpenSpec is just one program plus some files on disk. Removing it is a few manual steps, and nothing here touches your source code.

**1. Remove the CLI.** For the standalone install, delete `~/.local/bin/openspec` (Windows: `%LOCALAPPDATA%\Programs\br-openspec\openspec.exe`, and remove that folder from your user `PATH`). If you installed with a package manager:

```bash
npm uninstall -g @dynamicworks/br-openspec
pnpm remove -g @dynamicworks/br-openspec
yarn global remove @dynamicworks/br-openspec
bun remove -g @dynamicworks/br-openspec
```

On Nix: `nix profile remove BR-OpenSpec`.

The standalone binary also keeps, when writable, a copy of its built-in schemas under your OpenSpec data directory (`~/.local/share/openspec/binary-schemas` on macOS and Linux, `%LOCALAPPDATA%\openspec\binary-schemas` on Windows), which you can delete too.

**2. Remove BR-OpenSpec from a project (optional).** Delete the `openspec/` directory if you no longer want its specs and changes:

```bash
# Unix/macOS/Linux
rm -rf openspec/
```

```powershell
# Windows (PowerShell)
Remove-Item -Recurse -Force .\openspec
```

Think before you do this: `openspec/specs/` and `openspec/changes/archive/` are your record of how the system behaves and why it changed. If you might want that history, keep the folder (or keep it in git) even after uninstalling.

**3. Remove generated AI tool skills (optional).**

- **Global skills**: delete the `openspec` and `openspec-*` folders under `~/.agents/skills/` and their links in global tool folders like `~/.claude/skills/`.
- **Project skills**: delete the `openspec`, `openspec-*` folders and `.openspec-target` under `.agents/skills/`, plus any `openspec-*` links in per-tool folders like `.claude/skills/`. Exact paths are listed in [Supported Tools](supported-tools.md).

If you also have BR-OpenSpec marker blocks in files like `CLAUDE.md` or `AGENTS.md`, remove those blocks by hand; your own content in those files is yours to keep.

## Next Steps

After installing, initialize BR-OpenSpec in your project:

```bash
cd your-project
openspec init
```

See [Getting Started](getting-started.md) for a full walkthrough.
