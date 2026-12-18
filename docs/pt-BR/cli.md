# Referência da CLI

A CLI do BR-OpenSpec (`openspec`) fornece comandos de terminal para configuração de projetos, validação, inspeção de status e gerenciamento. Esses comandos complementam os comandos AI com barra (como `/openspec-propose`) documentados em [Comandos](commands.md).

## Resumo

| Categoria | Comandos | Finalidade |
|-----------|----------|------------|
| **Configuração** | `init`, `update`, `install`, `tools` | Inicializar, atualizar skills, gerenciar ferramentas ou instalar o binário standalone |
| **Navegação** | `list`, `view`, `show`, `version` | Explorar mudanças, specs e informações de versão/instalação |
| **Validação** | `validate` | Verificar mudanças, specs e configuração de lifecycle |
| **Ciclo de vida** | `archive`, `lifecycle actions` | Finalizar mudanças concluídas e inspecionar checkpoints de lifecycle |
| **Fluxo de trabalho** | `status`, `instructions`, `templates`, `schemas`, `new change` | Suporte ao fluxo de trabalho orientado a artefatos |
| **Schemas** | `schema init`, `schema fork`, `schema validate`, `schema which` | Criar e gerenciar fluxos de trabalho personalizados |
| **Presets** | `preset add`, `preset update`, `preset extract` | Vincular, atualizar e extrair presets compartilhados do projeto |
| **Configuração** | `config` | Visualizar e modificar configurações |
| **Utilitários** | `feedback`, `completion` | Feedback e integração com o shell |

---

## Comandos Humanos vs Comandos de Agente

A maioria dos comandos da CLI é projetada para **uso humano** em um terminal. Alguns comandos também suportam **uso por agentes/scripts** via saída JSON.

### Comandos Exclusivos para Humanos

Estes comandos são interativos e projetados para uso no terminal:

| Comando | Finalidade |
|---------|------------|
| `openspec init` | Inicializar projeto (prompts interativos) |
| `openspec view` | Painel interativo |
| `openspec config edit` | Abrir configuração no editor |
| `openspec feedback` | Enviar feedback via GitHub |
| `openspec completion install` | Instalar completions do shell |

### Comandos Compatíveis com Agentes

Estes comandos suportam saída `--json` para uso programático por agentes de IA e scripts:

| Comando | Uso Humano | Uso por Agente |
|---------|------------|----------------|
| `openspec list` | Navegar mudanças/specs | `--json` para dados estruturados |
| `openspec show <item>` | Ler conteúdo | `--json` para parsing |
| `openspec validate` | Verificar problemas | `--all --json` para validação em massa |
| `openspec status` | Ver progresso de artefatos | `--json` para status estruturado; `--all --json` para todas as mudanças ativas em um único relatório |
| `openspec instructions` | Obter próximos passos | `--json` para instruções do agente (`create`, IDs de artefato, `apply`, `archive`) |
| `openspec lifecycle actions` | Inspecionar hooks configurados | `--at <hook> --json` para listar ações de lifecycle (somente leitura) |
| `openspec update --dry-run` | Pré-visualizar atualização | `--dry-run --json` para o plano de alterações em JSON |
| `openspec version` | Ver versão e instalação | `--json` (e `--check --json`) para relatório estruturado de versão |
| `openspec templates` | Encontrar caminhos de templates | `--json` para resolução de caminhos |
| `openspec schemas` | Listar schemas disponíveis | `--json` para descoberta de schemas |

O formato do JSON é neutro de idioma e igual ao do upstream: nomes de campos,
ids de artefatos, status, códigos de diagnóstico (`change_error`,
`severity: "error"`) e níveis de issue (`ERROR`, `WARNING`, `INFO`) são
estáveis. Já o texto legível por humanos dentro desses campos está em português,
porque o catálogo de mensagens do BR-OpenSpec é PT-BR — `issues[].message` do
`openspec validate --json` e do `openspec validate --archived --json`,
`status[].message` do `openspec status --all --json` e `warning` tanto do
`openspec instructions --json` quanto do `openspec show --json --diff` são
frases em PT-BR. Faça parsing pelas chaves e pelos códigos, nunca pelo texto da
mensagem.

---

## Opções Globais

Estas opções funcionam com todos os comandos:

| Opção | Descrição |
|-------|-----------|
| `--version`, `-V` | Exibir número da versão |
| `--no-color` | Desabilitar saída colorida |
| `--help`, `-h` | Exibir ajuda para o comando |

---

## Comandos de Configuração

### `openspec init`

Inicializar o BR-OpenSpec no seu projeto. Cria a estrutura de pastas e configura as integrações com ferramentas de IA.

O comportamento padrão instala **apenas skills** usando os padrões globais: perfil `core` (`propose, explore, apply, update, sync, archive`, mais a skill roteadora `/openspec`) e escopo global quando todas as ferramentas selecionadas têm pasta global de skills. Veja [Upgrade para o 3.0](upgrade-to-3.md).

```
openspec init [path] [options]
```

Use `--language <language>` para adicionar uma instrução de idioma ao
`openspec/config.yaml` de um projeto novo. Em um projeto existente, edite o
campo `context` da configuração — o BR-OpenSpec nunca sobrescreve orientações
específicas do projeto.

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `path` | Não | Diretório de destino (padrão: diretório atual) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--tools <list>` | Configurar ferramentas de IA de forma não interativa. Use `all`, `none` ou lista separada por vírgulas. Sem `--force`, sai com `1` se for descartar edições em skills globais |
| `--scope <scope>` | Onde as skills ficam: `global` (esta máquina, compartilhado entre projetos; padrão quando todas as ferramentas escolhidas suportam) ou `project` (versionado em `.agents/skills/`) |
| `--language <language>` | Escrever os artefatos neste idioma ao criar uma nova configuração |
| `--force` | Limpar arquivos legados e descartar edições afetadas em skills globais sem solicitar confirmação |
| `--profile <profile>` | Substituir o perfil global para esta execução do init (`core` ou `custom`) |
| `--no-animation` | Exibir uma tela de boas-vindas estática em vez da animada |
| `--copilot-cloud` | Configurar os [arquivos do Copilot coding agent (nuvem)](supported-tools.md#copilot-coding-agent-nuvem-do-github) do GitHub sem solicitar confirmação |
| `--no-copilot-cloud` | Pular os arquivos do Copilot coding agent (nuvem) do GitHub sem solicitar confirmação |

`--profile custom` usa os fluxos de trabalho atualmente selecionados na configuração global (`openspec config profile`).

Para novas configurações, o BR-OpenSpec escolhe o escopo das skills nesta ordem: `1. --scope` → `2. OPENSPEC_SKILLS_SCOPE` → `3. Configuração global skillsScope` (padrão global, salvo quando uma ferramenta exige escopo de projeto ou o Copilot em nuvem está habilitado). Projetos existentes mantêm as skills locais a menos que você passe `--scope global`, que instala as skills globais primeiro e depois remove as cópias gerenciadas do projeto.

A animação de boas-vindas também é ignorada quando a variável de ambiente `OPENSPEC_NO_ANIMATION` está definida (qualquer valor, inclusive vazio), quando `NO_COLOR` está definida com um valor não vazio, ou quando a preferência de movimento reduzido do sistema operacional está ativada (Reduce Motion do macOS, animações desabilitadas do GNOME).

> Rode `openspec init --help` para ver a lista completa de IDs de ferramentas suportados (incluindo agentes descobertos pelo pacote `skills`). Veja [Ferramentas Suportadas](supported-tools.md) para onde as skills ficam instaladas.

**Exemplos:**

```bash
# Inicialização interativa
openspec init

# Inicializar em um diretório específico
openspec init ./my-project

# Não interativo: configurar para Claude e Cursor
openspec init --tools claude,cursor

# Não interativo: configurar as skills globais do MiniMax Code
openspec init --tools minimax-code

# Configurar para todas as ferramentas suportadas
openspec init --tools all

# Substituir perfil para esta execução
openspec init --profile core

# Ignorar prompts e limpar arquivos legados automaticamente
openspec init --force
```

**O que é criado (com `--scope project`):**

```
openspec/
├── specs/              # Suas especificações (fonte de verdade)
├── changes/            # Mudanças propostas
└── config.yaml         # Configuração do projeto

.agents/skills/         # Skills compartilhadas (+ .openspec-target)
.claude/skills/         # Links para .agents/skills/openspec-* (se claude selecionado)
```

Com o escopo global padrão, as skills ficam em `~/.agents/skills/` (mais pastas globais vinculadas como `~/.claude/skills/`) e apenas `openspec/` é criado no projeto.

---

### `openspec update`

Atualizar as skills do BR-OpenSpec após atualizar a CLI. Regenera as skills instaladas conforme o perfil global e os fluxos selecionados, remove arquivos de comando legados intocados da 2.x e preserva quaisquer arquivos de comando editados por você.

```
openspec update [path] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `path` | Não | Diretório de destino (padrão: diretório atual) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--force` | Forçar atualização mesmo quando os arquivos estão atualizados |
| `--dry-run` | Informar o que a atualização alteraria sem gravar nada |
| `--json` | Com `--dry-run`, imprimir as alterações planejadas em JSON |

**Exemplo:**

```bash
# Atualizar as skills após atualizar a CLI
openspec update

# Pré-visualizar o que o update alteraria sem gravar nada
openspec update --dry-run --json
```

**Pré-visualizando uma atualização (`--dry-run`):**

`--dry-run` lista cada arquivo que o `update` adicionaria, alteraria ou excluiria sem gravar nada em disco (e pula a verificação de atualização da CLI). Com `--dry-run --json`, o stdout emite um único documento JSON com `changes`, `notes`, `failures`, `asks` (indica se uma execução interativa faria prompts; sempre `false` com `--force`) e o campo opcional `globalSkills` quando skills globais puderem mudar (`write`: `"definite"` | `"possible"`, `changes[]` com `path`, `action` e `edit`: `"clean"` | `"edited"` | `"unknown"`, além de `toolSelectionPending` opcional). Em caso de falha, um array `status` é emitido com código de saída `1`. Verifique sempre o código de saída e `failures`, mesmo quando `asks` for `false`.

**Skills globais editadas:**

Antes de substituir ou remover skills globais editadas por você ou que não podem ser verificadas, uma execução interativa pede confirmação. Recusar (ou executar sem terminal quando a confirmação for necessária) sai com código `1` sem alterar skills globais nem do projeto; use `--force` para descartar edições globais afetadas sem mudar de escopo.

**Migrando um projeto para skills globais:**

Execute `openspec init --scope global` para migrar um projeto existente para skills globais, mesmo depois de salvar `skillsScope: project`. Quando executado interativamente em um projeto que ainda mantém skills locais sem `skillsScope: project`, o `openspec update` também pergunta se você quer mantê-las no projeto (gravando `skillsScope: project` em `openspec/config.yaml`) ou migrar para skills globais. Execuções não interativas mantêm o escopo atual.

**Dicas de atualização standalone e Nix:**

Em instalações do binário standalone, `openspec update` consulta o GitHub Releases (apenas releases com `SHA256SUMS` anexado) e sugere `openspec install`. Em instalações via Nix store, recomenda atualizar pelo Nix em vez do npm.

---

### `openspec install`

Instala o binário standalone `openspec` (funciona sem Node.js). Rode a partir de uma instalação via gerenciador de pacotes para migrar, ou a partir do próprio binário standalone para atualizá-lo no lugar.

```bash
openspec install          # release completa mais recente
openspec install 3.0.0    # uma release específica
```

- **A partir de um gerenciador de pacotes**: baixa e valida o arquivo contra `SHA256SUMS`, instala em `~/.local/bin` (Windows: `%LOCALAPPDATA%\Programs\br-openspec`) e imprime o comando para remover a cópia antiga, sem removê-la automaticamente.
- **A partir do binário standalone**: substitui o executável em uso no próprio local, mantendo pasta e nome do arquivo.

---

### `openspec version`

Informa a versão instalada do BR-OpenSpec e o contexto da instalação (`global`, `project`, `temporary`, `source` ou `standalone`), sem acessar a rede a menos que `--check` seja informado.

```bash
openspec version                 # versão local e detalhes da instalação
openspec version --json          # relatório estruturado (schemaVersion: 1)
openspec version --check         # também verifica se há release mais recente
openspec version --check --json  # relatório estruturado com status de atualização
```

Como `--check` é um pedido explícito, ele roda mesmo com telemetria desligada (`OPENSPEC_TELEMETRY=0`, `DO_NOT_TRACK=1`, `telemetry.enabled: false`) ou em CI; apenas `OPENSPEC_NO_UPDATE_CHECK` (ou um registry sem HTTPS em instalações npm) o desabilita. No binário standalone, `--check` consulta o GitHub Releases e só oferece releases cujo `SHA256SUMS` já foi anexado.

Atualize o pacote primeiro. Os arquivos de instrução são gerados pela CLI instalada, então rodar `openspec update` com uma instalação desatualizada reporta tudo como atualizado sem adicionar os fluxos de trabalho que as versões mais novas trazem.

Para tornar isso visível, o `openspec update` consulta o registry do npm para saber se uma CLI mais nova foi publicada. Quando a sua está atrás, ele oferece a atualização:

```text
Uma nova versão da CLI do BR-OpenSpec está disponível (v2.2.0 → v2.3.0).
  Executando a partir de: /usr/local/lib/node_modules/@dynamicworks/br-openspec
? Atualizar para v2.3.0 agora? (Y/n)
```

Respondendo sim, ele executa `npm install -g @dynamicworks/br-openspec@latest` e depois roda a atualização novamente com a nova CLI, para que os novos fluxos de trabalho cheguem no mesmo comando. Ele confirma a atualização perguntando a versão ao binário instalado em vez de confiar no código de saída do npm, então se outra instalação anterior no seu `PATH` ainda estiver respondendo, ele avisa em vez de declarar sucesso. Respondendo não, ele imprime o comando e atualiza com a CLI que você tem. Ctrl-C interrompe o comando.

A oferta aparece apenas em um terminal interativo, e apenas quando o npm é o dono da instalação — o único caso que `npm install -g` realmente resolve. Todas as outras recebem o comando correspondente à forma como foram instaladas:

| Como o BR-OpenSpec está instalado | O que você recebe |
|-----------------------------------|-------------------|
| Instalação global via npm | O prompt, com a atualização executada para você — em um terminal interativo; saída redirecionada recebe o comando impresso |
| Instalação global via pnpm, bun, yarn ou volta | O comando do próprio gerenciador: `pnpm add -g …@latest`, `bun add -g …@latest`, `yarn global add …@latest` ou `volta install …@latest` |
| Dependência do projeto | Um aviso para atualizar a dependência, já que o gerenciador de pacotes do projeto é dono do lockfile |
| Cache de `npx` / `dlx` | `npx @dynamicworks/br-openspec@latest update` — esse comando já é a atualização, então não há segundo passo |
| Clone do git | Nada — sua versão é o que o branch disser |

Sempre que algo é impresso, ele informa o diretório de onde a CLI em execução foi carregada — o lugar a verificar quando você já atualizou, mas um shim desatualizado ainda é dono do seu `PATH`.

Ele consulta o registry em `npm_config_registry` quando o npm a exporta, e `https://registry.npmjs.org` caso contrário. Nenhum `.npmrc` é lido: deixar o conteúdo de um arquivo escolher o destino de uma requisição externa é um fluxo que vale evitar, e o `.npmrc` de um projeto viaja com o repositório clonado. Em um mirror privado, exporte `npm_config_registry` — ou defina `OPENSPEC_NO_UPDATE_CHECK` para pular a verificação por completo. A verificação é pulada quando `CI` está definida com qualquer valor que não seja um valor de desligamento explícito (`false`, `0`, `no`, `off` ou vazio), sob `NODE_ENV=test`, e sempre que `OPENSPEC_NO_UPDATE_CHECK` (qualquer valor), `DO_NOT_TRACK=1` ou `OPENSPEC_TELEMETRY=0` estiver definida. Ela roda antes da atualização e pode atrasá-la em no máximo 1,5 segundo — desiste depois disso mesmo quando a rede descarta pacotes silenciosamente, e fica em silêncio quando o registry está inalcançável.

**Como "está atualizado" é decidido:** os arquivos de skill registram a versão que os gerou, então o BR-OpenSpec compara essa versão com a CLI instalada. Arquivos de comando não carregam registro de versão, então para uma ferramenta que tem comandos mas não tem skills (entrega `commands`), o BR-OpenSpec compara o conteúdo dos arquivos com o que seria gerado agora — edições nesses arquivos contam como divergência e são sobrescritas. Com entrega `skills` ou `both`, apenas a versão registrada é verificada, então um arquivo editado manualmente cuja versão ainda confere é deixado como está; use `--force` para reescrevê-lo. De qualquer forma, os arquivos gerados pertencem ao BR-OpenSpec — mantenha suas próprias instruções em outro lugar.

---

## Comandos de Navegação

### `openspec list`

Listar mudanças ou specs no seu projeto.

```
openspec list [options]
```

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--specs` | Listar specs em vez de mudanças |
| `--changes` | Listar mudanças (padrão) |
| `--sort <order>` | Ordenar por `recent` (padrão) ou `name` |
| `--json` | Saída em formato JSON |

**Exemplos:**

```bash
# Listar todas as mudanças ativas
openspec list

# Listar todas as specs
openspec list --specs

# Saída JSON para scripts
openspec list --json
```

**Saída (texto):**

```
Mudanças ativas:
  add-dark-mode     Suporte a alternância de tema da UI
  fix-login-bug     Tratamento de timeout de sessão
```

---

### `openspec view`

Exibir um painel interativo para explorar specs e mudanças.

```
openspec view
```

Abre uma interface baseada em terminal para navegar pelas especificações e mudanças do seu projeto.

---

### `openspec show`

Exibir detalhes de uma mudança ou spec.

```
openspec show [item-name] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `item-name` | Não | Nome da mudança ou spec (solicita se omitido) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--type <type>` | Especificar tipo: `change` ou `spec` (detectado automaticamente se não houver ambiguidade) |
| `--json` | Saída em formato JSON |
| `--no-interactive` | Desabilitar prompts |

**Opções específicas para mudanças:**

| Opção | Descrição |
|-------|-----------|
| `--deltas-only` | Exibir apenas delta specs (modo JSON) |
| `--diff` | Acrescenta diffs por requisito das delta specs contra as specs principais (modo texto), ou anexa `diff`/`warning` aos deltas MODIFIED (modo JSON). Ignorada com aviso para specs |

**Opções específicas para specs:**

| Opção | Descrição |
|-------|-----------|
| `--requirements` | Exibir apenas requisitos, excluir cenários (modo JSON) |
| `--no-scenarios` | Excluir conteúdo de cenários (modo JSON) |
| `-r, --requirement <id>` | Exibir requisito específico por índice base 1 (modo JSON) |

**Exemplos:**

```bash
# Seleção interativa
openspec show

# Exibir uma mudança específica
openspec show add-dark-mode

# Exibir uma spec específica
openspec show auth --type spec

# Saída JSON para parsing
openspec show add-dark-mode --json

# Proposta seguida dos diffs por requisito
openspec show add-dark-mode --diff
```

Para uma mudança, `--diff` imprime primeiro a proposta e depois uma seção `Especificações alteradas (diffs)`. Requisitos ADDED aparecem com o texto completo. Requisitos REMOVED preservam o Reason e o Migration escritos pelo autor. Requisitos RENAMED mostram FROM e TO. Requisitos MODIFIED mostram um diff unificado contra o requisito correspondente da spec principal.

Se um cabeçalho MODIFIED só casa depois de normalizar caixa ou espaços, a saída inclui o diff e um aviso de que o archive casa nomes exatamente. Se a spec principal ou o requisito não existir, a saída avisa e imprime o bloco delta completo. Um bloco MODIFIED sem diferença textual imprime `(sem alterações textuais)`.

`--json --diff` mantém a mesma forma de nível superior de `--json`. Um delta MODIFIED ganha uma string `diff`, uma string `warning`, ou ambas. As demais operações não mudam. Uma string `diff` vazia significa que os blocos da spec principal e do delta são textualmente idênticos. O código de saída é `1` se uma delta spec ou uma spec principal não puder ser lida.

---

## Comandos de Validação

### `openspec validate`

Validar mudanças e specs em busca de problemas estruturais, e verificar os requisitos MODIFIED de uma mudança contra as specs principais que eles substituiriam.

```
openspec validate [item-name] [options]
```

Uma mudança com zero deltas de spec falha na validação, a menos que seu `.openspec.yaml` declare `skip_specs: true` (para refatorações puras, tooling ou trabalho de docs — veja a [Receita 5](examples.md#receita-5-uma-refatoração-sem-mudança-de-comportamento)).

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `item-name` | Não | Item específico a validar (solicita se omitido) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--all` | Validar todas as mudanças, specs e a configuração `lifecycle:` do projeto (`type: "config"`, `id: "lifecycle"`) |
| `--changes` | Validar todas as mudanças |
| `--specs` | Validar todas as specs |
| `--archived` | Validar que as mudanças arquivadas têm todas as tarefas concluídas (para lint em pre-commit) |
| `--type <type>` | Especificar tipo quando o nome for ambíguo: `change` ou `spec` |
| `--strict` | Habilitar modo de validação estrita: avisos passam a reprovar — um requisito sem `SHALL`/`MUST`, numeração ambígua de tarefas ou um `## Purpose` deixado como placeholder |
| `--json` | Saída em formato JSON |
| `--concurrency <n>` | Máximo de validações paralelas (padrão: 6, ou variável de ambiente `OPENSPEC_CONCURRENCY`) |
| `--no-interactive` | Desabilitar prompts |

`--archived` é um escopo próprio: ele não valida deltas de spec (já aplicados no momento do arquivamento); ele verifica que toda mudança sob `changes/archive/` tem todos os checkboxes do seu `tasks.md` marcados, saindo com código diferente de zero se algum estiver desmarcado. Isso captura mudanças que foram arquivadas com trabalho inacabado — útil em um hook de pre-commit.

**Exemplos:**

```bash
# Validação interativa
openspec validate

# Validar uma mudança específica
openspec validate add-dark-mode

# Validar todas as mudanças
openspec validate --changes

# Validar tudo com saída JSON (para CI/scripts)
openspec validate --all --json

# Validação estrita com paralelismo aumentado
openspec validate --all --strict --concurrency 12

# Falhar se alguma mudança arquivada ainda tiver tarefas desmarcadas
openspec validate --archived
```

**Saída (texto):**

```
Validando add-dark-mode...
  ✓ proposal.md válido
  ✓ specs/ui/spec.md válido
  ⚠ design.md: seção "Technical Approach" ausente

1 aviso encontrado
```

**Saída (JSON):**

```json
{
  "version": "1.0.0",
  "results": {
    "changes": [
      {
        "name": "add-dark-mode",
        "valid": true,
        "warnings": ["design.md: seção 'Technical Approach' ausente"]
      }
    ]
  },
  "summary": {
    "total": 1,
    "valid": 1,
    "invalid": 0
  }
}
```

Com `--all`, quando `openspec/config.yaml` declara um bloco `lifecycle:`, a validação inclui também um item `config/lifecycle` (`"type": "config"`, `"id": "lifecycle"`, adicionando `config` em `summary.byType`). Uma configuração inválida em `lifecycle:` reprova a validação exibindo `Detalhes: openspec lifecycle actions`. `--changes`, `--specs` e execuções de item único nunca validam `lifecycle:`.

---

## Comandos de Ciclo de Vida

### `openspec archive`

Arquivar uma mudança concluída e mesclar as delta specs nas specs principais.

```
openspec archive [change-name] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `change-name` | Não | Mudança a arquivar (solicita se omitido; obrigatório quando nada pode responder à solicitação) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `-y, --yes` | Ignorar prompts de confirmação. Obrigatório quando nada pode respondê-los — um agente de IA, um job de CI, ou qualquer execução com stdin fechado |
| `--skip-specs` | Ignorar atualizações de specs em uma execução de archive. Uma mudança que permanentemente não tem deltas de spec deve declarar `skip_specs: true` em seu `.openspec.yaml` — ela é arquivada sem nenhuma flag |
| `--no-validate` | Ignorar validação (requer confirmação). Também desativa a aposentadoria de capabilities — sem veredito do validador, nada é aposentado |

**Exemplos:**

```bash
# Arquivamento interativo (pergunta qual mudança, depois confirma)
openspec archive

# Arquivar mudança específica
openspec archive add-dark-mode

# Arquivar sem prompts (agentes, CI, scripts)
openspec archive add-dark-mode --yes

# Arquivar uma mudança de ferramental que não afeta specs
openspec archive update-ci-config --skip-specs
```

**Aposentar uma capability:** Adicione o marcador de aposentadoria aos metadados da mudança:

```yaml
# openspec/changes/retire-legacy/.openspec.yaml
schema: spec-driven
retire_capabilities: true
```

Depois arquive a mudança normalmente:

```bash
openspec archive retire-legacy --yes
```

**Guarde seus próprios metadados:** uma chave de topo que começa com `x-` em
minúsculas é sua. O BR-OpenSpec nunca a lê, escreve ou reporta, então
`openspec validate --strict` continua verde numa mudança que carrega dados
específicos de uma ferramenta:

```yaml
# openspec/changes/add-dark-mode/.openspec.yaml
schema: spec-driven
x-tracker: SB-5497
x-jiraKey: ABC-1
```

O nome depois do prefixo é seu, em qualquer caixa ou grafia, desde que não seja
vazio e não tenha espaço. O próprio prefixo é minúsculo, então `X-Tracker` ainda
é reportado. Extensões existem só no topo. Qualquer outra chave de topo não
reconhecida continua sendo reportada como sem efeito.

Quando a mudança remove o último requisito da capability, o BR-OpenSpec exclui o
`spec.md` ativo dela. Os deltas de outras capabilities na mesma mudança continuam
atualizando suas specs principais. Sem o marcador, o archive para antes de alterar
qualquer arquivo e diz para você adicioná-lo.

**O que é feito:**

1. Valida a mudança (a menos que `--no-validate` seja informado)
2. Solicita confirmação (a menos que `--yes` seja informado)
3. Reserva o destino do arquivamento antes de alterar qualquer spec principal
4. Valida e mescla as delta specs ativas em `openspec/specs/` — uma capability cujo último requisito a mudança remove é aposentada, e o arquivo de spec dela é excluído, mas somente quando o `.openspec.yaml` da mudança declara `retire_capabilities: true` ao lado do `schema:`
5. Move a pasta da mudança para `openspec/changes/archive/YYYY-MM-DD-<name>/`
6. Se uma mutação de spec ou o move final falhar antes de um arquivamento completo estar garantido, restaura as specs e deixa (ou devolve) a mudança no caminho ativo dela
7. Se uma cópia de fallback verificada for concluída mas a limpeza da origem preparada falhar, mantém o arquivamento completo e o estado de specs já confirmado para recuperação

**Sem um terminal:** um agente de IA, um job de CI, ou qualquer execução com stdin
fechado não consegue responder ao passo 2, então o arquivamento para antes de tocar
em qualquer coisa, sai com código 1 e nomeia o comando para executar novamente —
`openspec archive <name> --yes`, carregando quaisquer outras flags que você passou.
Passe `--yes` (e o nome da mudança) de antemão para pular a ida e volta.

---

### `openspec lifecycle actions`

Inspecionar as ações de lifecycle declaradas em `lifecycle:` no `openspec/config.yaml` (e nos presets vinculados). Somente leitura — nunca executa comandos nem modifica arquivos. Veja [Ações de Lifecycle](lifecycle-actions.md).

```bash
openspec lifecycle actions
openspec lifecycle actions --at change.apply.before
openspec lifecycle actions --at change.apply.before --json
```

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--at <hook>` | Filtrar por um hook nativo (`change.create.before`, `change.create.completed`, `change.apply.before`, `change.apply.completed`, `change.archive.before`, `change.archive.completed`) ou um hook `custom.`, exibindo as instruções das ações |
| `--json` | Saída estruturada em JSON (`root: { path }`, `hooks` ou `actions`, lista opcional `presets`, ou `status` em erro) |

**JSON e códigos de saída:**

- Sem `--at`, `--json` retorna `{ root: { path }, hooks: [{ hook, actions }] }` (além de `presets: [{ name, hooks | error }]` quando houver presets vinculados).
- Com `--at <hook>`, `--json` retorna `{ hook, root: { path }, actions }` (com instruções, `actions: []` se nenhum trigger corresponder, além de `presets` quando vinculados). Em texto, cada preset aparece sob `Preset: <nome>` após o cabeçalho `Ações de lifecycle (...)`.
- Sai com `0` quando válido (inclusive sem ações configuradas); sai com `1` em hook inválido (`invalid_lifecycle_hook`), bloco `lifecycle:` inválido (`invalid_lifecycle_config`) ou vínculo de preset quebrado (`preset_*`).

---

## Comandos de Fluxo de Trabalho

Esses comandos suportam o fluxo de trabalho OPSX orientado a artefatos. São úteis tanto para humanos verificarem o progresso quanto para agentes determinarem os próximos passos.

### `openspec new change`

Cria um diretório de mudança na pasta `openspec/changes/` do projeto.

```bash
openspec new change <nome> [opções]
```

Nomes de mudança devem usar kebab-case em minúsculas: letras minúsculas,
números e hífens simples. Não podem conter espaços, underscores, letras
maiúsculas, hífens consecutivos ou hífens no início/fim. É permitido começar
com número, então você pode prefixar nomes para ordenar ou organizar mudanças
em camadas, por exemplo `100-add-feature` ou `00001-add-auth`.

**Opções:**

| Opção | Descrição |
|--------|-------------|
| `--description <texto>` | Descrição a adicionar ao `README.md` da mudança |
| `--preset <nome>` | [Preset](presets.md) vinculado a usar (padrão: primeiro preset vinculado em `openspec/config.yaml`). Não pode ser combinado com `--schema` |
| `--schema <nome>` | Schema de fluxo de trabalho a usar (sem preset). Não pode ser combinado com `--preset` |

**Exemplos:**

```bash
openspec new change add-billing-api
openspec new change add-billing-api --preset lightweight-tdd
openspec new change ticket-123-add-notifications --schema spec-driven
```

Quando o projeto vincula presets, `.openspec.yaml` grava `preset: <nome>` em vez de `schema: <nome>`, e a saída exibe `Preset: <nome>` abaixo de `Esquema:`. Quando o schema selecionado não tem nenhum artefato que escreva sob `specs/` — um fluxo só com proposal e tasks, por exemplo — o `new change` grava `skip_specs: true` no `.openspec.yaml` da mudança para você, para que ela já nasça válida. O marcador só precisa ser acrescentado à mão para uma mudança cujo schema tem, sim, um artefato de specs.

---

### `openspec status`

Exibir o status de conclusão dos artefatos de uma mudança ou de todas as mudanças ativas.

```
openspec status [options]
```

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--change <id>` | A mudança a reportar, pelo nome da pasta |
| `--all` | Reportar todas as mudanças ativas, ordenadas por nome. Não pode ser combinada com `--change` |
| `--schema <name>` | Substituição de schema (detectado automaticamente a partir da configuração da mudança). Um nome desconhecido é erro |
| `--json` | Saída em formato JSON |

Quando existem mudanças ativas, use exatamente uma das opções `--change` ou `--all`. Sem nenhuma delas, o status sai com código 1 e lista as mudanças disponíveis, mesmo quando só existe uma:

```
✖ Erro: Opção obrigatória --change ausente (ou --all para todas as alterações ativas). Alterações disponíveis:
  add-dark-mode
```

Quando o projeto não tem mudanças ativas, o status imprime `Nenhuma alteração ativa. Crie uma com: openspec new change <nome>` e sai com código 0 mesmo sem nenhuma das opções. Com `--json` (com ou sem `--all`), o mesmo estado vazio é `{ "changes": [], "message": "..." }`.

**Exemplos:**

```bash
# Status para uma mudança específica
openspec status --change add-dark-mode

# JSON para uso por agente
openspec status --change add-dark-mode --json

# Todas as mudanças ativas, um bloco de texto para cada
openspec status --all

# Um único relatório em lote com todas as mudanças ativas
openspec status --all --json
```

**Saída (texto):**

```
Mudança: add-dark-mode
Schema: spec-driven
Progresso: 2/4 artefatos concluídos

[x] proposal
[x] specs
[ ] design
[-] tasks (bloqueado por: design)
```

Uma mudança que declara `skip_specs: true` mostra seu estágio de specs como `[~] specs (ignorado: a alteração declara skip_specs)` e o exclui da contagem de progresso. Se a mudança usa um [preset](presets.md), uma linha `Preset:` aparece após `Esquema:` no modo texto, e `--json` inclui `"preset": "<nome>"`.

Com `--all`, o mesmo bloco é impresso uma vez por mudança, separado por uma linha em branco. Uma mudança que falha ao carregar aparece como `✗ <mudança>: <erro>` e as demais continuam sendo exibidas.

**Saída (JSON):**

```json
{
  "changeName": "add-dark-mode",
  "schemaName": "spec-driven",
  "isPlanningComplete": false,
  "isComplete": false,
  "applyRequires": ["tasks"],
  "artifacts": [
    {"id": "proposal", "outputPath": "proposal.md", "status": "done", "requires": []},
    {"id": "specs", "outputPath": "specs/**/*.md", "status": "done", "requires": ["proposal"]},
    {"id": "design", "outputPath": "design.md", "status": "ready", "requires": ["proposal"]},
    {"id": "tasks", "outputPath": "tasks.md", "status": "blocked", "requires": ["specs", "design"], "missingDeps": ["design"]}
  ]
}
```

`isPlanningComplete` informa se todos os artefatos de planejamento não ignorados
existem; artefatos ignorados contam como satisfeitos sem serem criados. Ele não
informa se as tarefas de implementação estão concluídas. `isComplete` é mantido
como alias de compatibilidade, com o mesmo valor.

Os artefatos são listados em ordem de dependência — uma dependência nunca aparece
depois de algo que a requer — e artefatos que ficam prontos ao mesmo tempo
(os `specs` e `design` do spec-driven precisam apenas de `proposal`) mantêm a
ordem em que o schema os declara, em vez de ordem alfabética. Assim, a primeira
entrada `ready` é o artefato a ser escrito em seguida.

**Saída (JSON, `--all`):**

`changes` contém o mesmo objeto de status para cada mudança, ordenado pelo nome da mudança. Este exemplo omite os campos por mudança mostrados acima:

```json
{
  "changes": [
    {
      "changeName": "add-dark-mode",
      "schemaName": "spec-driven",
      "isPlanningComplete": false,
      "isComplete": false,
      "applyRequires": ["tasks"],
      "artifacts": []
    }
  ]
}
```

Se uma mudança não puder ser carregada, o lote continua. A entrada dela contém `changeName` e um diagnóstico em `status` (`[{ "severity": "error", "code": "change_error", "message": "..." }]`), enquanto as outras entradas permanecem disponíveis. O comando sai com código 1, inclusive em modo JSON, para que a CI não aceite um relatório incompleto como sucesso. A saída JSON continua sendo um único documento parseável.

**Códigos de saída:**

- `0`: todos os status solicitados foram impressos; um relatório `--all` vazio também sai com 0.
- `1`: uma mudança solicitada falhou ao carregar, faltou `--change` ou `--all`, as duas opções foram combinadas, a mudança não existe ou a substituição de schema é desconhecida.

---

### `openspec instructions`

Obter instruções enriquecidas para criar um artefato ou aplicar tarefas. Usado por agentes de IA para entender o que criar a seguir.

```
openspec instructions [artifact] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `artifact` | Não | ID do artefato, ou superfície de entrada do workflow: `create`, `apply` ou `archive` |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--change <id>` | Nome da mudança (obrigatório no modo não interativo) |
| `--preset <nome>` | [Preset](presets.md) vinculado para usar no `create` (padrão: primeiro preset vinculado). Não pode ser combinado com `--schema` |
| `--schema <name>` | Substituição de schema (com `create`, opta por não usar preset) |
| `--json` | Saída em formato JSON |

**Casos especiais:** Use `create` para obter as entradas de lifecycle pré-criação (`root`, `lifecycle`, `lifecycleError`) antes de chamar `openspec new change` (sai com 1 emitindo `root: null` e `code: "no_openspec_root"` quando não há diretório `openspec/`). Use `apply` para obter instruções de implementação de tarefas e ações de lifecycle do Apply. Use `archive` para obter as entradas atuais de arquivamento, somente leitura (`context`, `operationGuidance` e ações de lifecycle do Archive) de uma mudança válida; ele não arquiva nem modifica nada.

**Exemplos:**

```bash
# Obter instruções para o próximo artefato
openspec instructions --change add-dark-mode

# Obter instruções para um artefato específico
openspec instructions design --change add-dark-mode

# Obter instruções de aplicação/implementação
openspec instructions apply --change add-dark-mode

# Obter as entradas atuais da operação de arquivamento sem arquivar
openspec instructions archive --change add-dark-mode --json

# JSON para consumo pelo agente
openspec instructions design --change add-dark-mode --json
```

**A saída inclui:**

- Conteúdo do template para o artefato
- Contexto do projeto e configurações do preset (com `Preset:` no texto e `preset` no JSON quando ativo)
- Conteúdo dos artefatos de dependência
- Regras por artefato definidas na configuração
- Contexto atual do projeto e orientação da operação correspondente para `apply`/`archive`
- Para `create`, `apply` e `archive`: objeto opcional `lifecycle` (`before`, `completed`, `handling`) quando há ações configuradas (`### Ações de lifecycle` no modo texto), ou `lifecycleError` (`message`, `issues`, `fix`) se `lifecycle:` for inválido (`### Erro na configuração de lifecycle` no modo texto, mantendo saída `0`)

As entradas da operação são lidas do projeto atual a cada invocação. O
contexto do projeto é uma entrada obrigatória em nível de prompt: os agentes o
leem e aplicam fatos, convenções e restrições relevantes do projeto. A
orientação da operação é um conselho aditivo opcional: os agentes consideram
cada entrada e seguem apenas as que forem aplicáveis e compatíveis com o
workflow embutido. Ambos os campos permanecem separados de escolhas explícitas
do usuário, do estado controlado pelo CLI, das instruções embutidas e das
regras de artefato. Contexto conflitante é reportado; orientação conflitante
ou inaplicável não é seguida e o motivo é explicado. Estes são contratos de
comportamento para os agentes gerados, não verificações impostas pelo CLI. O
`instructions archive` retorna apenas a mudança selecionada e as entradas
opcionais; ele não inclui o workflow estático de arquivamento.

Para um artefato ignorado via `skip_specs: true`, a saída é apenas um aviso (o JSON adiciona os campos `skipped`/`warning`) — o artefato não deve ser criado.

---

### `openspec templates`

Exibir os caminhos de templates resolvidos para todos os artefatos em um schema.

```
openspec templates [options]
```

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--schema <name>` | Schema a inspecionar (padrão: `spec-driven`) |
| `--json` | Saída em formato JSON |

**Exemplos:**

```bash
# Exibir caminhos de templates para o schema padrão
openspec templates

# Exibir templates para schema personalizado
openspec templates --schema my-workflow

# JSON para uso programático
openspec templates --json
```

**Saída (texto):**

```
Schema: spec-driven

Templates:
  proposal  → ~/.openspec/schemas/spec-driven/templates/proposal.md
  specs     → ~/.openspec/schemas/spec-driven/templates/specs.md
  design    → ~/.openspec/schemas/spec-driven/templates/design.md
  tasks     → ~/.openspec/schemas/spec-driven/templates/tasks.md
```

---

### `openspec schemas`

Listar os schemas de fluxo de trabalho disponíveis com suas descrições e fluxos de artefatos.

```
openspec schemas [options]
```

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--json` | Saída em formato JSON |

**Exemplo:**

```bash
openspec schemas
```

**Saída:**

```
Schemas disponíveis:

  spec-driven (package)
    O fluxo de trabalho padrão de desenvolvimento orientado a specs
    Fluxo: proposal → specs → design → tasks

  my-custom (project)
    Fluxo de trabalho personalizado para este projeto
    Fluxo: research → proposal → tasks
```

---

## Comandos de Schema

Comandos para criar e gerenciar schemas de fluxo de trabalho personalizados.

### `openspec schema init`

Criar um novo schema local de projeto.

```
openspec schema init <name> [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `name` | Sim | Nome do schema (kebab-case) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--description <text>` | Descrição do schema |
| `--artifacts <list>` | IDs de artefatos separados por vírgula (padrão: `proposal,specs,design,tasks`) |
| `--default` | Definir como schema padrão do projeto: grava `schema: <name>` no `openspec/config.yaml` ou `openspec/config.yml` existente (cria `openspec/config.yaml` se nenhum existir). Novas mudanças passam a usar este schema |
| `--no-default` | Não solicitar para definir como padrão |
| `--force` | Sobrescrever schema existente |
| `--json` | Saída em formato JSON |

A criação do schema e a atualização do config feita por `--default` são uma única operação. Se o BR-OpenSpec não conseguir validar ou gravar o config, tanto o config quanto qualquer schema existente permanecem inalterados.

**Exemplos:**

```bash
# Criação interativa de schema
openspec schema init research-first

# Não interativo com artefatos específicos
openspec schema init rapid \
  --description "Fluxo de trabalho de iteração rápida" \
  --artifacts "proposal,tasks" \
  --default
```

**O que é criado:**

```
openspec/schemas/<name>/
├── schema.yaml           # Definição do schema
└── templates/
    ├── proposal.md       # Template para cada artefato
    ├── specs.md
    ├── design.md
    └── tasks.md
```

---

### `openspec schema fork`

Copiar um schema existente para o seu projeto para personalização.
O `schema.yaml` copiado mantém os comentários e a formatação da origem; apenas `name` é atualizado.

```
openspec schema fork <source> [name] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `source` | Sim | Schema a copiar |
| `name` | Não | Novo nome do schema (padrão: `<source>-custom`) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--force` | Sobrescrever destino existente |
| `--json` | Saída em formato JSON |

**Exemplo:**

```bash
# Fazer fork do schema spec-driven embutido
openspec schema fork spec-driven my-workflow
```

---

### `openspec schema validate`

Validar a estrutura e os templates de um schema.

```
openspec schema validate [name] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `name` | Não | Schema a validar (valida todos se omitido) |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--verbose` | Exibir etapas detalhadas de validação |
| `--json` | Saída em formato JSON |

**Exemplo:**

```bash
# Validar um schema específico
openspec schema validate my-workflow

# Validar todos os schemas
openspec schema validate
```

---

### `openspec schema which`

Mostrar de onde um schema é resolvido (útil para depurar precedência).

```
openspec schema which [name] [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `name` | Não | Nome do schema |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--all` | Listar todos os schemas com suas origens |
| `--json` | Saída em formato JSON |

**Exemplo:**

```bash
# Verificar de onde um schema vem
openspec schema which spec-driven
```

**Saída:**

```
spec-driven resolvido a partir de: package
  Origem: /usr/local/lib/node_modules/@dynamicworks/br-openspec/schemas/spec-driven
```

**Precedência de schemas:**

1. Projeto: `openspec/schemas/<name>/`
2. Usuário: `~/.local/share/openspec/schemas/<name>/`
3. Pacote: Schemas embutidos

---

## Comandos de Preset

Vincule, atualize e extraia [presets](presets.md) compartilhados definidos em `openspec/config.yaml`.

### `openspec preset add <preset...> <repo-ou-caminho>`

Vincular um ou mais presets de uma URL de repositório Git ou caminho de pasta local em `openspec/config.yaml`.

```bash
openspec preset add strict-tdd lightweight-tdd https://github.com/acme/openspec-presets
openspec preset add strict-tdd ../openspec-presets
```

- Repositórios Git são fixados no hash `sha` do commit mais recente do branch padrão; se o repo já estiver vinculado, o commit existente é mantido (rode `openspec preset update` antes para avançar para um commit mais novo).
- Caminhos locais são salvos em relação à pasta `openspec/` (ou mantidos como informados quando absolutos). Vincular um preset de repositório Git substitui um vínculo anterior de pasta local para esse mesmo nome.
- Sai com `1` sem alterar `openspec/config.yaml` se algum preset não puder ser baixado/validado ou se o nome colidir com outro preset vinculado.

### `openspec preset update [repo]`

Atualizar presets vinculados a repositórios Git para o commit mais recente do branch padrão (`repo` restringe a atualização a um repositório específico). Presets vinculados via `path:` não mudam.

```bash
openspec preset update
openspec preset update https://github.com/acme/openspec-presets
```

Imprime um diff em Markdown dos presets e schemas alterados, pronto para descrições de pull requests. Sai com `1` sem alterar `openspec/config.yaml` caso um repositório esteja inacessível ou inválido.

### `openspec preset extract <preset> <caminho>`

Mover `rules`, `operations`, `lifecycle` e o schema padrão do projeto para `presets/<preset>.yaml` dentro de `<caminho>` (criando a pasta se não existir), vincular o novo preset em `openspec/config.yaml` e converter mudanças ativas com esse schema padrão para o preset. O `context` permanece no projeto.

```bash
openspec preset extract strict-tdd ../openspec-presets
```

---

## Comandos de Configuração

### `openspec config`

Visualizar e modificar a configuração global do BR-OpenSpec.

```
openspec config <subcommand> [options]
```

**Subcomandos:**

| Subcomando | Descrição |
|------------|-----------|
| `path` | Exibir localização do arquivo de configuração |
| `list` | Exibir todas as configurações atuais |
| `get <key>` | Obter um valor específico |
| `set <key> <value>` | Definir um valor |
| `unset <key>` | Remover uma chave |
| `reset` | Redefinir para os padrões |
| `edit` | Abrir no `$EDITOR` |
| `profile [name]` | Configurar perfil de fluxo de trabalho interativamente ou pelo nome |

**Exemplos:**

```bash
# Exibir caminho do arquivo de configuração
openspec config path

# Listar todas as configurações
openspec config list

# Obter um valor específico
openspec config get telemetry.enabled

# Definir um valor (desabilita a telemetria de uso anônima)
openspec config set telemetry.enabled false

# Definir um valor de string explicitamente
openspec config set user.name "Meu Nome" --string

# Remover uma configuração personalizada
openspec config unset user.name

# Redefinir toda a configuração
openspec config reset --all --yes

# Editar configuração no seu editor
openspec config edit

# Configurar perfil com assistente baseado em ações
openspec config profile

# Atalho: alternar fluxos de trabalho para core
openspec config profile core
```

**Desativação da telemetria:** `telemetry.enabled` fica ligada por padrão quando ausente (modelo opt-out).
Defina-a como `false` para desabilitar as estatísticas de uso anônimas e a verificação de versão do `openspec update`.
Variáveis de ambiente têm precedência sobre a configuração: `OPENSPEC_TELEMETRY=0`, `DO_NOT_TRACK=1`
e um valor "ligado" em `CI` (ex.: `true`/`1`/`yes`) sempre desabilitam a telemetria, independentemente do valor configurado.
O aviso único sobre a telemetria é impresso em stderr, nunca em stdout, e uma execução com `--json` o adia
para a próxima execução legível, de modo que uma saída canalizada nunca é contaminada.

**Configuração `delivery` aposentada:** o BR-OpenSpec 3.0 instala apenas skills ([Upgrade para o 3.0](upgrade-to-3.md)). Definir `delivery` via `openspec config set delivery ...` continua aceito por compatibilidade, mas não tem efeito e imprime:

```text
Nota: delivery não altera mais nada; o BR-OpenSpec 3.0 instala apenas skills.
```

**Escopo de skills (`skillsScope`):** use `openspec config set skillsScope global` ou `openspec config set skillsScope project` para definir o escopo padrão para novas execuções de `openspec init` nesta máquina.

`openspec config profile` começa com um resumo do estado atual e permite alternar quais fluxos de trabalho estão instalados (sempre acompanhados da skill roteadora `/openspec`).
Se você mantiver as configurações atuais, nenhuma alteração é salva e nenhum prompt de atualização é exibido.
Pressionar `Ctrl+C` cancela o fluxo de forma limpa e sai com o código `130`.
Na lista de verificação de fluxos de trabalho, `[x]` significa que o fluxo de trabalho está selecionado na configuração global. Para aplicar essas seleções, execute `openspec update` (ou confirme quando solicitado dentro de um projeto).

---

## Comandos Utilitários

### `openspec feedback`

Enviar feedback sobre o BR-OpenSpec. Cria uma issue no GitHub.

```
openspec feedback <message> [options]
```

**Argumentos:**

| Argumento | Obrigatório | Descrição |
|-----------|-------------|-----------|
| `message` | Sim | Resumo do feedback; textos longos são encurtados no título da issue e preservados no corpo |

**Opções:**

| Opção | Descrição |
|-------|-----------|
| `--body <text>` | Detalhes adicionais incluídos após o resumo |

**Requisitos:** A CLI do GitHub (`gh`) deve estar instalada e autenticada.

**Exemplo:**

```bash
openspec feedback "Adicionar suporte a tipos de artefato personalizados" \
  --body "Gostaria de definir meus próprios tipos de artefato além dos embutidos."
```

---

### `openspec completion`

Gerenciar completions do shell para a CLI do BR-OpenSpec.

```
openspec completion <subcommand> [shell]
```

**Subcomandos:**

| Subcomando | Descrição |
|------------|-----------|
| `generate [shell]` | Exibir script de completion no stdout |
| `install [shell]` | Instalar completion para o seu shell |
| `uninstall [shell]` | Remover completions instaladas |

**Shells suportados:** `bash`, `zsh`, `fish`, `powershell`

**Exemplos:**

```bash
# Instalar completions (detecta o shell automaticamente)
openspec completion install

# Instalar para um shell específico
openspec completion install zsh

# Gerar script para instalação manual
openspec completion generate bash > ~/.bash_completion.d/openspec

# Desinstalar
openspec completion uninstall
```

As completions são opt-in. A CLI as menciona uma única vez, em stderr, na primeira
vez que você executa um comando em um terminal interativo, e nunca mais — ela
também fica em silêncio se você já tem completions instaladas. Defina
`OPENSPEC_NO_COMPLETIONS=1` para suprimir essa dica por completo.

---

## Códigos de Saída

| Código | Significado |
|--------|-------------|
| `0` | Sucesso |
| `1` | Erro (falha de validação, arquivos ausentes, etc.) |

---

## Variáveis de Ambiente

| Variável | Descrição |
|----------|-----------|
| `OPENSPEC_TELEMETRY` | Definir como `0` para desabilitar telemetria e a verificação de versão do `openspec update` (tem precedência sobre `telemetry.enabled` na configuração global) |
| `DO_NOT_TRACK` | Definir como `1` para desabilitar telemetria e a verificação de versão do `openspec update` (sinal DNT padrão; tem precedência sobre a configuração) |
| `OPENSPEC_CONCURRENCY` | Concorrência padrão para validação em massa (padrão: 6) |
| `EDITOR` ou `VISUAL` | Editor para `openspec config edit` |
| `NO_COLOR` | Desabilitar saída colorida quando definido |
| `OPENSPEC_NO_ANIMATION` | Desabilitar a animação de boas-vindas do `openspec init` quando definido |
| `OPENSPEC_NO_COMPLETIONS` | Definir como `1` para suprimir a dica única sobre completions do shell |
| `OPENSPEC_NO_UPDATE_CHECK` | Desabilitar a verificação de CLI mais nova publicada em `openspec update` e `openspec version --check` quando definido (qualquer valor, inclusive vazio). Verificações passivas também são puladas em CI ou `NODE_ENV=test` |
| `OPENSPEC_SKILLS_SCOPE` | Escopo padrão para `openspec init`: `global` ou `project` (sobrescrito por `--scope`) |
| `OPENSPEC_INSTALL_DIR` | Diretório de destino para `openspec install` e `install.sh`/`install.ps1` |
| `OPENSPEC_INSTALL_NAME` | Nome de arquivo de destino para `openspec install` e `install.sh`/`install.ps1` |
| `OPENSPEC_VERSION` | Versão de release a instalar via `install.sh`/`install.ps1` (ex.: `3.0.0`) |
| `npm_config_registry` | Registry consultado pela verificação de versão via npm. Precisa ser uma URL `https://` (URLs sem TLS desativam a verificação). Nenhum arquivo `.npmrc` é lido |
| `XDG_DATA_HOME` | Define o diretório de cache de download de presets para `$XDG_DATA_HOME/openspec/presets/` |

---

## Documentação Relacionada

- [Comandos](commands.md) - Comandos AI com barra (`/openspec-propose`, `/openspec-apply-change`, etc.)
- [Fluxos de Trabalho](workflows.md) - Padrões comuns e quando usar cada comando
- [Personalização](customization.md) - Criar schemas e templates personalizados
- [Presets](presets.md) - Compartilhar schemas, regras, orientações e ações de lifecycle entre projetos
- [Ações de Lifecycle](lifecycle-actions.md) - Checkpoints declarativos para Create, Apply e Archive
- [Primeiros Passos](getting-started.md) - Guia de configuração inicial
