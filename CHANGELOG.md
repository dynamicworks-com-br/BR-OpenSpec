# @dynamicworks/br-openspec

## 3.0.0

### Major Changes

- [#32](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/32) [`c18fa51`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/c18fa512e7fbcaa2f9a5be7b7cd081552abdc76e) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza o BR-OpenSpec com o upstream Fission-AI/OpenSpec (`@fission-ai/openspec@1.14.3` `c794978f` → pós-`v2.2.0` `5ef1c351`) e prepara o lançamento **3.0.0** do fork `@dynamicworks/br-openspec`.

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

### Minor Changes

- [#32](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/32) [`630c1bc`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/630c1bcbc6fafdc17a5bed4c9eda28e3fe3bf68c) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza com o upstream Fission-AI/OpenSpec (pós-v1.7.0 `45cca5db` → pós-v1.11.0 `d0071d73`), cobrindo as releases v1.8.0, v1.9.0, v1.10.0 e v1.11.0.

  ### Novos recursos

  - **Aposentadoria de capabilities no archive** — uma alteração que declara `retire_capabilities: true` no `.openspec.yaml` pode aposentar uma capability cujo último requisito ela remove: o `openspec archive` exclui o `spec.md` principal em vez de abortar. Sem o marcador, o archive para antes de tocar em arquivos e diz exatamente o que adicionar. `--no-validate` nunca aposenta.
  - **Archive transacional** — o destino é verificado e reivindicado (lock `.openspec-archive.lock`) antes de qualquer escrita em specs; fingerprints detectam edições concorrentes; snapshots permitem rollback; aposentadorias só acontecem depois que todas as escritas terminam.
  - **`openspec show <alteração> --diff`** — imprime o diff por requisito de cada delta contra o spec principal, em vez de reimprimir o bloco inteiro: adições em verde, remoções em vermelho, texto completo dos `ADDED`, Reason/Migration dos `REMOVED` e `FROM`/`TO` dos `RENAMED`.
  - **`openspec status --all`** — status de todas as alterações ativas num único processo, em texto ou `--json`.
  - **`openspec validate --archived`** — verifica a conclusão de tarefas das alterações já arquivadas, com exit 1 quando alguma ficou incompleta.
  - **`openspec init --language <idioma>`** — grava a instrução de idioma no `openspec/config.yaml` de um projeto novo (ex.: `--language "Português (pt-BR)"`), recusando sobrescrever a configuração de um projeto existente.
  - **Arquivos do GitHub Copilot coding agent** — `openspec init` gera `copilot-setup-steps.yml` e `openspec.agent.md`, opt-in por `--copilot-cloud` / `--no-copilot-cloud`.
  - **Ferramentas novas** — Zed Agent, Atlassian Rovo Dev CLI, MiniMax Code e Command Code (com adapter de comandos `/opsx-*`).
  - **`telemetry.enabled` no config global** — `openspec config set telemetry.enabled false` desliga a telemetria sem `--allow-unknown`.

  ### Correções

  - **Codex agora é skills-only** — o adapter de custom prompts foi aposentado e as skills passam a ser instaladas em `.agents/skills` (raiz canônica compartilhada com Antigravity, Zed e o alvo `agents`, com um único dono por raiz). Prompts legados em `~/.codex/prompts` são limpos por allowlist, e só depois que a skill substituta existe. O upgrade legado não sequestra mais o alvo `agents`.
  - **Antigravity** migra de `.agent` para `.agents`, com a raiz antiga reconhecida e migrada.
  - **Segurança de caminhos** — artefatos de spec, schema, template e skill só são lidos, escritos ou removidos dentro do diretório permitido: symlinks e nomes que escapam da raiz passam a ser recusados em `change`, `spec`, `schema`, `archive`, `init`, `update`, `instructions`, `templates` e no `openspec tools`. `init`/`update` agora falham com exit ≠ 0 quando uma ferramenta não pôde ser configurada.
  - **`openspec tools --remove`** também limpa as skills deixadas nas raízes legadas, então a remoção deixa de ser desfeita em silêncio pelo `update` seguinte.
  - **Validação** — requisitos sem `SHALL`/`MUST` viram **aviso** em vez de erro (o formato continua recomendado, e `--strict` continua reprovando), o que desbloqueia specs escritas em português; numeração ambígua de tarefas é reportada; todo cabeçalho de nível 4 conta como cenário na guarda de perda; um `## Purpose` deixado como placeholder do archive é sinalizado; alterações de schema sem spec continuam válidas.
  - **Archive/sync de specs** — EOF canônico no spec reconstruído, linhas em branco preservadas ao redor de `## Requirements`, ordem dos requisitos preservada ao renomear, e nenhum código de escape ANSI escrito quando a saída é redirecionada.
  - **Schema** — `schema fork` preserva comentários, block scalars e ordem de chaves do YAML; `schema init --default` de fato define o padrão.
  - **Templates de workflow** — o corpo de instruções do apply é compartilhado entre skill e comando; o apply expõe escopo adiado em vez de simplificar tarefas em silêncio; o explore faz o scaffold antes de capturar artefatos, pede confirmação explícita antes de escrever e usa ASCII nos diagramas; o propose espera pedido explícito de implementação e respeita o schema pedido; caminhos aninhados de spec são preservados; as tarefas geradas incluem como verificar cada uma.
  - **Telemetria** — o aviso de primeira execução vai para stderr e é suprimido em modo `--json`.
  - **`openspec feedback`** mantém o relatório completo no corpo da issue.
  - **Completions** — o gerador Fish deixa de cair em nomes de arquivo; a dica de completions passa a ser impressa pela própria CLI.
  - **Adapters** — OpenCode e Pi passam os argumentos digitados pelo usuário para o workflow; `openspec update` só sugere reiniciar a IDE quando alguma ferramenta afetada é embutida em IDE; os profiles incluem `sync` junto com os workflows de archive.

  ### Segurança e manutenção

  - O pacote **não executa mais nenhum script de instalação**: `scripts/postinstall.js` foi removido e a dica de completions passou para a CLI.
  - Overrides de `js-yaml`, `nanoid`, `brace-expansion` e `postcss`; `pnpm audit --audit-level high` limpo.
  - Migração para `@inquirer/prompts` v8 (com `@inquirer/core` 12), preservando a dica de teclas em PT-BR; nova dependência `diff` para o `show --diff`.
  - `dependabot.yml` passa a ignorar majors não suportados; filtros de path e permissões por job nos workflows de CI.

- [#32](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/32) [`bbbc0fd`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/bbbc0fd82cf983594d8a0c3102a49f52627a1b00) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza com o upstream Fission-AI/OpenSpec (pós-v1.11.0 `d0071d73` → `@fission-ai/openspec@1.14.3` `c794978f`). A versão do fork permanece 2.3.0 até o PR de versionamento.

  ### Novos recursos

  - **`openspec list --archived` e `--all`** — lista alterações arquivadas e, no JSON, inclui a raiz real do projeto. `--archived` e `--all` só valem ao listar alterações.
  - **`openspec version`** — informa a versão instalada, a origem e se há atualização. `--upgrade` não faz parte deste porte.
  - **Alterações aninhadas** — um diretório que só agrupa outras alterações não é listado, visualizado, arquivado nem tratado como alteração. O archive recusa com diagnóstico de máquina (`archive_change_is_namespace_folder`).
  - **`openspec archive --json`** — um único documento no stdout: sucesso com `specsUpdated` e avisos, ou `archive: null` com `status` quando a limpeza da aposentadoria ou uma falha anterior à mutação impede um sucesso silencioso.
  - **Avisos no apply** — uma alteração pronta sem deltas de spec e sem `skip_specs: true` é avisada, assim como um delta escrito fora de `specs/<capability>/spec.md`. O rastreamento de tarefas segue cada arquivo concreto de `apply.tracks`, inclusive globs, e registra arquivos ilegíveis em vez de descartar o restante.
  - **Próximo passo no status** — o texto e o JSON (`nextSteps`) nomeiam o mesmo comando. Instruções de artefato glob incluem `resolvedOutputPath` e `existingOutputPaths`.
  - **Init** — diretórios vazios de specs e archive ganham `.gitkeep`; o seletor de ferramentas aceita aliases; o sucesso nomeia os workflows que o perfil deixou de fora; a dica de reinício da IDE só aparece quando faz diferença.

  ### Correções

  - **Caminhos** — um symlink de spec que sai do projeto é recusado em validate/show/list. O nome de alteração e o id de spec são validados segmento a segmento. O relativo do delta arquivado é medido antes da movimentação, então um `changes/` ou `specs/` linkado não acusa delta alterado.
  - **Apply bloqueado** — a cadeia de pré-requisitos ausentes é nomeada na ordem de construção, sem apontar para um workflow que o perfil não instalou.
  - **Instruções** — tags do envelope de artefato são escapadas. O placeholder de Purpose `A definir` conta como placeholder do archive.
  - **Completions** — o zsh completa nomes de schema. A dica de instalação grava o arquivo temporário de forma atômica.

  ### Fora deste porte

  O subsistema de stores (workspace, planning home, doctor, `--store`) continua adiado. Website, docs-lab, changesets e changelog do upstream não foram importados. O publish segue com `NPM_TOKEN`. O gerenciador permanece pnpm 9 e o Vitest permanece na linha 3.

- [#32](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/32) [`0726e6b`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/0726e6b4ebb6ca1c850f982319430ac5ae9039e1) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza o BR-OpenSpec com o upstream Fission-AI/OpenSpec (`5ef1c351` → pós-`v2.4.1` `3a369962`).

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

## 2.3.0

### Minor Changes

- [#18](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/18) [`58b49b7`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/58b49b717d46c1cafb86501a7f4c6190d97d73a6) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza com o upstream Fission-AI/OpenSpec (pós-v1.6.0 `596d6ba7` → pós-v1.7.0 `45cca5db`).

  ### Novos recursos

  - **`skip_specs` para alterações sem deltas** — uma alteração que declara `skip_specs: true` nos metadados (`.openspec.yaml`) é aceita pelo `validate` mesmo sem specs de delta; o status marca os artefatos de spec como `skipped` (`[~]`) e o `apply` não bloqueia neles.
  - **Contexto de runtime e orientação por operação** — o `config.yaml` aceita `operations.apply`/`operations.archive` com `guidance` própria, e o `context`/`rules` do projeto é injetado nas instruções em runtime. Novo comando `openspec instructions archive` devolvendo contexto + orientação da operação.
  - **Upgrade de CLI desatualizado no `openspec update`** — o update verifica o registry npm (uma request, sem cache, desligável com `OPENSPEC_NO_UPDATE_CHECK`) e oferece `npm install -g @dynamicworks/br-openspec@latest` quando há versão mais nova — apenas interativo, nunca em CI, com detecção de gerenciador (npm/pnpm/yarn/bun/volta) e recusa de downgrade https→http.
  - **Alvo `agents` compartilhado** — `openspec init --tools agents` instala as skills em `.agents/skills/`, diretório compartilhado entre assistentes.
  - **Devin Desktop (ex-Windsurf)** — a ferramenta foi renomeada seguindo o upstream (`.windsurf` → `.devin`); `init`/`update` migram o conteúdo legado (com consentimento no modo interativo) e `--tools windsurf` continua aceito como alias.
  - **Zoo Code (ex-Roo Code)** — renomeação de exibição seguindo o upstream (id `roocode` e diretório `.roo` preservados).

  ### Correções

  - **Archive** — specs principais novos herdam o `## Purpose` do delta; deltas `REMOVED` já sincronizados viram no-op (com aborto em caso de near-miss de nome); aviso antes de descartar nota/prosa absorvida por um requisito; erro não-interativo agora diz exatamente qual flag passar (ex.: `--yes`); verificação de cenários consciente de fences e multiplicidade; bulk archive honra "Cancelar", decide inclusão/exclusão por delta (`sync skipped`) e verifica os main specs antes de mover cada alteração.
  - **Validação** — rejeita delta spec solto na raiz de `specs/`; reporta cenários que um `MODIFIED` descartaria ("scenario loss"), com paridade validate↔archive; aceita nomes de alteração com prefixo numérico e limita nomes a 200 caracteres; divisores (`---`) dentro de seções delta não viram mais requisitos fantasma; BOM UTF-8 tratado nos parsers.
  - **Schema** — diretórios de schema symlinkados são resolvidos; `schema init --force` valida artefatos antes de sobrescrever; multi-select com marcadores de checkbox `[x]`/`[ ]`.
  - **Templates de workflow** — archive não arquiva antes do sync de specs terminar (e `/opsx:sync` respeita subconjunto de deltas do caller); sem segundo prefixo de data em nomes já datados; sync-specs mostra o formato do main spec e MODIFIED carrega o requisito inteiro; explore lê `context`/`rules` do projeto; `propose` não pula mais o artefato `specs` (fecho transitivo de dependências); campo `instruction` do schema é autoritativo; auto-seleção da única alteração ativa; instruções neutras de perguntar ao usuário (sem nomes de ferramentas de um vendor só); `design.md` não repete a proposta.
  - **Init/Onboarding** — ferramentas sem adapter de comando referenciam skills (`/openspec-*`, `/skill:openspec-*` no Kimi Code) em vez de comandos inexistentes; o welcome só anuncia slash commands que o perfil instala e respeita reduced-motion/`--no-animation`/`OPENSPEC_NO_ANIMATION`.
  - **Update** — regenera arquivos de comando de ferramentas configuradas sem skills (detecção por fingerprint de conteúdo); migração e menu de upgrade legado usam a grafia de invocação correta por ferramenta.
  - **Adapters** — escape consistente de frontmatter YAML em todos os adapters (incl. caracteres de controle como `\xHH`); referências a slash commands usam o nome que cada ferramenta registra (`@opsx-*` no Amazon Q, `$openspec-*` no Codex, `/opsx-*` hifenizado onde aplicável).
  - **CLI** — `status` ordena artefatos pela declaração do schema (não alfabética); alterações são resolvidas pelo diretório (sem exigir `proposal.md`); sub-tarefas indentadas contam no progresso; `feedback` funciona em repositórios sem o rótulo `feedback`.
  - **Telemetria** — evento de uso enviado por HTTP direto (timeout 1s, fire-and-forget), eliminando a dependência `posthog-node`.

  ### Segurança

  - Novo `SECURITY.md` (PT-BR) com a política de segurança, `.github/dependabot.yml` e workflow `security.yml` (dependency-review em PRs + `pnpm audit` semanal).
  - Guards contra chaves de prototype (`__proto__` etc.) em caminhos de `config set` (comparação literal, visível a análise estática).
  - Override de `brace-expansion` e lockfile com **zero vulnerabilidades** no `pnpm audit`; testes migrados para temp dirs via `mkdtemp`.

  ### Documentação

  - 4 novos schemas comunitários no catálogo (`customization.md`), seção "Instale com seu assistente de IA" (prompt de setup em 15 páginas), instruções de instalação via Deno, e docs de grafia de invocação por ferramenta — tudo em EN + PT-BR.

  ### Manutenção

  - Deps: `eslint` 10, `typescript` 6, `ora` 9, `chalk` 5.6.2, `zod` 4.4.3, `@changesets` 2.31.1, `typescript-eslint` 8.65, `@types/node` realinhado ao floor Node 20.19, nova devDep `smol-toml`; `posthog-node` removido.
  - CI: bumps de actions (checkout v7, setup-node v7, pnpm/action-setup v6, nix-installer v22); `flake.nix` passa a buildar com Node 22 (hash recomputado).
  - Novo script `pnpm regen:parity-hashes` para regenerar os hashes dourados dos templates; testes e2e invocam o CLI sem shell.

## 2.2.0

### Minor Changes

- [#16](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/16) [`da38a63`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/da38a637fc2ef1eee852b4b25f4fd75aadbdeb20) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza com o upstream Fission-AI/OpenSpec (v1.4.1 → pós-v1.6.0, commit `596d6ba7`).

  ### Novos recursos

  - **Novo workflow `/opsx:update`** — revisa os artefatos de planejamento de uma alteração e os mantém coerentes (modo direcionado e auditoria), sem editar código. Entra no perfil `core`, que passa a ter 6 workflows (`propose`, `explore`, `apply`, `update`, `sync`, `archive`). O `openspec status --json` agora inclui `artifactPaths` com os caminhos de saída resolvidos dos artefatos.
  - **Skills publicados no skills.sh** — os 13 skills de workflow (incluindo o `openspec-code-review`, exclusivo do fork) são gerados estaticamente em `skills/` (`pnpm generate:skills`) e podem ser instalados com `npx skills add dynamicworks-com-br/BR-OpenSpec`.
  - **Pré-aprovação do CLI** — skills e slash commands gerados passam a incluir `allowed-tools: Bash(openspec:*)` no frontmatter.
  - **Kimi CLI → Kimi Code** — a ferramenta foi renomeada seguindo o upstream (`.kimi` → `.kimi-code`); `openspec init` e `openspec update` migram automaticamente as skills gerenciadas do diretório legado.
  - **Referências de skill na entrega skills-only** — com `delivery: 'skills'`, os SKILL.md gerados referenciam skills (`/openspec-*`) em vez de comandos `/opsx:*` não gerados.
  - **Containers JSON no `config set`** — valores como `["new","ff"]` ou `{"a":1}` são interpretados como arrays/objetos.

  ### Correções

  - **Validação e resolução de alterações** — `validate`, `view` e `archive` convergem para a mesma resolução canônica: o `validate` encontra alterações pelo diretório em disco (mesmo sem `proposal.md`), delta specs aninhados (`specs/<área>/<capacidade>/spec.md`) são descobertos recursivamente, e o progresso de tarefas conta checkboxes em todos os arquivos do glob `generates` do schema.
  - **Parser de specs** — leitor de requisitos unificado: corpo multi-linha, conteúdo dentro de fenced code blocks ignorado (sem requisitos/seções fantasma), metadados `**X**:` pulados, e nota informativa quando um cabeçalho `###` não-`Requirement:` é ignorado pela validação. A dica de SHALL/MUST no corpo (e não só no cabeçalho) agora vale também para specs principais.
  - **Specs aninhados** — todo o pipeline (parse, apply, sync, archive, list, view) descobre specs em subdiretórios recursivamente, corrigindo perda silenciosa de dados em layouts `specs/<área>/<capacidade>/spec.md`.
  - **Archive** — retorna exit code 1 quando a validação bloqueia o arquivamento; aborta um `MODIFIED` que perderia cenários existentes ("scenario drift"); trata deltas `ADDED`/`RENAMED` já sincronizados como no-op; e não empilha um segundo prefixo de data em alterações que já começam com `AAAA-MM-DD-`.
  - **Datas locais** — valores de data do CLI (prefixo do archive, `created` de novas alterações) usam o fuso horário local em vez de UTC.
  - **Completions** — os instaladores verificam permissões de escrita antes de gravar/remover scripts e perfis; a detecção de shell consulta o processo pai (corrige a instalação para usuários de fish).
  - **`--change` em `status`/`instructions`** — aceita nomes de alterações existentes em disco (ex.: começando com dígito); a validação kebab-case continua só na criação.
  - **`config`** — o aviso de chave `rules:` desconhecida não dispara mais para artefatos de outro schema; `config profile` aplica a atualização em processo (sem `npx`) e reporta a razão em caso de falha.
  - **`update`** — o aviso para perfis personalizados agora lista os workflows do core que estão faltando (substituindo a nota específica do workflow sync).
  - **Adapters de comandos** — carriage returns em valores do frontmatter YAML são escapados corretamente (round-trip YAML seguro em descrições CRLF).
  - **UI** — a tela de boas-vindas não quebra mais as setas/espaço dos prompts seguintes no Windows.
  - **Templates de workflow** — instruem a reler artefatos de dependência do disco antes de criar o próximo; "Cancelar" no prompt de sync do archive agora aborta (antes arquivava mesmo assim); saída de sucesso do archive não é mais fixa; code fences com identificador de linguagem.
  - **Instruções do schema** — a orientação de specs agora define spec como contrato de comportamento (o que incluir/evitar) e exige que perguntas abertas bloqueantes sejam resolvidas com o usuário antes de escrever as tarefas.

  ### Documentação

  - **13 páginas novas** em `docs/` (EN) e `docs/pt-BR/`: home de documentação, overview, explore, existing-projects, editing-changes, reviewing-changes, writing-specs, team-workflow, how-commands-work, examples, faq, glossary e troubleshooting.
  - Seções de atualização/desinstalação no guia de instalação, formato de nome de alterações (`openspec new change`), exemplo real de spec delta no README e melhorias de descobribilidade no loop explore → propose → apply → archive.

  ### Manutenção

  - Dependências de desenvolvimento atualizadas (vitest 3.2.6, typescript-eslint 8.62.0, @inquirer 10.3.2/7.10.1) por segurança.
  - `package-lock.json` obsoleto removido; `packageManager: pnpm@9.15.9` fixado no `package.json`.
  - CI: matrix (Ubuntu/macOS/Windows) também em PRs, com paralelismo por SO; helpers de teste endurecidos para Windows (kill de árvore de processos, timeout com tail de saída, cleanup com retry).
  - Nova skill de manutenção `.agents/skills/release-br-openspec` com o processo de release do fork.

## 2.1.0

### Minor Changes

- [#13](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/13) [`5554f68`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/5554f68ef0c0ffd33fa4bf2f8db957de511a2a99) Thanks [@lvcas-dotcom](https://github.com/lvcas-dotcom)! - Adiciona o workflow /opsx:code-review para realizar revisão de código

- [#15](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/15) [`46fe742`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/46fe742a036107b62e099cf3042b62def69f2444) Thanks [@fkmatsuda](https://github.com/fkmatsuda)! - Sincroniza com o upstream Fission-AI/OpenSpec v1.4.1.

  ### Novos recursos

  - **Suporte ao Mistral Vibe** — o `openspec init` passa a configurar o Mistral Vibe como ferramenta baseada em skills usando `.vibe/skills/`.
  - **Workflow de sync no perfil padrão** — o perfil `core` agora inclui o workflow de sincronização, então novas instalações já geram as skills e os comandos `/opsx:sync`.

  ### Correções

  - **Cabeçalhos de requisito sem distinção de maiúsculas/minúsculas** — os cabeçalhos `### Requirement:` passam a ser interpretados independentemente da capitalização (e sem espaço após `###`), evitando falhas de parsing.
  - **Conclusão de comandos no zsh com Oh My Zsh** — o tab completion deixa de duplicar o `compinit` sob o Oh My Zsh; a auto-configuração do `.zshrc` ocorre apenas no Zsh padrão.
  - **Resolução de caminhos de dados global** — separadores de caminho determinísticos por plataforma (Windows/POSIX) em `getGlobalDataDir`.

  ### Outros

  - **Dicas de validação mais claras** — quando um requisito tem SHALL/MUST apenas no cabeçalho, o `openspec validate` indica mover a palavra-chave para o corpo do requisito.
  - **Integração de ferramentas alinhada** — o rótulo do Kimi acompanha o upstream (`Kimi CLI`) e as listas de ferramentas de IA (docs EN/PT-BR) ficam consistentes.

## 2.0.1

### Patch Changes

- [#8](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/8) [`ecc781e`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/ecc781e6dc2502a1e202a82bdb5cbad8ab9bcab3) Thanks [@boligon](https://github.com/boligon)! - Centraliza strings hardcoded em inglês no catálogo de mensagens pt-BR

## 2.0.0

### Major Changes

- [#6](https://github.com/dynamicworks-com-br/BR-OpenSpec/pull/6) [`62c7f92`](https://github.com/dynamicworks-com-br/BR-OpenSpec/commit/62c7f92137a059e030b5fc7552c93573a393518a) Thanks [@boligon](https://github.com/boligon)! - "feat: atualização de referências para o novo repositório"

## 1.3.1

### Patch Changes

- [#995](https://github.com/Fission-AI/OpenSpec/pull/995) [`d1f3861`](https://github.com/Fission-AI/OpenSpec/commit/d1f3861d9ec694cc924b042b5da01963dcf93137) Thanks [@TabishB](https://github.com/TabishB)! - ### Bug Fixes

  - **Canonical artifact paths** — Workflow artifact paths are now resolved via the native `realpath`, so symlinks and case-insensitive filesystems no longer cause path mismatches during apply and archive.
  - **Glob apply instructions** — Apply instructions with glob artifact outputs now resolve correctly, and literal artifact outputs are enforced to be file paths.
  - **Hidden main spec requirements** — Requirements nested inside fenced code blocks or otherwise hidden in main specs are now detected during validation.
  - **Clean `--json` output** — Spinner progress text no longer leaks into stderr when `--json` is passed, so AI agents that combine stdout and stderr can parse the JSON reliably.
  - **Silent telemetry in firewalled environments** — PostHog network errors are now swallowed with a 1s timeout and retries/remote config disabled, so OpenSpec no longer surfaces `PostHogFetchNetworkError` in locked-down networks. Telemetry opt-out is documented earlier in the README, installation guide, and CLI reference.

## 1.3.0

### Minor Changes

- [#952](https://github.com/Fission-AI/OpenSpec/pull/952) [`cce787e`](https://github.com/Fission-AI/OpenSpec/commit/cce787ec4083da2b27781f6786f5ce0002909a7b) Thanks [@TabishB](https://github.com/TabishB)! - ### New Features

  - **Junie support** — Added tool and command generation for JetBrains Junie
  - **Lingma IDE support** — Added configuration support for Lingma IDE
  - **ForgeCode support** — Added tool support for ForgeCode
  - **IBM Bob support** — Added support for IBM Bob coding assistant

  ### Bug Fixes

  - **Shell completions opt-in** — Completion install is now opt-in, fixing PowerShell encoding corruption
  - **Copilot auto-detection** — Prevented false GitHub Copilot detection from a bare `.github/` directory
  - **pi.dev command generation** — Fixed command reference transforms and template argument passing

### Patch Changes

- [#760](https://github.com/Fission-AI/OpenSpec/pull/760) [`61eb999`](https://github.com/Fission-AI/OpenSpec/commit/61eb999f7c6c0fc98d2e7f3678756fce6a3f4378) Thanks [@fsilvaortiz](https://github.com/fsilvaortiz)! - fix: OpenCode adapter now uses `.opencode/commands/` (plural) to match OpenCode's official directory convention. Fixes #748.

- [#759](https://github.com/Fission-AI/OpenSpec/pull/759) [`afdca0d`](https://github.com/Fission-AI/OpenSpec/commit/afdca0d5dab1aa109cfd8848b2512333ccad60c3) Thanks [@fsilvaortiz](https://github.com/fsilvaortiz)! - fix: `openspec status` now exits gracefully when no changes exist instead of throwing a fatal error. Fixes #714.

## 1.2.0

### Minor Changes

- [#747](https://github.com/Fission-AI/OpenSpec/pull/747) [`1e94443`](https://github.com/Fission-AI/OpenSpec/commit/1e94443a3551b228eecbc89e95d96d3b9600a192) Thanks [@TabishB](https://github.com/TabishB)! - ### New Features

  - **Profile system** — Choose between `core` (4 essential workflows) and `custom` (pick any subset) profiles to control which skills get installed. Manage profiles with the new `openspec config profile` command
  - **Propose workflow** — New one-step workflow creates a complete change proposal with design, specs, and tasks from a single request — no need to run `new` then `ff` separately
  - **AI tool auto-detection** — `openspec init` now scans your project for existing tool directories (`.claude/`, `.cursor/`, etc.) and pre-selects detected tools
  - **Pi (pi.dev) support** — Pi coding agent is now a supported tool with prompt and skill generation
  - **Kiro support** — AWS Kiro IDE is now a supported tool with prompt and skill generation
  - **Sync prunes deselected workflows** — `openspec update` now removes command files and skill directories for workflows you've deselected, keeping your project clean
  - **Config drift warning** — `openspec config list` warns when global config is out of sync with the current project

  ### Bug Fixes

  - Fixed onboard preflight giving a false "not initialized" error on freshly initialized projects
  - Fixed archive workflow stopping mid-way when syncing — it now properly resumes after sync completes
  - Added Windows PowerShell alternatives for onboard shell commands

## 1.1.1

### Patch Changes

- [#627](https://github.com/Fission-AI/OpenSpec/pull/627) [`afb73cf`](https://github.com/Fission-AI/OpenSpec/commit/afb73cf9ec59c6f8b26d0c538c0218c203ba3c56) Thanks [@TabishB](https://github.com/TabishB)! - ### Bug Fixes

  - **OpenCode command references** — Command references in generated files now use the correct `/opsx-` hyphen format instead of `/opsx:` colon format, ensuring commands work properly in OpenCode

## 1.1.0

### Minor Changes

- [#625](https://github.com/Fission-AI/OpenSpec/pull/625) [`53081fb`](https://github.com/Fission-AI/OpenSpec/commit/53081fb2a26ec66d2950ae0474b9a56cbc5b5a76) Thanks [@TabishB](https://github.com/TabishB)! - ### Bug Fixes

  - **Codex global path support** — Codex adapter now resolves global paths correctly, fixing workflow file generation when run outside the project directory (#622)
  - **Archive operations on cross-device or restricted paths** — Archive now falls back to copy+remove when rename fails with EPERM or EXDEV errors, fixing failures on networked/external drives (#605)
  - **Slash command hints in workflow messages** — Workflow completion messages now display helpful slash command hints for next steps (#603)
  - **Windsurf workflow file path** — Updated Windsurf adapter to use the correct `workflows` directory instead of the legacy `commands` path (#610)

### Patch Changes

- [#550](https://github.com/Fission-AI/OpenSpec/pull/550) [`86d2e04`](https://github.com/Fission-AI/OpenSpec/commit/86d2e04cae76a999dbd1b4571f52fa720036be0c) Thanks [@jerome-benoit](https://github.com/jerome-benoit)! - ### Improvements

  - **Nix flake maintenance** — Version now read dynamically from package.json, reducing manual sync issues
  - **Nix build optimization** — Source filtering excludes node_modules and artifacts, improving build times
  - **update-flake.sh script** — Detects when hash is already correct, skipping unnecessary rebuilds

  ### Other

  - Updated Nix CI actions to latest versions (nix-installer v21, magic-nix-cache v13)

## 1.0.2

### Patch Changes

- [#596](https://github.com/Fission-AI/OpenSpec/pull/596) [`e91568d`](https://github.com/Fission-AI/OpenSpec/commit/e91568deb948073f3e9d9bb2d2ab5bf8080d6cf4) Thanks [@TabishB](https://github.com/TabishB)! - ### Bug Fixes

  - Clarified spec naming convention — Specs should be named after capabilities (`specs/<capability>/spec.md`), not changes
  - Fixed task checkbox format guidance — Tasks now clearly require `- [ ]` checkbox format for apply phase tracking

## 1.0.1

### Patch Changes

- [#587](https://github.com/Fission-AI/OpenSpec/pull/587) [`943e0d4`](https://github.com/Fission-AI/OpenSpec/commit/943e0d41026d034de66b9442d1276c01b293eb2b) Thanks [@TabishB](https://github.com/TabishB)! - ### Bug Fixes

  - Fixed incorrect archive path in onboarding documentation — the template now shows the correct path `openspec/changes/archive/YYYY-MM-DD-<name>/` instead of the incorrect `openspec/archive/YYYY-MM-DD--<name>/`

## 1.0.0

### Major Changes

- [#578](https://github.com/Fission-AI/OpenSpec/pull/578) [`0cc9d90`](https://github.com/Fission-AI/OpenSpec/commit/0cc9d9025af367faa1688a7b2606a2549053cd3f) Thanks [@TabishB](https://github.com/TabishB)! - ## OpenSpec 1.0 — The OPSX Release

  The workflow has been rebuilt from the ground up. OPSX replaces the old phase-locked `/openspec:*` commands with an action-based system where AI understands what artifacts exist, what's ready to create, and what each action unlocks.

  ### Breaking Changes

  - **Old commands removed** — `/openspec:proposal`, `/openspec:apply`, and `/openspec:archive` no longer exist
  - **Config files removed** — Tool-specific instruction files (`CLAUDE.md`, `.cursorrules`, `AGENTS.md`, `project.md`) are no longer generated
  - **Migration** — Run `openspec init` to upgrade. Legacy artifacts are detected and cleaned up with confirmation.

  ### From Static Prompts to Dynamic Instructions

  **Before:** AI received the same static instructions every time, regardless of project state.

  **Now:** Instructions are dynamically assembled from three layers:

  1. **Context** — Project background from `config.yaml` (tech stack, conventions)
  2. **Rules** — Artifact-specific constraints (e.g., "propose spike tasks for unknowns")
  3. **Template** — The actual structure for the output file

  AI queries the CLI for real-time state: which artifacts exist, what's ready to create, what dependencies are satisfied, and what each action unlocks.

  ### From Phase-Locked to Action-Based

  **Before:** Linear workflow — proposal → apply → archive. Couldn't easily go back or iterate.

  **Now:** Flexible actions on a change. Edit any artifact anytime. The artifact graph tracks state automatically.

  | Command              | What it does                                         |
  | -------------------- | ---------------------------------------------------- |
  | `/opsx:explore`      | Think through ideas before committing to a change    |
  | `/opsx:new`          | Start a new change                                   |
  | `/opsx:continue`     | Create one artifact at a time (step-through)         |
  | `/opsx:ff`           | Create all planning artifacts at once (fast-forward) |
  | `/opsx:apply`        | Implement tasks                                      |
  | `/opsx:verify`       | Validate implementation matches artifacts            |
  | `/opsx:sync`         | Sync delta specs to main specs                       |
  | `/opsx:archive`      | Archive completed change                             |
  | `/opsx:bulk-archive` | Archive multiple changes with conflict detection     |
  | `/opsx:onboard`      | Guided 15-minute walkthrough of complete workflow    |

  ### From Text Merging to Semantic Spec Syncing

  **Before:** Spec updates required manual merging or wholesale file replacement.

  **Now:** Delta specs use semantic markers that AI understands:

  - `## ADDED Requirements` — New requirements to add
  - `## MODIFIED Requirements` — Partial updates (add scenario without copying existing ones)
  - `## REMOVED Requirements` — Delete with reason and migration notes
  - `## RENAMED Requirements` — Rename preserving content

  Archive parses these at the requirement level, not brittle header matching.

  ### From Scattered Files to Agent Skills

  **Before:** 8+ config files at project root + slash commands scattered across 21 tool-specific locations with different formats.

  **Now:** Single `.claude/skills/` directory with YAML-fronted markdown files. Auto-detected by Claude Code, Cursor, Windsurf. Cross-editor compatible.

  ### New Features

  - **Onboarding skill** — `/opsx:onboard` walks new users through their first complete change with codebase-aware task suggestions and step-by-step narration (11 phases, ~15 minutes)

  - **21 AI tools supported** — Claude Code, Cursor, Windsurf, Continue, Gemini CLI, GitHub Copilot, Amazon Q, Cline, RooCode, Kilo Code, Auggie, CodeBuddy, Qoder, Qwen, CoStrict, Crush, Factory, OpenCode, Antigravity, iFlow, and Codex

  - **Interactive setup** — `openspec init` shows animated welcome screen and searchable multi-select for choosing tools. Pre-selects already-configured tools for easy refresh.

  - **Customizable schemas** — Define custom artifact workflows in `openspec/schemas/` without touching package code. Teams can share workflows via version control.

  ### Bug Fixes

  - Fixed Claude Code YAML parsing failure when command names contained colons
  - Fixed task file parsing to handle trailing whitespace on checkbox lines
  - Fixed JSON instruction output to separate context/rules from template — AI was copying constraint blocks into artifact files

  ### Documentation

  - New getting-started guide, CLI reference, concepts documentation
  - Removed misleading "edit mid-flight and continue" claims that weren't implemented
  - Added migration guide for upgrading from pre-OPSX versions

## 0.23.0

### Minor Changes

- [#540](https://github.com/Fission-AI/OpenSpec/pull/540) [`c4cfdc7`](https://github.com/Fission-AI/OpenSpec/commit/c4cfdc7c499daef30d8a218f5f59b8d9e5adb754) Thanks [@TabishB](https://github.com/TabishB)! - ### New Features

  - **Bulk archive skill** — Archive multiple completed changes in a single operation with `/opsx:bulk-archive`. Includes batch validation, spec conflict detection, and consolidated confirmation

  ### Other

  - **Simplified setup** — Config creation now uses sensible defaults with helpful comments instead of interactive prompts

## 0.22.0

### Minor Changes

- [#530](https://github.com/Fission-AI/OpenSpec/pull/530) [`33466b1`](https://github.com/Fission-AI/OpenSpec/commit/33466b1e2a6798bdd6d0e19149173585b0612e6f) Thanks [@TabishB](https://github.com/TabishB)! - Add project-level configuration, project-local schemas, and schema management commands

  **New Features**

  - **Project-level configuration** — Configure OpenSpec behavior per-project via `openspec/config.yaml`, including custom rules injection, context files, and schema resolution settings
  - **Project-local schemas** — Define custom artifact schemas within your project's `openspec/schemas/` directory for project-specific workflows
  - **Schema management commands** — New `openspec schema` commands (`list`, `show`, `export`, `validate`) for inspecting and managing artifact schemas (experimental)

  **Bug Fixes**

  - Fixed config loading to handle null `rules` field in project configuration

## 0.21.0

### Minor Changes

- [#516](https://github.com/Fission-AI/OpenSpec/pull/516) [`b5a8847`](https://github.com/Fission-AI/OpenSpec/commit/b5a884748be6156a7bb140b4941cfec4f20a9fc8) Thanks [@TabishB](https://github.com/TabishB)! - Add feedback command and Nix flake support

  **New Features**

  - **Feedback command** — Submit feedback directly from the CLI with `openspec feedback`, which creates GitHub Issues with automatic metadata inclusion and graceful fallback for manual submission
  - **Nix flake support** — Install and develop openspec using Nix with the new `flake.nix`, including automated flake maintenance and CI validation

  **Bug Fixes**

  - **Explore mode guardrails** — Explore mode now explicitly prevents implementation, keeping the focus on thinking and discovery while still allowing artifact creation

  **Other**

  - Improved change inference in `opsx apply` — automatically detects the target change from conversation context or prompts when ambiguous
  - Streamlined archive sync assessment with clearer delta spec location guidance

## 0.20.0

### Minor Changes

- [#502](https://github.com/Fission-AI/OpenSpec/pull/502) [`9db74aa`](https://github.com/Fission-AI/OpenSpec/commit/9db74aa5ac6547efadaed795217cfa17444f2004) Thanks [@TabishB](https://github.com/TabishB)! - Add `/opsx:verify` command and fix vitest process storms

  **New Features**

  - **`/opsx:verify` command** — Validate that change implementations match their specifications

  **Bug Fixes**

  - Fixed vitest process storms by capping worker parallelism
  - Fixed agent workflows to use non-interactive mode for validation commands
  - Fixed PowerShell completions generator to remove trailing commas

## 0.19.0

### Minor Changes

- eb152eb: Add Continue IDE support, shell completions, and `/opsx:explore` command

  **New Features**

  - **Continue IDE support** – OpenSpec now generates slash commands for [Continue](https://continue.dev/), expanding editor integration options alongside Cursor, Windsurf, Claude Code, and others
  - **Shell completions for Bash, Fish, and PowerShell** – Run `openspec completion install` to set up tab completion in your preferred shell
  - **`/opsx:explore` command** – A new thinking partner mode for exploring ideas and investigating problems before committing to changes
  - **Codebuddy slash command improvements** – Updated frontmatter format for better compatibility

  **Bug Fixes**

  - Shell completions now correctly offer parent-level flags (like `--help`) when a command has subcommands
  - Fixed Windows compatibility issues in tests

  **Other**

  - Added optional anonymous usage statistics to help understand how OpenSpec is used. This is **opt-out** by default – set `OPENSPEC_TELEMETRY=0` or `DO_NOT_TRACK=1` to disable. Only command names and version are collected; no arguments, file paths, or content. Automatically disabled in CI environments.

## 0.18.0

### Minor Changes

- 8dfd824: Add OPSX experimental workflow commands and enhanced artifact system

  **New Commands:**

  - `/opsx:ff` - Fast-forward through artifact creation, generating all needed artifacts in one go
  - `/opsx:sync` - Sync delta specs from a change to main specs
  - `/opsx:archive` - Archive completed changes with smart sync check

  **Artifact Workflow Enhancements:**

  - Schema-aware apply instructions with inline guidance and XML output
  - Agent schema selection for experimental artifact workflow
  - Per-change schema metadata via `.openspec.yaml` files
  - Agent Skills for experimental artifact workflow
  - Instruction loader for template loading and change context
  - Restructured schemas as directories with templates

  **Improvements:**

  - Enhanced list command with last modified timestamps and sorting
  - Change creation utilities for better workflow support

  **Fixes:**

  - Normalize paths for cross-platform glob compatibility
  - Allow REMOVED requirements when creating new spec files

## 0.17.2

### Patch Changes

- 455c65f: Fix `--no-interactive` flag in validate command to properly disable spinner, preventing hangs in pre-commit hooks and CI environments

## 0.17.1

### Patch Changes

- a2757e7: Fix pre-commit hook hang issue in config command by using dynamic import for @inquirer/prompts

  The config command was causing pre-commit hooks to hang indefinitely due to stdin event listeners being registered at module load time. This fix converts the static import to a dynamic import that only loads inquirer when the `config reset` command is actually used interactively.

  Also adds ESLint with a rule to prevent static @inquirer imports, avoiding future regressions.

## 0.17.0

### Minor Changes

- 2e71835: Add `openspec config` command and Oh-my-zsh completions

  **New Features**

  - Add `openspec config` command for managing global configuration settings
  - Implement global config directory with XDG Base Directory specification support
  - Add Oh-my-zsh shell completions support for enhanced CLI experience

  **Bug Fixes**

  - Fix hang in pre-commit hooks by using dynamic imports
  - Respect XDG_CONFIG_HOME environment variable on all platforms
  - Resolve Windows compatibility issues in zsh-installer tests
  - Align cli-completion spec with implementation
  - Remove hardcoded agent field from slash commands

  **Documentation**

  - Alphabetize AI tools list in README and make it collapsible

## 0.16.0

### Minor Changes

- c08fbc1: Add new AI tool integrations and enhancements:

  - **feat(iflow-cli)**: Add iFlow-cli integration with slash command support and documentation
  - **feat(init)**: Add IDE restart instruction after init to inform users about slash command availability
    **feat(antigravity)**: Add Antigravity slash command support
  - **fix**: Generate TOML commands for Qwen Code (fixes #293)
  - Clarify scaffold proposal documentation and enhance proposal guidelines
  - Update proposal guidelines to emphasize design-first approach before implementation

## Unreleased

### Minor Changes

- Add Continue slash command support so `openspec init` can generate `.continue/prompts/openspec-*.prompt` files with MARKDOWN frontmatter and `$ARGUMENTS` placeholder, and refresh them on `openspec update`.

- Add Antigravity slash command support so `openspec init` can generate `.agent/workflows/openspec-*.md` files with description-only frontmatter and `openspec update` refreshes existing workflows alongside Windsurf.

## 0.15.0

### Minor Changes

- 4758c5c: Add support for new AI tools with native slash command integration

  - **Gemini CLI**: Add native TOML-based slash command support for Gemini CLI with `.gemini/commands/openspec/` integration
  - **RooCode**: Add RooCode integration with configurator, slash commands, and templates
  - **Cline**: Fix Cline to use workflows instead of rules for slash commands (`.clinerules/workflows/` paths)
  - **Documentation**: Update documentation to reflect new integrations and workflow changes

## 0.14.0

### Minor Changes

- 8386b91: Add support for new AI assistants and configuration improvements

  - feat: add Qwen Code support with slash command integration
  - feat: add $ARGUMENTS support to apply slash command for dynamic variable passing
  - feat: add Qoder CLI support to configuration and documentation
  - feat: add CoStrict AI assistant support
  - fix: recreate missing openspec template files in extend mode
  - fix: prevent false 'already configured' detection for tools
  - fix: use change-id as fallback title instead of "Untitled Change"
  - docs: add guidance for populating project-level context
  - docs: add Crush to supported AI tools in README

## 0.13.0

### Minor Changes

- 668a125: Add support for multiple AI assistants and improve validation

  This release adds support for several new AI coding assistants:

  - CodeBuddy Code - AI-powered coding assistant
  - CodeRabbit - AI code review assistant
  - Cline - Claude-powered CLI assistant
  - Crush AI - AI assistant platform
  - Auggie (Augment CLI) - Code augmentation tool

  New features:

  - Archive slash command now supports arguments for more flexible workflows

  Bug fixes:

  - Delta spec validation now handles case-insensitive headers and properly detects empty sections
  - Archive validation now correctly honors --no-validate flag and ignores metadata

  Documentation improvements:

  - Added VS Code dev container configuration for easier development setup
  - Updated AGENTS.md with explicit change-id notation
  - Enhanced slash commands documentation with restart notes

## 0.12.0

### Minor Changes

- 082abb4: Add factory function support for slash commands and non-interactive init options

  This release includes two new features:

  - **Factory function support for slash commands**: Slash commands can now be defined as functions that return command objects, enabling dynamic command configuration
  - **Non-interactive init options**: Added `--tools`, `--all-tools`, and `--skip-tools` CLI flags to `openspec init` for automated initialization in CI/CD pipelines while maintaining backward compatibility with interactive mode

## 0.11.0

### Minor Changes

- 312e1d6: Add Amazon Q Developer CLI integration. OpenSpec now supports Amazon Q Developer with automatic prompt generation in `.amazonq/prompts/` directory, allowing you to use OpenSpec slash commands with Amazon Q's @-syntax.

## 0.10.0

### Minor Changes

- d7e0ce8: Improve init wizard Enter key behavior to allow proceeding through prompts more naturally

## 0.9.2

### Patch Changes

- 2ae0484: Fix cross-platform path handling issues. This release includes fixes for joinPath behavior and slash command path resolution to ensure OpenSpec works correctly across all platforms.

## 0.9.1

### Patch Changes

- 8210970: Fix OpenSpec not working on Windows when Codex integration is selected. This release includes fixes for cross-platform path handling and normalization to ensure OpenSpec works correctly on Windows systems.

## 0.9.0

### Minor Changes

- efbbf3b: Add support for Codex and GitHub Copilot slash commands with YAML frontmatter and $ARGUMENTS

## Unreleased

### Minor Changes

- Add GitHub Copilot slash command support. OpenSpec now writes prompts to `.github/prompts/openspec-{proposal,apply,archive}.prompt.md` with YAML frontmatter and `$ARGUMENTS` placeholder, and refreshes them on `openspec update`.

## 0.8.1

### Patch Changes

- d070d08: Fix CLI version mismatch and add a release guard that validates the packed tarball prints the same version as package.json via `openspec --version`.

## 0.8.0

### Minor Changes

- c29b06d: Add Windsurf support.
- Add Codex slash command support. OpenSpec now writes prompts directly to Codex's global directory (`~/.codex/prompts` or `$CODEX_HOME/prompts`) and refreshes them on `openspec update`.

## 0.7.0

### Minor Changes

- Add native Kilo Code workflow integration so `openspec init` and `openspec update` manage `.kilocode/workflows/openspec-*.md` files.
- Always scaffold the managed root `AGENTS.md` hand-off stub and regroup the AI tool prompts during init/update to keep instructions consistent.

## 0.6.0

### Minor Changes

- Slim the generated root agent instructions down to a managed hand-off stub and update the init/update flows to refresh it safely.

## 0.5.0

### Minor Changes

- feat: implement Phase 1 E2E testing with cross-platform CI matrix

  - Add shared runCLI helper in test/helpers/run-cli.ts for spawn testing
  - Create test/cli-e2e/basic.test.ts covering help, version, validate flows
  - Migrate existing CLI exec tests to use runCLI helper
  - Extend CI matrix to bash (Linux/macOS) and pwsh (Windows)
  - Split PR and main workflows for optimized feedback

### Patch Changes

- Make apply instructions more specific

  Improve agent templates and slash command templates with more specific and actionable apply instructions.

- docs: improve documentation and cleanup

  - Document non-interactive flag for archive command
  - Replace discord badge in README
  - Archive completed changes for better organization

## 0.4.0

### Minor Changes

- Add OpenSpec change proposals for CLI improvements and enhanced user experience
- Add Opencode slash commands support for AI-driven development workflows

### Patch Changes

- Add documentation improvements including --yes flag for archive command template and Discord badge
- Fix normalize line endings in markdown parser to handle CRLF files properly

## 0.3.0

### Minor Changes

- Enhance `openspec init` with extend mode, multi-tool selection, and an interactive `AGENTS.md` configurator.

## 0.2.0

### Minor Changes

- ce5cead: - Add an `openspec view` dashboard that rolls up spec counts and change progress at a glance
  - Generate and update AI slash commands alongside the renamed `openspec/AGENTS.md` instructions file
  - Remove the deprecated `openspec diff` command and direct users to `openspec show`

## 0.1.0

### Minor Changes

- 24b4866: Initial release
