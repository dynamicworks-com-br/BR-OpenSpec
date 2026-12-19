# Plano de Sincronização BR-OpenSpec ← Fission-AI/OpenSpec (2026-12-01)

> **Status:** ✅ EXECUTADO em 2026-12-01 na branch `sync/upstream_20261201` (tag local `synced/upstream-v2.2.0`).
> **Branch:** `sync/upstream_20261201` (= `origin/sync/upstream_20261017`, já em `c794978f` / `@fission-ai/openspec@1.14.3`)
> **Fork:** `@dynamicworks/br-openspec` v2.3.0 (changesets `sync-upstream-1-11-0.md` e `sync-upstream-1-14-3.md` ainda não publicados) → alvo **3.0.0** (changeset `major`)
> **Upstream:** `c794978f` → `upstream/main` `5ef1c351f2e66fff6a15a39d61b352746afd57b0` (pós-`v2.2.0`). Releases cobertas: 1.15, 1.16, 1.17, 2.0, 2.1, 2.2.
> **89 commits:** 40 portar · 9 portar parcial · 17 absorvidos (estado líquido) · 2 adiar · 21 pular

## Contexto

O upstream fez a quebra 2.0: só skills (fim dos command files `/opsx:*` e do `delivery`), uma cópia compartilhada em `.agents/skills` com links para as ferramentas que não a leem, instalação pelo pacote npm `skills` (por projeto ou global), roteador `/openspec` com `references/`, Lifecycle Actions, binários standalone (Bun) com `openspec install`, e Node ≥ 22. O objetivo é levar o fork ao estado líquido de `5ef1c351` **sem merge**, por lotes temáticos, preservando PT-BR, a identidade do fork e o workflow `code-review`, e sem trazer código morto de commits intermediários.

Valem integralmente as regras de `AGENTS.md`, `.claude/commands/sync/upstream.md`, as decisões D1–D34 dos planos 20260731/20260901 e os adiamentos de `.upstream-sync.json`.

### Fatos verificados que corrigem o brief

| Brief | Realidade em `upstream/main` |
|---|---|
| `init/update --global`, `--use-global-skills`, `skills: global`, marcador `.openspec-global`, linhas `global <tool>` | Nada disso sobreviveu ao PR #2241. O código final usa **`init --scope global\|project`**, a env `OPENSPEC_SKILLS_SCOPE`, a chave **`skillsScope`** (em `openspec/config.yaml` e no `config.json` global) e `.agents/skills/.openspec-target` com linhas `<id>` ou `<id> own-files`. `update` não tem flag de escopo: decide sozinho (`keepsOwnSkills`) e pergunta no TTY. |
| Node ≥ 22.12.0 | `33c6f93e` sobe para 22.12.0. `ee9038a0` sobe para **≥ 22.20.0**, porque `skills@1.9.0` declara `engines.node >=22.20.0`. Portando o pacote `skills`, o piso é 22.20.0. |
| Skills instaladas offline "do pacote" | Desde `4ff226bb`, `installReleaseSkills` (`src/core/skill-installer.ts:100`) escreve os textos **compilados em `dist`** (`expectedSkillFiles`) num tmpdir e chama `installSkills(source, {telemetry:false, lockfile:false, mode})`. A árvore `skills/` do repo **não** entra no `files` do pacote; ela só serve ao `npx skills add <repo>` e ao lock global. |
| Colisão de tag `v2.0.0` | Confirmada. O `v2.0.0` local é o release do próprio fork (`c3640d8f`); o do upstream é `d12c2817`. Os `v1.*`, `v2.1.0`, `v2.1.1` e `v2.2.0` locais já são do upstream. |

### Bugs pré-existentes no fork que este porte corrige

- **B-1.** `src/core/templates/workflows/propose.ts:71,85,235,249` manda rodar `openspec context --json`, comando que o fork não tem (veio do porte `735ca9ee`). Corrigido em F2: passa a usar `openspec instructions create --json`.
- **B-2.** `PROJECT_ROOT_GUARD` (`project-root.ts:27`) promete que `openspec list --json` devolve `"root": null` fora de um projeto. O `list` do fork devolve `{changes:[],status:[{code:'list_error'}]}`, sem a chave `root` (`src/cli/index.ts:398-405`). Corrigido em F1.

---

## 1. Classificação dos 89 commits

**P** = portar · **PP** = portar parcial · **ABS** = absorvido (entra pelo estado líquido de um commit posterior) · **AD** = adiar · **PU** = pular.

| # | SHA | Assunto | Class. | Lote |
|---|---|---|---|---|
| 1 | f988c526 | docs(contributing) issue-first + `feedback` no formato do formulário de bug | PP | B1 (só `feedback.ts` e o teste, contra o `bug_report.yml` PT-BR do fork; política de contribuição e templates `.github` → PU) |
| 2 | c04f30e5 | CHANGELOG symlinks | PU | — |
| 3 | 5cec33fe | deps zod/smol-toml/ts-eslint | ABS | L1 |
| 4 | d2490453 | website deps | PU | — |
| 5 | 264afd80 | ci actions | ABS | L2 |
| 6 | 832e2cf8 | new-change nomeia o schema configurado | P | B1 |
| 7 | 15b3b50f | carregar o ora só quando há spinner | P | B1 |
| 8 | 6b156199 | verify: REMOVED pelo nome normalizado exato | P | C1 |
| 9 | c2304240 | `update --dry-run` | PP | S3 (estado líquido) |
| 10 | 1cecb722 | security vitest/vite/launch-editor | ABS | L1 |
| 11 | 56ef0ac1 | website next | PU | — |
| 12 | 31c6d1c4 | binários standalone | P | H1 (adaptado) |
| 13 | 8e0288df | Version Packages | PU | — |
| 14 | 6d04a1b5 | website favicon | PU | — |
| 15 | d68fc512 | página de instalação + archives | P | H1 + G1 |
| 16 | a6cd3bc9 | parser: fence com backticks no info string | P | A1 |
| 17 | cb1adee5 | validate: `###Requirement:` sem espaço | P | A1 |
| 18 | 6368683d | deps vite/eslint/inquirer core | ABS | L1 |
| 19 | d924004d | ci actions | ABS | L2 |
| 20 | 50949cde | website deps | PU | — |
| 21 | 0c3d1c6c | website | PU | — |
| 22 | ae7ad750 | validate falha com config.yaml inválido | P | A2 |
| 23 | 625834c8 | docs: schema da comunidade epic-driven | ABS | G1 |
| 24 | 18a75a5d | store: sugerir a store pelo nome do origin | AD | — |
| 25 | dc376098 | validate: cenário sem WHEN/GIVEN ou THEN | P | A2 |
| 26 | c4990101 | testes de store: 30 s no Windows | AD | — |
| 27 | ebdd9a53 | arquiva 19 changes do upstream | PP | G3 |
| 28 | 33c6f93e | build!: Node 22 | P | L1 |
| 29 | 05cc75f2 | zsh em `$ZDOTDIR/.zshrc` | P | B2 |
| 30 | e55e5337 | ts-eslint | ABS | L1 |
| 31 | 4abbb373 | website | PU | — |
| 32 | 27c05157 | Version Packages | PU | — |
| 33 | 2bd5bc3b | override de minimatch | ABS | L1 |
| 34 | 3e4d5f07 | deps + @types/node 22 | ABS | L1 |
| 35 | 631c911a | website | PU | — |
| 36 | ef170faa | `version --check` com telemetria desligada | P | H2 |
| 37 | c887ab07 | parser: `#` de fechamento em headings | P | A1 |
| 38 | 83053dd8 | validate: seções de requisito desconhecidas no delta | P | A2 |
| 39 | a1ae5366 | version: só oferecer standalone já publicado | P | H2 |
| 40 | 0fa4a970 | Version Packages | PU | — |
| 41 | 61d872c0 | install: CPU no Windows PowerShell | P | H1 |
| 42 | a73eabb5 | deps consolidação | ABS | L1 |
| 43 | dd92f90a | website | PU | — |
| 44 | 9ca6b77c | upgrade seguro de qualquer release + aviso do 2.0 | PP | S3 (fingerprints, sweep e command-reconcile sobrevivem; o aviso de depreciação não) |
| 45 | 579fcac5 | Version Packages | PU | — |
| 46 | 5cd4f7f2 | completion: cmd.exe não é PowerShell | P | B2 |
| 47 | a959be77 | tasks com quebra de linha | P | A3 |
| 48 | f636b47b | ci: pular CLI/binários em PR só de docs | P | L2 (adaptado) |
| 49 | d97d7e2d | feat(skills)!: skills-only em `.agents/skills` | P | S1 (textos) + S4 |
| 50 | 1e0f4c5a | teste de docs 2.0 lê o changelog | ABS | G2 |
| 51 | d12c2817 | Version Packages | PU | — |
| 52 | ea635dd2 | binários Windows rotulados | P | H1 (adaptado) |
| 53 | 85e84ce4 | chalk 6 etc. | ABS | L1 |
| 54 | 9b0a156c | ci pnpm/action-setup | ABS | L2 |
| 55 | 82a0be53 | website | PU | — |
| 56 | ee9038a0 | pacote `skills`, projeto ou global | P | S1 (remove `optional-workflow`, handoffs genéricos) + S4 + S5 |
| 57 | 8bd4b355 | Version Packages | PU | — |
| 58 | f085c850 | docs-lab: seção Upgrading | PU | — (a informação vai para G1) |
| 59 | efdf5319 | version: Homebrew/Nix não mandam usar npm | P | H2 |
| 60 | 499602e8 | validate: MODIFIED acima de 500 caracteres | P | A2 |
| 61 | 168a5eac | archive: linha em branco após `## Purpose` | P | A3 |
| 62 | a1213fcd | archive: linha quebrada iniciando com `<` | P | A3 |
| 63 | e0fdff34 | validate: frontmatter no delta | P | A2 |
| 64 | e6539de0 | archive: checar o destino antes do sync | P | C1 |
| 65 | ad0579d3 | continue → apply | P | C1 |
| 66 | 4ff226bb | skills do pacote npm, sem clone | P | S4 |
| 67 | a0993e9d | update atualiza skills do `npx skills` | P | S5 |
| 68 | 0c737dc1 | Version Packages | PU | — |
| 69 | 4abd55ce | website | PU | — |
| 70 | 1f846e64 | vitest 5.1.1 | ABS | L1 |
| 71 | 8ad4406a | roteador `/openspec` + references | P | S2 (adaptado) |
| 72 | b30672cc | install: repetir o move no Windows | P | H1 |
| 73 | f1cd852f | Version Packages | PU | — |
| 74 | dff0188f | lifecycle: fundação | PP | F1 (sem stores) |
| 75 | cd541a0c | lifecycle: checkpoints de Apply | P | F2 |
| 76 | c56078dc | lifecycle: checkpoints de Create/Archive | P | F1 (CLI `instructions create`) + F2 |
| 77 | bf31e0b5 | testes: timeouts e limpeza de temp | P | L2 |
| 78 | 7600bd66 | ci actions | ABS | L2 |
| 79 | f0f1f8f2 | website | PU | — |
| 80 | 31ef0c5e | deps de produção (skills 1.9.0) | ABS | L1/S4 |
| 81 | d0ee4513 | deps de dev | ABS | L1 |
| 82 | b4007889 | docs: uma página de comunidade | PP | G1 |
| 83 | 16e69c1e | docs: comunidade verificada | PP | G1 |
| 84 | 2e453094 | handoff update → archive + merge na CLI | P | C1 |
| 85 | 433cda3d | timeouts de store + workers no macOS | PP | L2 (só `ci.yml`; testes de store → AD) |
| 86 | 14469261 | docs `nix profile add` | P | G1 |
| 87 | 0671026b | update local não altera skills globais | P | S5 |
| 88 | 7b4b1d3b | skills não trocam passos por CLI | P | S2 |
| 89 | 5ef1c351 | lifecycle: ações após criar a change | PP | F1 (`change-utils`) + F2 (sem stores) |

---

## 2. Decisões arquiteturais

### D1 — Porte do estado líquido (pontos críticos 1 e 2)

**Cópia do arquivo final** é segura para os arquivos novos sem divergência do fork, adaptando só as mensagens: `file-view.ts`, `update-plan.ts`, `shared/generated-fingerprint.ts`, `shared/released-generated-fingerprints.ts` (byte a byte), `shared/command-reconcile.ts`, `shared/skill-links.ts`, `released-output-sweep.ts`, `retired-tools.ts`, `global-skills.ts`, `known-projects.ts`, `project-skills-scope.ts`, `project-dir.ts`, `shared/shared-skill-install.ts`, `skill-installer.ts` (com D5), `scripts/capture-released-fingerprints.mjs` (com D4).

**Merge manual** vale para os arquivos em que o fork diverge. Aplicar `git diff c794978f 5ef1c351 -- <arquivo>` sobre o arquivo do fork, pulando hunks de stores: `init.ts` (importa `planning-home`, `root-selection` e `openspec-root`, que o fork não tem), `update.ts`, `cli/index.ts`, `config.ts`, `global-config.ts`, `config-schema.ts`, `project-config.ts`, `migration.ts`, `legacy-cleanup.ts`, `profile-sync-drift.ts`, `shared/tool-detection.ts`, `shared/skill-paths.ts`, `shared/skill-content-equivalence.ts` (manter o regex PT-BR de referência dupla do Codex), `shared/skill-generation.ts`, `utils/command-references.ts`, `command-surface.ts`, `available-tools.ts`, `shared/ide-restart.ts`, `github-copilot/cloud-agent.ts`, `onboarding-commands.ts`, `ui/welcome-screen.ts`, `commands/config.ts` e os templates.

**Não portar (morto no estado final):**
- `formatCommandDeprecationNotice` / `COMMAND_DEPRECATION_URL` e o aviso no `update.ts` (9ca6b77c)
- `test/core/command-deprecation-notice.test.ts`
- `test/delivery-deprecation-docs-claims.test.ts`
- `src/core/shared/own-skill-texts.ts` (d97d7e2d → removido em ee9038a0)
- o instalador que clonava do GitHub (`RELEASE_TAG_PREFIX`, `isMissingRef`, `readableInstallError`)
- `skills/openspec/references/without-skills.md` e o `makeStale` do `router-skill.test.ts`

**Remover do fork:**
- `src/core/templates/optional-workflow.ts`
- `test/core/templates/optional-workflow.test.ts`
- `test/core/templates/profile-handoffs.test.ts` (o `test/commands/profile-handoffs.test.ts` fica)
- `test/core/shared/tool-detection-command-drift.test.ts`
- de `command-surface.ts`: `shouldGenerate*` e `shouldRemoveSkills*`
- de `shared-skill-target.ts`: `writeSharedSkillTarget`, `clearSharedSkillTarget`, `resolveSharedSkillWriters`, `resolveSharedSkillTargetOwner`, `reconcileSharedSkillTargets`
- `src/core/command-generation/artifact-path.ts`, se não sobrar chamador depois que `tools-manager`, `init` e `update` deixarem de escrever comandos

**O que segue em uso:** os adapters de comando e `getCommandTemplates` só servem a `classifyCommandFiles` (`command-reconcile.ts:118`), para reconhecer e remover command files antigos.

### D2 — Versões citadas e identidade (texto ao usuário)

- Toda menção a "OpenSpec 2.0" ou "2.1" em mensagens, templates e docs vira **"BR-OpenSpec 3.0"**. O fork salta direto de 2.3.0 para 3.0.0; não existe uma "2.1" do fork.
  - `DELIVERY_RETIRED_NOTE` (`commands/config.ts`): "Observação: `delivery` não altera mais nada; o BR-OpenSpec 3.0 instala apenas skills."
  - `delivery: X (retired in 2.0, ignored)` vira "(aposentado no 3.0, ignorado)".
  - "Removed: N command file(s) (OpenSpec 2.0 installs skills only)" segue a mesma regra.
- As páginas `docs-lab/help/upgrade-to-2.md` e `upgrade-to-2-1.md` se fundem em `docs/upgrade-to-3.md` + `docs/pt-BR/upgrade-to-3.md`. A tabela de mapeamento inclui `/opsx:code-review` → `openspec-code-review`.
- URLs: as de `openspec.dev` e `Fission-AI/OpenSpec` viram as do repo do fork. Exemplos:
  - setupNote universal (`config.ts:163`) → `https://github.com/dynamicworks-com-br/BR-OpenSpec/blob/main/docs/pt-BR/supported-tools.md#<âncora "vincular outra ferramenta">`
  - "Learn more" e "Feedback" (`update.ts:729`, `init.ts:1530`)
  - `cloud-agent.ts` passa a usar `npm install -g @dynamicworks/br-openspec`
- **Uma fonte de identidade.** Criar `src/core/fork-identity.ts` com:
  - `FORK_REPO = 'dynamicworks-com-br/BR-OpenSpec'`
  - `FORK_REPO_URL`
  - `RELEASE_TAG_PREFIX = '@dynamicworks/br-openspec@'`
  - `INSTALLER_BASE`
  - `DOCS_BASE`

  O nome do pacote continua vindo do `package.json`. Esse módulo é reutilizado por `skill-installer`, `shared-skill-target` (`isOpenSpecSource`), `version-check`, `install-standalone` e `config`. Segue a regra "constantes em vez de strings mágicas" do AGENTS.md.

### D3 — Fingerprints de releases anteriores (ponto 2)

**Como funciona hoje:**
- `fingerprintGeneratedContent` faz `sha256` de `normalizeGeneratedContent` (remove BOM, CRLF→LF, troca `generatedBy:` semver por um placeholder) e guarda os 16 primeiros hex.
- São 2.867 fingerprints e 1.130 caminhos, de `@fission-ai/openspec` 0.12.0 a 1.16.1.
- Os fingerprints decidem command files antigos (`classifyCommandFiles`), o sweep de caminhos obsoletos (`findStaleReleasedFiles`), as cópias em raízes antigas (`isRedundantLegacyCopy`), as ferramentas aposentadas (`classifySkillFile`) e os prompts do Codex em `~`.
- Skills são comparadas com a **saída atual** e sobrescritas. Nada gera `.bak`.

**Risco no fork.** As saídas PT-BR das releases do fork (2.0.0–2.3.0; `code-review` existe desde 2.1.0) não batem com nenhum fingerprint:
- command files PT-BR antigos seriam "provavelmente editados" e mantidos;
- arquivos PT-BR em caminhos obsoletos não seriam varridos;
- skills do Amazon Q PT-BR seriam mantidas.

Nada se perde, mas o upgrade fica ruidoso.

**Decisão:**
1. Manter `released-generated-fingerprints.ts` **byte a byte** igual ao upstream. Assim projetos vindos do OpenSpec original continuam reconhecidos, e syncs futuras ficam triviais.
2. Parametrizar `scripts/capture-released-fingerprints.mjs`:
   - `--package <nome>` (padrão `@fission-ai/openspec`) e `--out <arquivo>`;
   - `ALL_WORKFLOWS` por versão (+`code-review` a partir de 2.1.0);
   - `FORMER_DEFAULT_WORKFLOWS` conforme o histórico do perfil core do fork (2.3.0 = conjunto "six");
   - ajustar o parser de cabeçalho `Releases:`.
3. Gerar `src/core/shared/released-generated-fingerprints-br.ts` com as releases **2.0.0, 2.0.1, 2.1.0, 2.2.0 e 2.3.0** do fork. É um passo de rede, executado uma vez pelo mantenedor e commitado.
4. `isReleasedGeneratedContent` e `RELEASED_GENERATED_PATHS` passam a consultar a **união** dos dois conjuntos, por lookup explícito.
5. Testes:
   - manter as fixtures upstream de `test/fixtures/released-output/**` (casos "veio do upstream");
   - criar fixtures PT-BR da 2.3.0: `.claude/commands/opsx/apply.md`, `openspec-code-review/SKILL.md`, um prompt Codex e uma skill Amazon Q;
   - casos espelhando `command-reconcile.test`, `released-output-sweep.test` e `retired-tools.test`;
   - `.gitattributes` com LF para as fixtures (9ca6b77c).
6. `test/cli-e2e/upgrade-from-releases.test.ts` continua opt-in (`OPENSPEC_RELEASE_UPGRADES=1`), parametrizado por `PACKAGE`/`RELEASES`:
   - um conjunto upstream (`0.23.0`, `1.0.0`, `1.10.0`, `1.16.0`);
   - um conjunto do fork (`2.0.0`, `2.3.0`), com asserções PT-BR.
   - Sem job de CI nesta sync; registrar como follow-up.

### D4 — Pacote `skills` e instalação offline (ponto 3)

**Dependência.** `skills: "1.9.0"` com pin exato, em `dependencies`. O `engines.node` sobe para `>=22.20.0` neste lote, junto com a matriz de CI, as dicas dos instaladores e a doc.

**Chamadas.** Por API (não `npx`):
- `installSkills` e `removeSkills` em `skill-installer.ts`;
- `getSupportedAgents` em `config.ts`, `global-skills.ts` e `shared-skill-install.ts`;
- `detectAgents` com import lazy em `init.ts`.

Manter `telemetry: false` em todas as chamadas (invariante de privacidade).

**Fonte offline.** `expectedSkillFiles(version)` = `getSkillTemplates` + `generateSkillFiles` + `transformToSharedSkillReferences` + `stripVolatileFrontmatter`. É a fonte do que se instala: os templates PT-BR compilados em `dist`, incluindo `openspec-code-review` e `openspec` com `references/`. Nada é baixado.

**Lock global** (`recordGlobalSkills`, `skill-installer.ts:69`; `$XDG_STATE_HOME/skills/.skill-lock.json` ou `~/.agents/.skill-lock.json`):
- `source: FORK_REPO`
- `sourceUrl: ${FORK_REPO_URL}.git`
- `ref: ${RELEASE_TAG_PREFIX}${version}`
- `skillPath: skills/<n>/SKILL.md`
- `skillFolderHash` = git tree SHA

Isso exige que a tag do fork exista no GitHub e que `skills/` nessa tag seja **idêntico** ao instalado; `skillssh-parity.test` garante a segunda parte.

Se `ref` continuasse apontando para Fission, `npx skills update -g` trocaria as skills PT-BR por inglês. Validar em Z (V-9) que `npx skills update -g` aceita uma `ref` com `@` e `/`; o fallback é D9-b.

**Outros ajustes:**
- `isOpenSpecSource` (`shared-skill-target.ts:118,137-147`) aceita o fork **e** `Fission-AI/OpenSpec`. Uma skill que o `npx skills` instalou do upstream continua sendo do OpenSpec, então o `update` a reconhece e substitui pelo texto PT-BR.
- `test/helpers/skill-release.mjs`: tag no formato do fork e `insteadOf https://skills.example.invalid/dynamicworks-com-br/BR-OpenSpec.git`.
- `global-skills.test.ts:141-146` passa a esperar a entrada de lock do fork.

### D5 — Escopo global/projeto (lote S5)

Portar `init --scope global|project`, `OPENSPEC_SKILLS_SCOPE`, `skillsScope` (projeto e global), `.openspec-target` com `own-files`, `known-projects.ts` (paridade; `update` declara que mexe nessa lista) e `keepsOwnSkills`/`mentionStaleGlobalSkills` (0671026b).

O **padrão é global** quando todas as ferramentas escolhidas têm pasta global de skills, por paridade com o upstream (ver "Pontos a confirmar").

Nota no doc: os nomes `openspec-*` em `~/.agents/skills` são os mesmos do OpenSpec original. Os dois CLIs também disputam o binário `openspec`, então não coexistem.

### D6 — `AI_TOOLS`, ferramentas aposentadas e a lacuna de adapters

- `AI_TOOLS` passa a ser a lista do fork mais `getSupportedAgents()` do pacote `skills`, junto com `installerAgent`, `SKILL_LINKED_TOOL_IDS` e `agentsByProjectFolder`.
  - Alinhar as entradas explícitas ao upstream: `codeartsagent`, `oh-my-pi`, `zcode` e `hermes` com setupNote em PT-BR.
  - Sem portar os adapters `zcode.ts`, `oh-my-pi.ts` e `trae.ts`: o fork nunca gerou comandos para eles.
  - Isso **fecha** a lacuna "adapters zcode/oh-my-pi/trae/CodeArts/Hermes" de `.upstream-sync.json`; remover essa entrada da lista `deferred`.
- Amazon Q entra em `RETIRED_TOOLS`. `openspec init --tools amazon-q` falha com a mensagem PT-BR "…não é mais suportado; use Kiro".
- Os nomes de produto que vêm de `getSupportedAgents()` não são traduzidos.

### D7 — `openspec tools`, comando só do fork

Reimplementar `src/core/tools-manager.ts` sobre as primitivas 2.0, seguindo o modelo de `generateSkillsAndCommands` (`init.ts:1097` upstream):
- **add:** `installSharedSkills({tools: listados ∪ {id}, workflowsFor: perfil + router, ops: realFileOps, writesToDisk: true})`, depois `reconcileCommandFiles(tool)`.
- **remove:** reexecutar `installSharedSkills` com as ferramentas restantes, mais `removeManagedSkills` para os links da ferramenta.
- Projeto com `skillsScope` global: `--add` passa por `installGlobalSkills({toolIds})`.

Remover:
- a escrita de comandos (`generateCommands`, `getCommandContents`, `resolveCommandArtifactPath`);
- o ramo morto `keptGlobalSkillsDir`;
- o `WORKFLOW_TO_SKILL_DIR` local; usar o de `profile-sync-drift.ts`, que já inclui `router`.

`commands/tools.ts` só troca strings. As chaves `TOOLS_MESSAGES.restartIDE` (variante de slash commands), `globalSkillsKept` e `sharedSkillsKept` saem.

### D8 — Lifecycle Actions sem stores (ponto 5)

| Upstream | Recorte no fork |
|---|---|
| `core/lifecycle.ts:18-23` importa `findDeclaringProjectRoot`, `isStoreSelectedRoot`, `withStoreFlag`, `ResolvedOpenSpecRoot` | remover |
| `readLifecycleConfigForRoot` (182-200, checagem pointer-only) e `hasLifecycleKey` (316-324) | remover; usar `readLifecycleConfig(projectRoot)` |
| `toLifecycleError(read, root)` com `withStoreFlag` | `toLifecycleError(read)`; o fix termina em "…`openspec lifecycle actions`." |
| `loadOperationLifecycle(root, op, startPath)` | `loadOperationLifecycle(projectRoot: string, op)` |
| `commands/lifecycle.ts`: `resolveRootForCommand`, `toRootOutput`, `--store`/`storePath` | `FileSystemUtils.canonicalProjectRoot()` e `root: {path}` (mesmo formato do `list`) |
| `cli/index.ts`: `--store`, `hiddenStorePathOption()`, `failWithError` (depende de `commands/shared-output.ts`, que importa `core/store/errors`) | sem opções de store; erro JSON local `{hook?, status:[{severity:'error', code:'lifecycle_error', message}]}` |
| `instructions.ts:916-940` `resolveRootForCommand({allowImplicitRoot:false})` | se `<cwd>/openspec` não é diretório: JSON `{root:null, status:[{severity:'error', code:'no_openspec_root', message, target:'openspec.root', fix}]}` e exit 1; senão `root:{path}` |
| `validate.ts:463,513` | `readLifecycleConfig(canonicalProjectRoot())`; o item `type:'config', id:'lifecycle'` só aparece em `--all` |
| `project-config.ts`: `parseConfigYaml` dentro de `readStorePointer`; `skillsScope` | portar `topLevelLifecyclePairs`, `hasDuplicateMapKey` e `parseConfigYaml` (256-303) sem `readStorePointer`; `skillsScope` entra em S5 |
| `store-selection.ts`, `COMMON_FLAGS.store`, `test/cli-e2e/store-lifecycle.test.ts`, bloco `describe('stores')` de `test/commands/lifecycle.test.ts` (495-fim), `readStorePointer` em `test/core/lifecycle.test.ts` | pular |
| `change-utils.ts` usa `isNodeErrorCode` de `file-state.ts` (store) | definir localmente em `change-utils.ts` |

Também:
- portar `test/helpers/openspec-fixtures.ts`, que não tem código de store;
- A2 (`ae7ad750`, `readConfigParseError`) vem **antes** de F1;
- **B-2:** o caminho de erro de `list --json` passa a emitir `root: null` com `code: 'no_openspec_root'` quando não há `openspec/` em cwd, reaproveitando o mesmo helper de status de `instructions create`. Isso alinha o fork ao contrato que o `PROJECT_ROOT_GUARD` e o roteador já citam.

### D9 — Binários standalone (ponto 6)

**(a) Identidade**

| Arquivo | Valor no fork |
|---|---|
| `scripts/binary/build.mjs` | `title` `'BR-OpenSpec'`, publisher e copyright `'BR-OpenSpec Contributors'` (conforme `LICENSE`), descrição `'BR-OpenSpec CLI'`. Nome do asset `openspec-<os>-<arch>` mantido (o bin é `openspec`). |
| `install.sh` / `install.ps1` | URL de origem `https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.{sh,ps1}`, releases do fork, dica npm `@dynamicworks/br-openspec` + Node 22.20. |
| Pasta de instalação | `~/.local/bin` e as envs `OPENSPEC_INSTALL_DIR`, `OPENSPEC_VERSION`, `OPENSPEC_INSTALL_NAME` mantidas. No Windows, `%LOCALAPPDATA%\Programs\br-openspec`, também em `install-standalone.ts:48`, para não pisar na pasta nem na entrada de PATH do upstream. |
| `install-standalone.ts` | `INSTALLER_BASE` de `fork-identity`. Remover o `brew uninstall openspec` (`:58`), porque o fork não tem fórmula. Nome npm via `package.json`. Strings em `INSTALL_STANDALONE_MESSAGES`. |
| `version-check.ts` | `RELEASES_URL` do fork. Regex do feed e URL de download pelo esquema de tag (b). Remover o ramo Homebrew (`cellar` + `brew upgrade openspec`, `:621,650`; comando `null` → dica genérica). Manter Nix: o `pname` do flake é `openspec`. Linha Nix em PT-BR. |
| `standalone-tip.ts` | Dica PT-BR sobre o BR-OpenSpec standalone. |
| `.github/workflows/binaries.yml` | Node `22.20.0`, `ProductName`/`CompanyName` iguais aos de `build.mjs`, feed falso do fork, guarda `github.repository == 'dynamicworks-com-br/BR-OpenSpec'`, Bun `1.4.3` fixo, actions com SHA. |
| `.gitignore` | `dist-bin/`, `*.bun-build` |

**(b) Esquema de tag**
- Usar **um esquema só**, a tag que o changesets do fork já cria: `@dynamicworks/br-openspec@X.Y.Z`. O `pnpm-workspace.yaml` com `packages:['.']` faz o changesets tratar o repo como monorepo.
- No feed atom ela aparece codificada (`%40dynamicworks%2Fbr-openspec%40X.Y.Z`): os instaladores, o `version-check` (`fetchLatestStandaloneRelease`) e o `binaries.yml` (`${REF##*@}`) casam essa forma.
- **Nunca `v*`**, que já colide com o upstream.
- Validar antes do merge (V-8) que o GitHub serve `releases/download/%40dynamicworks%2Fbr-openspec%40X.Y.Z/SHA256SUMS`.
- **Fallback, se falhar:** a tag adicional `br-vX.Y.Z`, criada pelo `release-prepare.yml` e usada por binários e pelo lock de skills.

**(c) Disparo.** O `release-prepare.yml` do fork cria o release com `GITHUB_TOKEN`, que **não dispara** `release: published`. Adicionar `actions: write` e o passo `if: steps.changesets.outputs.published == 'true'` com:

```
gh workflow run binaries.yml --ref main -f tag="@dynamicworks/br-openspec@$(node -p "require('./package.json').version")"
```

O publish continua com `NPM_TOKEN`.

**(d) Pré-requisitos no código:**
- `setPackageSchemasDir` em `artifact-graph/resolver.ts`;
- exportar `readRawConfig` e `markConfigFlag` em `completion-tip.ts`;
- `standaloneTipSeen` em `config-schema.ts` e `global-config.ts`;
- comando `install [version]` + `CLI_DESCRIPTIONS` + `command-registry.ts`;
- `maybeShowStandaloneTip` após o `update`;
- `OPENSPEC_TEST_BINARY` em `test/helpers/run-cli.ts`;
- **reescrita obrigatória de `getInstallDir`** (`version-check.ts:325-327`), porque `require.resolve('../../package.json')` vaza o caminho da máquina de build e o `build.mjs:114` reprova.

**(e) Mensagens dos instaladores.** As de `install.sh` e `install.ps1` passam a PT-BR, junto com os greps em `install-check.sh:29`, `binaries.yml:318` e `test/binary-installer.test.ts`. `smoke.sh:45` passa a buscar "Esquemas disponíveis".

### D10 — Dependências, pnpm, Vitest, Node e flake (ponto 7)

- **pnpm 9.15.9 continua.** Os overrides ficam em `package.json` `pnpm.overrides`; `test/pnpm-workspace-config.test.ts` já exige isso. São 9 entradas:
  - `brace-expansion@<5.0.12: '>=5.0.12 <6'` (substitui a atual)
  - `postcss`, `js-yaml` ×2 e `nanoid`, que já estão lá
  - novas: `fflate@<0.8.3: '>=0.8.3 <0.9'`, `minimatch@<11.0.1: '>=11.0.1'`, `shell-quote@>=1.8.4 <1.11.0: '>=1.11.0 <2'`, `launch-editor@<2.14.2: '>=2.14.2 <3'`
  - manter `onlyBuiltDependencies: ['esbuild']`
- **Changesets 2.x continua** (`@changesets/cli ^2.31`, `changelog-github ^0.7`): o 3.x exige pnpm ≥ 10. Fica registrado como desvio consciente.
- **Vitest:**
  - `vitest` e `@vitest/ui` `^5.1.1`, mais `vite ^8.3.5` explícito em devDeps (1cecb722);
  - `@vitest/coverage-v8` passa para `^5.1.1` para manter `test:coverage`;
  - o Vitest 5 não exige mudança de config; só o comentário "Vitest v3" em `vitest.config.ts:14`;
  - conferir a semântica de `vi.restoreAllMocks`.
- **Restante:**
  - `chalk ^6.0.1`, sem mudança de código;
  - `@types/node ^22.12.0`;
  - `@inquirer/core ^12.0.5`;
  - `zod`, `typescript-eslint` e `eslint` nas faixas do upstream.
- **Node:** `>=22.12.0` em L1 e `>=22.20.0` em S4, sempre junto com a matriz de CI, `openspec/config.yaml` (contexto), `.devcontainer/README.md`, os instaladores e a doc.
- **`dependabot.yml`:** remover o ignore do chalk 6 (`:36-39`) e corrigir o comentário de overrides (`:3-9`).
- **`flake.nix`:** manter `nodejs_22` e `pnpm_9`; confirmar que o `nodejs_22` do `flake.lock` é ≥ 22.20, senão atualizar o input nixpkgs; recalcular `pnpmDeps.hash` **uma vez** em Z2 com `scripts/update-flake.sh`.
- **`vitest.setup.ts` / `vitest.config.ts` (S4/S5):** `testHome`, `OPENSPEC_SKILLS_SCOPE`, `GH_HOST` e `GIT_CONFIG_GLOBAL` entram no `vitest.env-setup.ts` do fork. Manter o isolamento de `CODEX_HOME` (D34).

### D11 — `scripts/upstream-sync-status.mjs` e tags (ponto 7)

- **Fetch sem colisão:** `git fetch upstream --no-tags +refs/heads/main:refs/remotes/upstream/main '+refs/tags/*:refs/tags/upstream/*'`, depois `git config remote.upstream.tagOpt --no-tags`. A tag do tip passa a ser lida de `refs/tags/upstream/`. Hoje o fetch de tags falha com "would clobber existing tag" e o helper reporta o remoto como inacessível.
- **Classificação ancorada em caminho:**
  - `src/core/store/`
  - `src/core/(root-selection|file-state|change-status-policy|planning-home|worksets)\.ts`
  - `src/(cli/)?commands/(store|workset|doctor)`
  - `templates/workflows/store-selection.ts`
  - `test/.../store-*`, `root-selection`, `workset-*`
  - `docs-lab/`, `website/`
- Permitir explicitamente `pnpm-workspace.yaml`, `command-registry` e `.changeset/`; esses causaram 6 falsos positivos neste intervalo.
- Criar uma terceira classe **MIXED** que lista os arquivos que casaram.
- Atualizar `.claude/commands/sync/upstream.md`: fetch sem tags, MIXED, porte do estado líquido.
- Ação do mantenedor: mover as tags upstream que já estão no namespace local (`v1.*`, `v2.1.0`, `v2.1.1`, `v2.2.0`, `@fission-ai/*`) para `refs/tags/upstream/*`. Assim um `git push --tags` não as publica no `origin`. É destrutivo localmente; confirmar antes.

### D12 — Roteador e `code-review` (ponto 4)

**Plumbing:**
- `ROUTER_WORKFLOW = 'router'`, `SKILL_WORKFLOWS = [...ALL_WORKFLOWS, 'router']` e `withRouter()` em `profiles.ts`. O roteador fica fora de `ALL_WORKFLOWS` e `CORE_WORKFLOWS`, então não é selecionável.
- `types.ts`: `references?: Record<string,string>`.
- `generateSkillFiles()` em `skill-generation.ts` produz `SKILL.md` + `references/*`, e `metadata.references` (12 hex) vai no frontmatter.
- `'router': 'openspec'` em `COMMAND_TO_SKILL_NAME` (`command-references.ts`) e em `WORKFLOW_TO_SKILL_DIR` (`profile-sync-drift.ts`).
- `'openspec'` em `OPENSPEC_SKILL_NAMES` (`config.ts`; o comentário passa a "14 nomes").
- `scripts/generate-skillssh.mjs` grava todos os arquivos; em `parity-hash-shared.mjs`, `CONTENT_PIN = /'(openspec(?:-[a-z0-9-]+)?)'/`.
- `regen-parity-hashes.mjs` usa `generateSkillFiles(...).get('SKILL.md')`.

**Template PT-BR (`router.ts`):** prosa, tabela e `references/answers.md` / `where-things-stand.md` traduzidos. Remover:
- "If the user names a store…";
- a seção `## Stores`;
- "or in the selected store's config" e "adding `--store <id>`";
- `openspec doctor`, que o fork não tem: trocar por `openspec validate --all` e `openspec feedback`.

**`code-review`:**
- Linha nova na tabela: "revisar um diff, branch, PR ou arquivos antes do merge | `/opsx:code-review`". O transformador já reescreve para `openspec-code-review`.
- Citar o code-review na linha do ciclo ("…verify (opcional), code-review (opcional), archive").
- Continua fora de `CORE_WORKFLOWS` e presente em `ALL_WORKFLOWS`, `skill-generation.ts:96,130`, `COMMAND_IDS`, `COMMAND_TO_SKILL_NAME`, `profile-sync-drift`, `legacy-cleanup` e `commands/config.ts`, como já está.
- `code-review.ts` deixa de importar `optionalWorkflow` (`VERIFY_ASIDE` com texto fixo citando `/opsx:verify`) e ganha em F2 a regra "Ignore `lifecycle`/`lifecycleError`; o code review não executa ações de lifecycle do Apply" (`CODE_REVIEW_TEMPLATE_MESSAGES`, passo 5).

**Testes:**
- `one-text-per-skill.test.ts`: os rótulos "all twelve" viram treze.
- `skill-templates-parity.test.ts`: hashes de `openspec` e `openspec-code-review`.
- `router-skill.test.ts`, reescrito para `.agents/skills/openspec/{SKILL.md,references/*}`, afirma que a tabela cita `/opsx:code-review` e que não há `--store` nem `doctor`.
- `project-root-guard` e `workflow-verb-triggers` filtram `router`.
- `skill-generation.test` passa a ter 14 templates.

### D13 — Catálogo de mensagens (ponto 8)

**Regras:**
- Toda string nova vai para `src/messages/index.ts`.
- **Ficam em inglês:** chaves JSON, `code`s (`no_openspec_root`, `lifecycle_error`, `invalid_lifecycle_hook`, `invalid_lifecycle_config`, `update_error`), `target`s, chaves YAML (`lifecycle`, `actions`, `triggers`, `on`, `action`, `mode`, `instructions`, `title`, `description`, `skillsScope`), nomes de hook (`change.apply.before`…), modos `suggest`/`auto`, flags e subcomandos.
- Os textos de `handling` do lifecycle vão em PT-BR, com os literais `` `before` ``, `` `completed` ``, `` `suggest` ``, `` `auto` `` e `openspec new change` preservados.

**Seções:**
- **Novas:** `UPDATE_PLAN_MESSAGES`, `COMMAND_RECONCILE_MESSAGES`, `RETIRED_TOOLS_MESSAGES`, `GLOBAL_SKILLS_MESSAGES`, `SKILL_INSTALLER_MESSAGES`, `LIFECYCLE_MESSAGES`, `INSTALL_STANDALONE_MESSAGES`, `STANDALONE_TIP_MESSAGES`.
- **Ampliadas:** `CLI_DESCRIPTIONS`, `INIT_MESSAGES`, `UPDATE_MESSAGES`, `CONFIG_MESSAGES`, `PROJECT_CONFIG_MESSAGES`, `LEGACY_CLEANUP_MESSAGES`, `MIGRATION_MESSAGES`, `WORKFLOW_MESSAGES`, `VALIDATE_MESSAGES`, `VALIDATOR_MESSAGES`, `REQUIREMENT_BLOCK_MESSAGES`, `VERSION_CHECK_MESSAGES`, `COMPLETION_MESSAGES`, `FEEDBACK_MESSAGES`, `UI_MESSAGES`, `ONBOARDING_MESSAGES`, `AI_TOOL_MESSAGES`.

Inventário por lote na §3.

**Chaves que ficam órfãs neste porte são removidas.** Diferente de D28, porque aqui são features inteiras que somem e o brief pede para não deixar código morto. Antes de cada remoção, conferir com `rg` que não há chamador. São elas:
- `INIT_MESSAGES`: `slashCommands`, `commandsSkipped`, `commandsSkippedUsesSkills`, `removedCommands`, `removedSkills`, `skillsAndCommandsCount`, `commandsCount`, `commandsInDirs`, `skillsInDirs`, `sharedSkillsRootOneTree`, `restartIDE` (variante de comandos), `noSkillsOrCommandsGenerated`
- `UPDATE_MESSAGES`: `commandsSkippedUsesSkills`, `removedCommands`, `removedSkills`, `noSkillsOrCommandsRemain`, `removedDeselectedCommands`, `skippedSharedSkillRoot`
- `CONFIG_MESSAGES`: `deliveryMode`, `deliveryHelp`, `deliveryAndWorkflows*`, `deliveryOnly*`
- `CLI_DESCRIPTIONS.tools(...)` e o restante de `TOOLS_MESSAGES` (D7)

As órfãs antigas de D28 continuam fora de escopo.

### D14 — Docs e specs

- `docs-lab/**`, `website/**` e as skills `.agents/skills/*-openspec-docs` ficam adiados. A **informação** vai para `docs/` (EN) e `docs/pt-BR/`.
- Como no 2.0 não existe mais `/opsx:*`, as ~900 ocorrências em `docs/` + `docs/pt-BR/` + `README*` migram para nomes de skill (`/openspec-propose`; no Codex, `$openspec-propose`).
  - Ficam só nas páginas "sobre 1.x/2.x do fork": `upgrade-to-3.md`, `migration-guide.md`, `glossary.md`.
  - Os nomes de arquivo continuam (para não quebrar links). `opsx.md`, `commands.md` e `how-commands-work.md` ganham novo título/escopo ("Skills").
- O teste `test/upgrade-to-2-docs-claims.test.ts` vira `test/upgrade-to-3-docs-claims.test.ts`, lendo `docs/pt-BR/upgrade-to-3.md` + `docs/upgrade-to-3.md` e varrendo `docs/**`. Ele verifica o mapeamento `/opsx:<wf>` → `WORKFLOW_TO_SKILL_DIR` (inclui code-review), `DELIVERY_RETIRED_NOTE` em `docs/pt-BR/cli.md` e "nenhum `/opsx:` fora das páginas de 1.x".
- `openspec/specs/**` acompanha cada lote, no estado final do upstream, só para capabilities do fork. Pular as specs exclusivas de stores e `oh-my-pi-tool`.
- `openspec/changes/**` do upstream (ativas: `install-skills-globally`, `remove-skill-cli-fallbacks`, `share-skills-in-agents-folder`) → PU (D6/D21). G3 só espelha a faxina de `ebdd9a53` nos change dirs de origem upstream e preserva `add-code-review-workflow`.

---

## 3. Sequência de execução

Cada lote vira **um commit**, em PT-BR, no formato Conventional Commits. Os commits de S3–S5 precisam compilar (`tsc`), cada um com os próprios testes verdes. A paridade de skills pode ficar vermelha até Z1.

### L0 — `chore(sync): isolar tags do upstream e ancorar a classificação do helper`
- **Upstream:** nenhum (manutenção do fork).
- **Arquivos:** `scripts/upstream-sync-status.mjs`, `.claude/commands/sync/upstream.md` (D11).
- **Testes:** rodar `node scripts/upstream-sync-status.mjs`. Devem sair 89 commits, com 18a75a5d, c4990101 e 433cda3d como WORKSPACE/MIXED, e 1cecb722, 2bd5bc3b, c2304240 e ee9038a0 sem falso positivo.

### L1 — `build!: exigir Node 22 e atualizar dependências (vitest 5, chalk 6, @types/node 22)`
- **Upstream:** 33c6f93e, 3e4d5f07, a73eabb5, 85e84ce4, 1f846e64, 1cecb722, 2bd5bc3b, 5cec33fe, 6368683d, e55e5337, d0ee4513 (31ef0c5e só no que não é `skills`).
- **Arquivos:**
  - `package.json` (engines `>=22.12.0`, devDeps/deps conforme D10, `pnpm.overrides` com 9 entradas)
  - `pnpm-lock.yaml` (`pnpm install` com 9.15.9)
  - `vitest.config.ts` (comentário)
  - `.github/dependabot.yml`
  - `.devcontainer/README.md`
  - `openspec/config.yaml` (contexto)
  - `ci.yml` (matriz `22.12.0`)
- **Testes:** `node build.js && pnpm exec tsc --noEmit && pnpm lint && pnpm test`.

### L2 — `ci: atualizar actions, pular testes de CLI em PR só de docs e ajustar timeouts`
- **Upstream:** 264afd80, d924004d, 9b0a156c, 7600bd66, f636b47b, 433cda3d (só `ci.yml`), bf31e0b5.
- **Arquivos:** `ci.yml` (filtro `changes.code`, job docs só com testes que o fork tem, `required-checks-pr`, macOS `vitest_workers: 3`, Windows `timeout_minutes: 25`, upload de coverage condicionado), `security.yml`, `test/ci-docs-only.test.ts` (listar os 5 testes do fork que leem `docs/`), `test/core/init.test.ts` (retries de `fs.rm`), `test/package-install-scripts.test.ts`.
- **Mantém:** `NPM_TOKEN` e nenhum job de website/release-upgrades.

### A1 — `fix(parser): fences com crase no info string, ###Requirement: sem espaço e # de fechamento`
- **Upstream:** a6cd3bc9, cb1adee5, c887ab07.
- **Arquivos:** `parsers/code-fence.ts`, `spec-structure.ts`, `change-parser.ts`, `markdown-parser.ts`, `requirement-blocks.ts`, `specs-apply.ts`, `validation/purpose-placeholder.ts`, mais os testes novos.

### A2 — `fix(validate): config.yaml inválido, passos de cenário, seções desconhecidas, MODIFIED longo e frontmatter`
- **Upstream:** ae7ad750, dc376098, 83053dd8, 499602e8, e0fdff34.
- **Arquivos:**
  - `commands/validate.ts` (`readConfigParseError`, erro/fix em PT-BR)
  - `core/project-config.ts`
  - `parsers/requirement-text.ts` (novo) e `requirement-blocks.ts`
  - `validation/validator.ts` (`findScenarioStepIssues`, `REQUIREMENT_TOO_LONG`)
  - `specs-apply.ts`
  - `schemas/spec-driven/schema.yaml`: regra nova em PT-BR, com WHEN/GIVEN/THEN/MUST em inglês
  - `openspec/specs/config-loading`
  - testes `validation.scenario-steps`, `validate-unparseable-config`, `unrecognized-delta-section`, `orphaned-requirements`, `unapplied-content`, `validation.test`
- **Mensagens:** `VALIDATE_MESSAGES.configUnreadable/configUnparseable/fix*`, `VALIDATOR_MESSAGES.scenarioMissingSteps(label, name, missing)` (exemplo com `**WHEN**`/`**THEN**` em inglês), `REQUIREMENT_BLOCK_MESSAGES.unrecognizedSection`.

### A3 — `fix(archive): Purpose com linha em branco, continuação com < e tasks em várias linhas`
- **Upstream:** 168a5eac, a1213fcd, a959be77.
- **Arquivos:** `specs-apply.ts`, `utils/task-progress.ts`, `commands/workflow/instructions.ts`, testes `archive`, `task-progress`, `apply-wrapped-tasks`, `apply-instructions-tasks`.

### B1 — `fix(cli): schema na linha de progresso, ora sob demanda e feedback no formato do formulário de bug`
- **Upstream:** 832e2cf8, 15b3b50f, f988c526 (só `feedback.ts` + teste).
- **Arquivos:** `workflow/new-change.ts`, `schema.ts`, `validate.ts`, `instructions.ts`, `status.ts`, `templates.ts` (`import('ora')` lazy), `test/cli-e2e/startup-modules.test.ts` (portar), `commands/feedback.ts`, `test/commands/feedback.test.ts`.
- **Adaptação:** o corpo da issue usa os cabeçalhos PT-BR do `.github/ISSUE_TEMPLATE/bug_report.yml` do fork, e o prefill da URL usa os `id`s desse formulário (o teste lê os ids do YAML).
- **Mensagens:** `FEEDBACK_MESSAGES` e `WORKFLOW_MESSAGES.creatingChangeWithSchema`.

### B2 — `fix(completion): zsh em $ZDOTDIR e cmd.exe não é PowerShell`
- **Upstream:** 05cc75f2, 5cd4f7f2.
- **Arquivos:** `completions/installers/zsh-installer.ts`, `commands/completion.ts`, `utils/shell-detection.ts`, `openspec/specs/cli-completion`, testes.
- **Mensagens:** `COMPLETION_MESSAGES` (5 strings novas do zsh).

### C1 — `fix(templates): REMOVED por nome exato, destino do archive antes do sync e handoffs de continue/update`
- **Upstream:** 6b156199, e6539de0, ad0579d3, 2e453094.
- **Arquivos:**
  - `templates/workflows/verify-change.ts` e `VERIFY_CHANGE_TEMPLATE_MESSAGES`
  - `archive-change.ts` (registrar `<target-name>` e checar no passo 4)
  - `continue-change.ts` (`PLANNING_COMPLETE_HANDOFF`)
  - `update-change.ts` (`ARCHIVE_HANDOFF`)
  - `cli/index.ts` (help do `archive` sobre o merge determinístico, PT-BR)
  - `specs-apply.ts`
  - `openspec/specs/opsx-archive-skill` e `opsx-update-skill`
  - testes `archive-existing-target`, `verify-change-delta-operations`, `update-change`, `basic`

### S1 — `refactor(templates): um texto por skill, sem optional-workflow`
- **Upstream:** ee9038a0 (remoção de `optional-workflow` e handoffs fixos) e d97d7e2d (prosa: "invocou esta skill pelo nome" em `project-root.ts`).
- **Arquivos:**
  - `templates/optional-workflow.ts` e os 2 testes (remover)
  - `templates/skill-templates.ts`, `shared/skill-generation.ts` (`getSkillTemplates`/`getCommandTemplates` viram filtros simples; adicionar `generateSkillFiles`)
  - `templates/types.ts` (`references`)
  - `command-generation/generator.ts`
  - os templates `apply`, `archive`, `bulk-archive`, `continue`, `explore`, `ff`, `new`, `onboard`, `propose`, `update`, `project-root` (handoffs genéricos "peça para…", `SYNC_FALLBACK_SAFEGUARDS`, `BLOCKED_STATE_HANDOFF`)
  - `code-review.ts` (`VERIFY_ASIDE` fixo)
  - `test/core/templates/one-text-per-skill.test.ts` (novo)
  - os pontos de escrita do fork (`tools-manager.ts:212`, `init.ts:986`, `update.ts:358/636/1362`) passam a gravar todos os arquivos de `generateSkillFiles`
- **Testes:** `one-text-per-skill`, `propose`, `explore`, `update-change`, `glob-path-bounding`, `project-root-guard`.

### S2 — `feat(skills): roteador /openspec com references e rota para o code-review`
- **Upstream:** 8ad4406a, 7b4b1d3b (sem `without-skills.md`). A seção "Configurar verificações e ações" de 5ef1c351 entra em F2.
- **Arquivos:** `templates/workflows/router.ts` (novo, PT-BR, recortes de D12), `profiles.ts`, `config.ts` (`OPENSPEC_SKILL_NAMES`), `command-references.ts`, `profile-sync-drift.ts`, `tools-manager.ts`, `init.ts` e `update.ts` (`withRouter`), `onboard.ts` (fase 10 sem `openspec archive --yes`; fase 9/11), `scripts/generate-skillssh.mjs`, `parity-hash-shared.mjs`, `regen-parity-hashes.mjs`, `test/core/router-skill.test.ts`, `openspec/specs/opsx-onboard-skill`.

### S3 — `feat(update): atualizar com segurança a partir de qualquer release e --dry-run`
- **Upstream:** c2304240 e 9ca6b77c, no estado líquido e sem o aviso de depreciação (D1).
- **Arquivos novos:** `file-view.ts`, `update-plan.ts`, `shared/generated-fingerprint.ts`, `shared/released-generated-fingerprints.ts` (upstream, byte a byte), `shared/released-generated-fingerprints-br.ts` (D3), `shared/command-reconcile.ts`, `released-output-sweep.ts`, `scripts/capture-released-fingerprints.mjs` (parametrizado), `.gitattributes`.
- **Merge:** `update.ts` (`plan`, `UpdatePlanRecorder`, sweep), `legacy-cleanup.ts` (`LegacyCleanupOps`, `legacyCleanupDeletesOnlyReleasedOutput`, `findEditedLegacyGlobalPrompts`), `migration.ts` (`planLegacyToolMigrations`), `utils/file-system.ts` (`findMarkerBlock`), `global-config.ts` (`serializeGlobalConfig`), `cli/index.ts` (`--dry-run`, `--json`; erro JSON local D8), `completions/command-registry.ts`, `github-copilot/cloud-agent.ts`, `scripts/README.md`.
- **Mensagens:** `UPDATE_PLAN_MESSAGES`, `COMMAND_RECONCILE_MESSAGES`, `UPDATE_MESSAGES` (sweep e prompts), `CLI_DESCRIPTIONS.updateDryRun/updateJson/jsonRequiresDryRun`.
- **Testes:** `update-dry-run(.property)`, `command-reconcile`, `released-output-sweep`, `generated-fingerprint`, `legacy-cleanup`, `cli-e2e/update-dry-run`, fixtures upstream + BR.

### S4 — `feat(skills)!: instalar apenas skills, numa pasta .agents/skills compartilhada, pelo pacote skills`
- **Upstream:** d97d7e2d, ee9038a0 (escopo projeto), 4ff226bb, 31ef0c5e (`skills` 1.9.0).
- **package.json:** adicionar `skills: "1.9.0"` e engines `>=22.20.0` (CI, instaladores e doc acompanham).
- **Arquivos novos:** `skill-installer.ts` (decisão D4), `shared/shared-skill-install.ts`, `shared/skill-links.ts`, `retired-tools.ts`, `project-dir.ts`, `fork-identity.ts`.
- **Merge:**
  - `config.ts` (`AI_TOOLS` + `getSupportedAgents`, `RETIRED_TOOLS`, Amazon Q, setupNote universal; D6)
  - `shared/skill-paths.ts`, `shared-skill-target.ts` (lista `.openspec-target`, `isOpenSpecSource`), `shared/tool-detection.ts`, `skill-content-equivalence.ts` (`isRedundantLegacyCopy`), `available-tools.ts`
  - `command-surface.ts`, `utils/command-references.ts` (`transformToSharedSkillReferences`), `shared/ide-restart.ts`
  - `global-config.ts` / `config-schema.ts` (`delivery` aposentado, `withoutUnsetRetiredDelivery`)
  - `commands/config.ts` (`DELIVERY_RETIRED_NOTE`, sem prompt de delivery)
  - `init.ts` e `update.ts` (sem comandos; cópia única e links)
  - `migration.ts`, `legacy-cleanup.ts`, `onboarding-commands.ts` (`skill`), `ui/welcome-screen.ts`
  - `tools-manager.ts` e `commands/tools.ts` (D7)
  - `vitest.env-setup.ts`
  - remoção de `artifact-path.ts` (se sem chamador)
- **Mensagens:** `INIT_MESSAGES` (resumo "N skills em .agents/skills/ (também em …)"), `UPDATE_MESSAGES` (cópia compartilhada, comandos removidos "(o BR-OpenSpec 3.0 instala apenas skills)"), `RETIRED_TOOLS_MESSAGES`, `SKILL_INSTALLER_MESSAGES`, `CONFIG_MESSAGES.deliveryRetired*`, `AI_TOOL_MESSAGES`, `UI_MESSAGES`/`ONBOARDING_MESSAGES`; remover as chaves órfãs (D13).
- **Testes:** `skills-2-0-hardening`, `shared-skill-target`, `skill-links`, `skill-paths`, `tool-detection`, `retired-tools`, `available-tools`, `profile-sync-drift`, `migration`, `legacy-cleanup`, `init`, `update`, `config-profile`, `warp`, `setup-docs-claims`, `welcome-screen`, `update-skill-tamper`, `command-references` (asserções em PT-BR, D15 de 20260901).
- **Specs:** `openspec/specs/ai-tool-paths`, `cli-init`, `cli-update`, `command-generation`, `cli-artifact-workflow`.

### S5 — `feat(skills): instalar as skills uma vez por máquina com init --scope global`
- **Upstream:** ee9038a0 (escopo global), a0993e9d, 0671026b.
- **Arquivos:** `global-skills.ts`, `known-projects.ts`, `project-skills-scope.ts` (novos); `init.ts` (`resolveSkillScope`, `setUpWithGlobalSkills`, `removeProjectSkills`, import lazy de `detectAgents`); `update.ts` (prompts de escopo, `refreshGlobalSkills`, `keepsOwnSkills`, `mentionStaleGlobalSkills`); `project-config.ts` / `global-config.ts` / `config-schema.ts` (`skillsScope`); `shared-skill-target.ts` (`inferSkillsLockTool`); `cli/index.ts` (`--scope`, help de `--tools` via `addHelpText`); `command-registry.ts`; `utils/spec-path-containment.ts`; `test/helpers/skill-release.mjs` (fork).
- **Mensagens:** `GLOBAL_SKILLS_MESSAGES`, `INIT_MESSAGES` (`invalidScope`, `invalidScopeEnv`, `homeFolderRefused`, `copilotCloudNeedsProjectScope`, cobertura das ferramentas…), `UPDATE_MESSAGES` (prompt "Manter neste projeto / Usar as skills globais", "As skills desta máquina estão desatualizadas…"), `PROJECT_CONFIG_MESSAGES.invalidSkillsScope`.
- **Testes:** `global-skills`, `known-projects`, `project-skills-scope`, `project-skills-vercel`, `init`, `update`.

### F1 — `feat(lifecycle): ações de lifecycle (config, validação, CLI e entrega) e instructions create`
- **Upstream:** dff0188f, a parte CLI de c56078dc e o `change-utils` de 5ef1c351.
- **Arquivos:**
  - `core/lifecycle.ts` e `commands/lifecycle.ts` (novos, recorte D8)
  - `commands/workflow/instructions.ts` (`create`, campos de lifecycle em apply/archive, `printLifecycleText`)
  - `commands/workflow/shared.ts` (`OperationLifecycleFields`, `CreateInstructions`)
  - `commands/validate.ts` (`--all`)
  - `core/project-config.ts` (`parseConfigYaml`, `topLevelLifecyclePairs`)
  - `utils/change-utils.ts` (`mkdir` atômico, `EEXIST`, `isNodeErrorCode` local)
  - `cli/index.ts` (`lifecycle actions --at --json`, `instructions create`, B-2 no `list --json`)
  - `completions/command-registry.ts`
  - `test/helpers/openspec-fixtures.ts`
  - `openspec/specs/lifecycle-actions`, `change-creation`, `cli-artifact-workflow`
- **Mensagens:** `LIFECYCLE_MESSAGES` (todos os problemas de validação, `toLifecycleError` com plural, textos de `handling`, saída texto do comando), `WORKFLOW_MESSAGES` ("## Entradas do Create", "### Erro na configuração de lifecycle", "### Ações de lifecycle", sem raiz + fix), `CLI_DESCRIPTIONS` (`lifecycle`, `lifecycleActions`, `lifecycleAt`, `instructions` "…artifacts, create, apply ou archive").
- **Testes:** `test/core/lifecycle.test.ts`, `test/commands/lifecycle.test.ts` (sem stores).

### F2 — `feat(lifecycle): checkpoints de Create, Apply e Archive nas skills`
- **Upstream:** cd541a0c, c56078dc, 5ef1c351 (templates).
- **Arquivos:**
  - `templates/workflows/create-checkpoint.ts` (novo, PT-BR)
  - `apply-change.ts`, `verify-change.ts` (ignorar lifecycle)
  - `propose.ts` (passo 2 via `openspec instructions create --json`, que corrige B-1; sem fallback para `openspec context`)
  - `new-change.ts`, `ff-change.ts`, `explore.ts` (`EXPLORE_BOUNDARIES`, `CAPTURE_SCOPE`, checkpoints), `onboard.ts`
  - `archive-change.ts` (`ARCHIVE_AFTER_SYNC_CHOICE`), `bulk-archive-change.ts` (`BULK_ARCHIVE_BEFORE_CHECKPOINT`)
  - `router.ts` ("Configurar verificações e ações", sem store)
  - `code-review.ts` (ignorar lifecycle)
  - `openspec/specs/opsx-*-skill` e `lifecycle-actions`
- **Testes:** `apply-lifecycle-checkpoints`, `create-archive-lifecycle-checkpoints`, `propose`.

### H1 — `feat(cli): binários standalone do BR-OpenSpec e openspec install`
- **Upstream:** 31c6d1c4, d68fc512, 61d872c0, ea635dd2, b30672cc.
- **Arquivos:** `scripts/binary/*` (D9), `src/commands/install-standalone.ts`, `src/core/standalone-tip.ts`, `src/utils/executable-path.ts`, `artifact-graph/resolver.ts` (`setPackageSchemasDir`), `completion-tip.ts`, `global-config.ts`/`config-schema.ts` (`standaloneTipSeen`), `cli/index.ts` (`install [version]`), `command-registry.ts`, `test/helpers/run-cli.ts` (`OPENSPEC_TEST_BINARY`), `.github/workflows/binaries.yml` (novo, D9a), `release-prepare.yml` (dispatch, D9c), `.gitignore`, `scripts/README.md`.
- **Testes:** `binary-installer`, `install-standalone`, `standalone-tip`.

### H2 — `fix(version): checagem standalone só de releases publicadas, --check explícito e Nix`
- **Upstream:** a1ae5366, ef170faa, efdf5319, mais a parte de `version-check.ts` de 31c6d1c4.
- **Arquivo `version-check.ts`:** `markStandaloneBinary`, `fetchLatestStandaloneRelease` com o esquema de tag do fork, `httpsGet` com deadline, `isCheckEnabled(requested)`, `getInstallDir` reescrito, `standalone`/`nix` sem Homebrew.
- **Também:** `cli/index.ts:151` (`{requested:true}`).
- **Mensagens:** `VERSION_CHECK_MESSAGES.nixUpdate` e `standaloneUpdate`.
- **Testes:** `version-check` (adaptar `RELEASES`, tag e o rótulo `BR-OpenSpec 1.0.0 (standalone)`), `openspec/specs/cli-version`.

### G1 — `docs: instalação standalone, upgrade para o 3.0, skills compartilhadas, escopo global e lifecycle (EN + PT-BR)`
- **Upstream:** d68fc512, 14469261, b4007889, 16e69c1e, 625834c8, a informação de f085c850 e as páginas `docs-lab` de d97d7e2d, ee9038a0, 8ad4406a, dff0188f e 5ef1c351.
- **Páginas:**
  - `docs/{,pt-BR/}upgrade-to-3.md` (novas)
  - `installation.md` (binários, tabela de assets, `nix profile add`, Node 22.20)
  - `cli.md` (`update --dry-run/--json`, `init --scope`, `install`, `lifecycle actions`, `instructions create`, `validate --all` + lifecycle, nota do `delivery`)
  - `supported-tools.md` ("Onde ficam as skills", ferramentas com link, "Vincular outra ferramenta", pastas globais, Amazon Q aposentado)
  - `customization.md` (`lifecycle:` em `config.yaml`, `skillsScope`)
  - `community.md`
  - `troubleshooting.md`, `faq.md`, `getting-started.md`, `README.md`

### G2 — `docs: substituir os comandos /opsx:* pelas skills em toda a documentação`
- Migração mecânica com tabela de mapeamento e revisão manual, em `docs/**` (EN + PT-BR), `README.md` e `README.pt-BR.md`.
- `test/upgrade-to-3-docs-claims.test.ts` (D14), ajustes em `explore-docs-claims`, `skills-docs-claims`, `apply-docs-claims`, `setup-docs-claims`.

### G3 — `chore(openspec): espelhar as specs arquivadas pelo upstream e a faxina das changes`
- **Upstream:** ebdd9a53.
- **Specs:** `cli-version`, `graceful-status-empty`, `operation-guidance`, `opsx-{apply,bulk-archive,new,propose,update}-skill`, `cli-archive-instructions`, `context-injection`, `schema-resolution`, `cli-show`, `cli-view`, `cli-validate`, `telemetry`, `specs-sync-skill`, no estado final e sem stores.
- **Changes:** remover os change dirs de origem upstream que ele arquivou ou removeu (`add-change-stacking-awareness`, `add-qa-smoke-harness`, `IMPLEMENTATION_ORDER.md`, `schema-alias-support`, `unify-template-generation-pipeline`, etc.). Preservar `add-code-review-workflow`.

### G4 — `docs(agents): atualizar AGENTS.md e guias para o 3.0`
- `AGENTS.md`:
  - Node ≥ 22.20
  - skills-only, sem "delivery method"
  - roteador, lifecycle, binários, `openspec install`
  - envs `OPENSPEC_SKILLS_SCOPE`, `OPENSPEC_INSTALL_DIR`, `OPENSPEC_VERSION`, `OPENSPEC_TEST_BINARY`
  - glossário: "escopo", "ação de lifecycle"
- `CONTRIBUTING.md` (setup Node 22) e o cabeçalho de `src/messages/index.ts`.

### Z1 — `chore(skills): regenerar skills/** e hashes de paridade`
- `pnpm build && pnpm generate:skills && pnpm regen:parity-hashes` (14 skills, incluindo `openspec/references/*` e `openspec-code-review`).

### Z2 — `chore(release): changeset major 3.0.0, hash do flake e marcador de sync`
- **`.changeset/sync-upstream-2-2-0.md`:** `"@dynamicworks/br-openspec": major`, em PT-BR:
  - seção "Mudanças incompatíveis": só skills, `delivery` aposentado, Amazon Q aposentado, Node ≥ 22.20, padrão de escopo global;
  - novidades: roteador, lifecycle, binários, `update --dry-run`;
  - correções: as de A1–C1 e B-1/B-2.
- `scripts/update-flake.sh` (hash do `pnpmDeps`).
- **`.upstream-sync.json`:**
  - `lastSyncedCommit: 5ef1c351f2e66fff6a15a39d61b352746afd57b0`
  - `lastSyncedVersion: "@fission-ai/openspec@2.2.0 (+1: 5ef1c351)"`
  - `lastSyncedDate: 2026-12-01`
  - `deferred`: acrescentar 18a75a5d, c4990101, testes de store de 433cda3d, `failWithError`/`shared-output` (store), `docs-lab` 2.x e o job `release-upgrades`; remover a lacuna de adapters (D6)
  - `history`: nova entrada com branch, tag e `plan: PLANO-sync-upstream-20261201.md`
- Copiar este plano para `PLANO-sync-upstream-20261201.md` com status "EXECUTADO".
- Tag `synced/upstream-v2.2.0` (namespace sem colisão).
- Push e PR ficam com o mantenedor.

---

## 4. Checklist de validação final

- [ ] **V-1.** Em Node 22.20 (`nix develop` ou nvm): `pnpm install --frozen-lockfile` → `node build.js` → `pnpm exec tsc --noEmit` → `pnpm lint` → `pnpm test`, tudo verde.
- [ ] **V-2.** Paridade: `pnpm build && pnpm generate:skills && pnpm regen:parity-hashes` deixa `git diff --exit-code skills/ test/core/templates/skill-templates-parity.test.ts` limpo. `skillssh-parity`, `one-text-per-skill` e `router-skill` verdes.
- [ ] **V-3.** Varreduras (sem resultados indevidos):
  - `rg "Fission-AI|@fission-ai|openspec\.dev" src scripts/binary .github` (exceto `released-generated-fingerprints.ts` e a aceitação upstream em `isOpenSpecSource`)
  - `rg "root-selection|core/store|--store|storePointer|doctor" src`
  - `rg "optionalWorkflow|optional-workflow|formatCommandDeprecationNotice|own-skill-texts" src test`
  - `rg "console\.(log|error|warn)\((['\`])[A-Z]" src`, revisando cada caso
  - cada chave removida em D13 sem chamador
- [ ] **V-4.** Smoke de projeto (tmpdir, `HOME` isolado):
  - `node bin/openspec.js init --tools claude,cursor,codex --scope project` cria `.agents/skills/openspec*` (com `openspec/references/*`), links em `.claude/skills` e `.cursor/skills`, e nenhum command file. Mensagens em PT-BR.
  - Com perfil custom incluindo code-review, `openspec-code-review` presente e citado no roteador.
- [ ] **V-5.** Upgrade a partir do fork 2.3.0:
  - `npx @dynamicworks/br-openspec@2.3.0 init --tools claude,amazon-q`
  - `node bin/openspec.js update --dry-run` e depois `--dry-run --json` (sem escrita)
  - `update` remove os command files PT-BR e as skills Amazon Q (fingerprints BR) e não lista nada como "editado"
  - um segundo `update` diz que está tudo atualizado
- [ ] **V-6.** Escopo global, com `HOME=$(mktemp -d)`:
  - `init --scope global --tools claude` grava `~/.agents/skills/openspec*`;
  - o lock `~/.agents/.skill-lock.json` tem `source dynamicworks-com-br/BR-OpenSpec` e `ref @dynamicworks/br-openspec@<versão>`;
  - um `update` num projeto com `skillsScope: project` não toca nas globais (0671026b);
  - `OPENSPEC_SKILLS_SCOPE=foo` dá erro PT-BR.
- [ ] **V-7.** Lifecycle:
  - com `lifecycle:` válido, `openspec lifecycle actions`, `--at change.apply.before` e `--json` funcionam;
  - `instructions create --json` dentro do projeto traz `context` e `lifecycle`; fora dele, `root:null` e `no_openspec_root`;
  - `list --json` fora de um projeto traz `root:null` (B-2);
  - `instructions apply --change X --json` inclui `lifecycle`;
  - `validate --all` lista o item `config/lifecycle`;
  - `lifecycle` com `policy:` reprova com mensagem PT-BR.
- [ ] **V-8.** Binário:
  - `bun scripts/binary/build.mjs` (alvo do host);
  - `scripts/binary/smoke.sh dist-bin/openspec-linux-x64` e `install-check.sh`;
  - `OPENSPEC_TEST_BINARY=dist-bin/openspec-linux-x64 pnpm vitest run test/cli-e2e`;
  - `install.sh` contra um feed local (`binary-installer.test`);
  - `curl -sI` na URL de download com a tag codificada de uma release real do fork (decide D9b);
  - workflow `binaries.yml` via `workflow_dispatch` num fork de teste ou numa tag de RC.
- [ ] **V-9.** `npx skills update -g` (num HOME isolado) relê a entrada do lock do fork sem trocar o texto PT-BR. Se falhar, aplicar o fallback `br-vX.Y.Z` (D9b).
- [ ] **V-10.** CLI diversos:
  - `openspec config set delivery commands` imprime a nota PT-BR de aposentadoria;
  - `openspec init --tools amazon-q` falha com a mensagem PT-BR;
  - `OPENSPEC_TELEMETRY=0 openspec version --check` consulta a versão;
  - `openspec install --help` sai em PT-BR;
  - completion zsh com `ZDOTDIR`;
  - `openspec feedback` gera a URL com prefill dos ids do formulário do fork.
- [ ] **V-11.** `nix build` e `nix flake check` com o hash novo; `node --version` do flake ≥ 22.20.
- [ ] **V-12.** `node scripts/upstream-sync-status.mjs` reporta 0 commits novos; a tag `synced/upstream-v2.2.0` existe; `.upstream-sync.json` foi atualizado; o changeset `major` está presente e o `pnpm changeset status` mostra 3.0.0.

## 5. Pontos a confirmar com o mantenedor (padrão adotado entre parênteses)

1. Esquema de tag para binários e lock de skills (tag com escopo `@dynamicworks/br-openspec@X`; fallback `br-vX`).
2. Escopo padrão do `init` (global, como no upstream; alternativa: `project` no fork).
3. Remover as chaves de mensagem que este porte deixa órfãs (sim, D13).
4. Mover as tags upstream locais para `refs/tags/upstream/*` (sim, como ação manual do mantenedor).
5. Migração completa de `/opsx:*` nas docs (sim, G2).
6. Piso de Node 22.20.0, ditado por `skills@1.9.0`, em vez do 22.12.0 do brief (sim).
7. Pasta Windows `Programs\br-openspec` e mensagens dos instaladores em PT-BR (sim).
8. Capturar os fingerprints das releases 2.0.0–2.3.0 do fork, com rede, uma vez (sim, D3).
