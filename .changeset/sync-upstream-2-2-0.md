---
"@dynamicworks/br-openspec": major
---

Sincroniza o BR-OpenSpec com o upstream Fission-AI/OpenSpec (`@fission-ai/openspec@1.14.3` `c794978f` → pós-`v2.2.0` `5ef1c351`) e prepara o lançamento **3.0.0** do fork `@dynamicworks/br-openspec`.

### Mudanças incompatíveis (3.0.0)

- **Entrega somente por skills em `.agents/skills/`** — o BR-OpenSpec 3.0 aposentou os arquivos de slash command `/opsx:*` por ferramenta e passou a instalar **apenas skills**, mantidas em uma única cópia compartilhada (via pacote `skills@1.9.0`) com links simbólicos para ferramentas que leem diretórios próprios (como `.claude/skills/`). No upgrade, `openspec update` remove arquivos de comando legados não modificados e substitui as pastas das skills embutidas pela versão instalada da CLI — **salve quaisquer edições feitas em skills embutidas antes de atualizar**. Veja `docs/pt-BR/upgrade-to-3.md`.
- **Escopo global por padrão no `init`** — `openspec init` agora instala as skills uma vez por máquina em `~/.agents/skills/` (`--scope global`), gravando a entrada do fork (`dynamicworks-com-br/BR-OpenSpec`, ref `@dynamicworks/br-openspec@<versão>`) no lock global `~/.agents/.skill-lock.json`. Equipes que versionam skills no Git continuam podendo usar `--scope project` ou `skillsScope: project` em `openspec/config.yaml` (ou `OPENSPEC_SKILLS_SCOPE=project`).
- **Configuração `delivery` aposentada** — `openspec config set delivery ...` não altera mais nada e exibe nota informando que o BR-OpenSpec 3.0 instala apenas skills.
- **Amazon Q Developer aposentado** — `--tools amazon-q` falha com orientação para migrar ao Kiro (`--tools kiro`); `openspec update` limpa os arquivos legados de `.amazonq` quando intactos.
- **Node.js ≥ 22.20.0** — o pacote npm agora exige Node.js 22.20.0 ou superior (alinhado ao fim de vida do Node 20 e ao piso do pacote `skills@1.9.0`). Usuários sem Node 22.20+ podem usar o novo binário standalone.

### Novos recursos

- **Skill roteadora `/openspec` com `references/`** — instalada em todos os perfis (`core` e `custom`) para direcionar pedidos em linguagem natural para a skill adequada, preservando a rota para a skill `openspec-code-review` do BR-OpenSpec.
- **Um texto por skill** — todas as skills têm conteúdo canônico único (sem variações `optional-workflow` em tempo de geração).
- **Lifecycle Actions** — ações consultivas declaradas em `lifecycle:` no `openspec/config.yaml` para os hooks `change.create.before`, `change.create.completed`, `change.apply.before`, `change.apply.completed`, `change.archive.before` e `change.archive.completed`, com inspeção somente leitura (`openspec lifecycle actions [--at <hook>] [--json]`), validação integrada (`openspec validate --all`), comando `openspec instructions create --json` e checkpoints nas skills de Create, Apply e Archive.
- **Binários standalone (Bun) e `openspec install [version]`** — instaladores `scripts/binary/install.sh` e `install.ps1` (PT-BR, ASCII seguro para PowerShell 5.1), workflow `.github/workflows/binaries.yml` publicando assets + `SHA256SUMS` na tag `@dynamicworks/br-openspec@X.Y.Z`, detecção de versão standalone via `releases.atom`, suporte a Nix (sem Homebrew) e dica única para migração do npm ao binário.
- **Upgrade seguro e `openspec update --dry-run [--json]`** — compara arquivos legados com fingerprints de releases do upstream e do próprio BR-OpenSpec (2.0.0–2.3.0) antes de remover qualquer arquivo, preservando arquivos editados pelo usuário.
- **Documentação bilíngue 3.0 (EN + PT-BR)** — novos guias `docs/upgrade-to-3.md` e `docs/pt-BR/upgrade-to-3.md`, migração completa das referências `/opsx:*` para `/openspec-*` em toda a documentação e testes de paridade de documentação no CI.

### Correções

- **Parser e validação** — suporte a fences com crase no info string, `###Requirement:` sem espaço, `#` de fechamento em cabeçalhos, tratamento de `config.yaml` inválido, validação de passos de cenário, seções desconhecidas, blocos `MODIFIED` longos e frontmatter.
- **Archive e templates** — `Purpose` com linha em branco, continuação iniciada por `<`, tarefas em múltiplas linhas, `REMOVED` por nome exato, verificação do destino do archive antes do sync e handoffs atualizados em `continue` e `update`.
- **CLI e completions** — schema na linha de progresso, carregamento sob demanda do `ora`, `openspec feedback` alinhado ao formulário de bug do fork, completion Zsh respeitando `$ZDOTDIR` e detecção correta de `cmd.exe` vs PowerShell.
- **Correções pré-existentes no fork** — `propose` deixou de chamar o comando inexistente `openspec context --json` (agora usa `openspec instructions create --json`) e `openspec list --json` fora de um projeto agora retorna `"root": null`.
- **Checagem de versão** — `openspec version --check` agora força a consulta explícita mesmo com telemetria desativada, e a checagem standalone considera apenas releases com `SHA256SUMS` publicado.

### Fora deste porte

O subsistema `workspace`/`stores` beta (`src/core/store`, `root-selection.ts`, `--store`, `openspec doctor`, `commands/shared-output.ts`), `website/`, `docs-lab/`, Homebrew e a linha 3.x de Changesets continuam fora deste porte. O publish no npm permanece usando `NPM_TOKEN` e o gerenciador permanece `pnpm@9.15.9`.
