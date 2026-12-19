# Plano de Sincronização BR-OpenSpec ← Fission-AI/OpenSpec (2026-12-18)

> **Status:** ✅ EXECUTADO em 2026-12-18 na branch `sync/upstream_20261218` (tag local `synced/upstream-v2.4.1`).
> **Origem:** `c18fa512` (`synced/upstream-v2.2.0`)
> **Fork:** `@dynamicworks/br-openspec` v2.3.0 (changesets `sync-upstream-1-11-0.md`, `sync-upstream-1-14-3.md`, `sync-upstream-2-2-0.md` + novo `sync-upstream-2-4-1.md`)
> **Upstream:** `5ef1c351f2e66fff6a15a39d61b352746afd57b0` (`v2.2.0 + 1`) → `3a369962f6b0345c59a553a38c7d1fe4ffe85aa0` (`v2.4.1 + 4`). Releases cobertas: `v2.3.0`, `v2.4.0`, `v2.4.1`.
> **22 commits analisados:** 10 portar · 4 portar parcial · 2 adiar · 6 pular (em 7 commits temáticos na branch + metadados do sync)

## Contexto

Esta sincronização incorpora as novidades estáveis do upstream pós-`v2.2.0` até `3a369962`: compartilhamento de configuração via **Presets** (`openspec preset add|update|extract`, `--preset` em `new change` e `instructions create`), leitura isolada de `config.yaml` sem carregar Zod nem `skills`, persistência de `skillsScope: project` no `init`, proteção contra sobrescrita silenciosa de skills globais editadas, sinalização de `asks` e `globalSkills` no `openspec update --dry-run --json`, verificação de raiz e orientação para `openspec/config.yaml` nos templates, limpeza de testes redundantes de adapters/delivery/prosa e documentação bilíngue completa (`EN` + `PT-BR`).

Permanecem fora do porte os subsistemas explicitamente adiados no `.upstream-sync.json` (`workspace`/`stores`, `openspec doctor`, `--store`, `website/`, `docs-lab/`, `new change --goal/--json`), além de commits exclusivos de infraestrutura/changelog do upstream (`Version Packages`, `Changesets` tags sem escopo, bumps exclusivos de `website/`).

## 1. Classificação dos 22 commits (`5ef1c351..3a369962`)

**P** = portar · **PP** = portar parcial · **AD** = adiar · **PU** = pular.

| # | SHA | Assunto | Class. | Lote |
|---|---|---|---|---|
| 1 | `a7b03e92` | `fix(deps): force tar >=8.0.2 and bump cross-spawn to 7.1.2 (#2338)` | P | Lote 1 |
| 2 | `1cd87c4e` | `Version Packages (#2309)` | PU | — |
| 3 | `7413e414` | `docs(lifecycle): guide to running custom checks with lifecycle actions (#2308)` | PP | Lote 7 (EN + PT-BR em `docs/`, sem `--store`) |
| 4 | `21851d6c` | `fix(skills): report broken store configuration in the router (#2365)` | PP | Lote 4 (parte de raiz no roteador; `store` adiado) |
| 5 | `4c2da48f` | `feat(update): report whether an update would prompt (#2373)` | PP | Lote 3 (`asks` no `dry-run`) + Lote 7 (docs CLI) |
| 6 | `e6dd0c84` | `feat(store): support separate store checkouts for worktrees and clones (#2392)` | AD | Adiado (`stores`) |
| 7 | `c3dcc736` | `docs(stores): explain dedicated checkouts for parallel agent sessions (#2398)` | AD | Adiado (`stores`) |
| 8 | `a065e508` | `feat(presets): share an OpenSpec setup across projects (#2394)` | PP | Lote 4 (templates/router) + Lote 5 (`src/` presets + testes PT-BR) + Lote 7 (`docs/` EN + PT-BR + `presets-docs-claims`, sem `stores`/`doctor`) |
| 9 | `ba2f20bb` | `Version Packages (#2374)` | PU | — |
| 10 | `05124771` | `fix: restore v-prefixed Changesets release tags (#2408)` | PU | Fork usa tags `@dynamicworks/br-openspec@X.Y.Z` |
| 11 | `01ceb8fe` | `perf(config): keep validation and tool discovery out of config reads (#2417)` | P | Lote 2 |
| 12 | `f3909b98` | `fix(init): remember explicit project skill scope on update (#2413)` | P | Lote 3 + Lote 7 |
| 13 | `2f2ca621` | `fix(skills): protect edited global skills when switching a project (#2418)` | P | Lote 3 + Lote 7 |
| 14 | `d9dd5d39` | `fix(skills): guide agents writing openspec/config.yaml (#2414)` | P | Lote 4 |
| 15 | `a04e28d4` | `ci: stop repeating validation, and speed up what is left (#2405)` | PP | Lote 1 (adaptações para `ci.yml` do fork) |
| 16 | `198a4077` | `test: remove redundant provider, legacy delivery, and prose tests (#2402)` | PP | Lote 6 (preservando `openspec-code-review`, Lotes 3/4 e paridade PT-BR) |
| 17 | `bedc65de` | `chore(deps): bump the production-dependencies group across 1 directory with 2 updates (#2404)` | P | Lote 1 |
| 18 | `28818247` | `Version Packages (#2425)` | PU | — |
| 19 | `28c09f2a` | `ci: bump actions/setup-node (#2429)` | P | Lote 1 |
| 20 | `57be5891` | `chore(deps): bump the website-dependencies group across 1 directory with 5 updates (#2432)` | PU | — |
| 21 | `f0c26a95` | `chore(deps): bump minimatch, skills, and @types/node (#2433)` | P | Lote 1 |
| 22 | `3a369962` | `docs(community): add ks-gated schema (#2437)` | P | Lote 7 (`docs/customization.md` + `docs/pt-BR/customization.md`) |

## 2. Lotes executados na branch `sync/upstream_20261218`

1. **Lote 1 (`d96b913d`)** — `chore(deps): atualizar dependências de segurança e ajustes de CI do upstream`: bumps de segurança/produção (`tar`, `cross-spawn`, `minimatch`, `skills`, `@types/node`, `pnpm-lock.yaml`) e otimizações de CI.
2. **Lote 2 (`7ce51a90`)** — `perf(config): isolar leitura de configuração sem carregar Zod nem skills`: leitura leve de configuração global evitando carregar Zod e catálogo completo de skills no caminho crítico.
3. **Lote 3 (`c994169a`)** — `feat(skills): reportar prompts no dry-run, persistir escopo de projeto e proteger skills globais editadas`: campos `asks` e `globalSkills` em `update --dry-run --json`, gravação de `skillsScope: project` em `openspec init --scope project` e proteção interativa/`--force` para skills globais modificadas.
4. **Lote 4 (`8c6faaef`)** — `feat(templates): adicionar verificação de raiz no roteador, referência project-config e presets`: verificação prévia de raiz no roteador `/openspec`, referência `references/project-config.md` com contratos de `openspec/config.yaml` e suporte a presets em `propose`/templates; regeneração de `skills/**` e hashes de paridade.
5. **Lote 5 (`019d3514`)** — `feat(presets): portar presets compartilhados entre projetos e CLI openspec preset`: implementação completa de presets (`src/core/presets/*`), subcomandos `openspec preset add|update|extract`, `--preset` em `new change` e `instructions create`, combinação de configurações (`schema`, `context`, `rules`, `operations`, `lifecycle`), download cache em `XDG_DATA_HOME/openspec/presets/`, catálogo PT-BR (`PRESET_MESSAGES`) e suítes unitárias/E2E.
6. **Lote 6 (`a1078cc6`)** — `test: remover testes redundantes de adapters, delivery legado e prosa preservando cobertura do fork`: remoção de 24 suítes redundantes do upstream (`command-generation/`, `warp`, prose tests), atualização de `ci.yml` e preservação de cobertura do fork (`openspec-code-review`, `upgrade-to-3-docs-claims`, `setup-docs-claims`, `skills.sh`).
7. **Lote 7 (`77e6d1e8`)** — `docs: portar guias de lifecycle actions, presets, dry-run/skills e schema ks-gated (EN + PT-BR)`: criação de `docs/lifecycle-actions.md`, `docs/pt-BR/lifecycle-actions.md`, `docs/presets.md`, `docs/pt-BR/presets.md`; atualização de `customization.md`, `cli.md`, `team-workflow.md`, `glossary.md`, `README.md` (EN + PT-BR, incluindo `ks-gated`); porte de `test/lifecycle-docs-claims.test.ts` e `test/presets-docs-claims.test.ts` registrados em `.github/workflows/ci.yml`.
8. **Lote 8** — Registro de `PLANO-sync-upstream-20261218.md`, `.changeset/sync-upstream-2-4-1.md`, atualização de `.upstream-sync.json`, tag local `synced/upstream-v2.4.1`, validação final completa e smoke tests reais de CLI.
