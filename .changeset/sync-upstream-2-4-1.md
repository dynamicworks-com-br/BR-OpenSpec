---
"@dynamicworks/br-openspec": minor
---

Sincroniza o BR-OpenSpec com o upstream Fission-AI/OpenSpec (`5ef1c351` → pós-`v2.4.1` `3a369962`).

### Novos recursos

- **Presets compartilhados entre repositórios (`openspec preset`)** — reutilize a mesma configuração do BR-OpenSpec (`schema`, `context`, `rules`, `operations` e `lifecycle`) entre vários projetos a partir de um repositório Git (fixado por `sha` completo) ou pasta local (`path:`):
  - Novos comandos `openspec preset add <preset...> <repo-ou-caminho>`, `openspec preset update [repo]` e `openspec preset extract <preset> <caminho>`.
  - Nova flag `--preset <nome>` em `openspec new change` e `openspec instructions create` (mutuamente exclusiva com `--schema`), exibição de `Preset:` em `status`/`instructions` e cache de downloads em `$XDG_DATA_HOME/openspec/presets/` (`~/.local/share/openspec/presets/` ou `%LOCALAPPDATA%\openspec\presets\`).
- **Pré-visualização estendida em `openspec update --dry-run --json`** — passa a incluir `asks` (indicando se a execução interativa pediria confirmação) e o objeto `globalSkills` (`write`, `changes[].edit` como `clean`/`edited`/`unknown` e `toolSelectionPending`).

### Melhorias e correções

- **Proteção a skills globais editadas** — `openspec init` e `openspec update` detectam skills globais modificadas localmente antes de substituí-las ou removê-las, solicitando confirmação interativa (ou descartando apenas com `--force`).
- **Persistência de escopo de projeto no `init`** — `openspec init --scope project` grava `skillsScope: project` em `openspec/config.yaml` quando a configuração ainda não definia o escopo.
- **Leitura leve de configuração** — isola a leitura da configuração global para evitar carregar Zod e descoberta completa de ferramentas quando não necessários.
- **Templates e skill roteadora `/openspec`** — adiciona verificação prévia de raiz do projeto, guia de referência `project-config.md` e suporte a `--preset` nos fluxos de criação.
- **Documentação bilíngue (EN + PT-BR)** — novos guias de `Presets` e `Lifecycle Actions`, referência de CLI e `config.yaml` atualizadas, inclusão do schema da comunidade `ks-gated` e novas suítes automatizadas de `docs-claims` no CI.
- **Segurança e dependências** — atualização de dependências (`tar`, `cross-spawn`, `minimatch`, `skills`, `@types/node`) alinhada ao upstream.
