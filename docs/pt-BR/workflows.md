# Fluxos de Trabalho

Este guia aborda os padrões de workflow mais comuns do BR-OpenSpec e quando usar cada um. Para configuração básica, consulte [Primeiros Passos](getting-started.md). Para referência de comandos, consulte [Comandos](commands.md).

## Filosofia: Ações, Não Fases

Workflows tradicionais forçam você a percorrer fases: planejamento, depois implementação, depois conclusão. Mas o trabalho real não se encaixa perfeitamente em caixas.

O OPSX adota uma abordagem diferente:

```text
Tradicional (fases fixas):

  PLANEJAMENTO ────────► IMPLEMENTAÇÃO ────────► CONCLUÍDO
       │                       │
       │   "Não dá pra voltar" │
       └───────────────────────┘

OPSX (ações fluidas):

  proposta ──► specs ──► design ──► tarefas ──► implementação
```

**Princípios fundamentais:**

- **Ações, não fases** — Os comandos são coisas que você pode fazer, não etapas em que você fica preso
- **Dependências são habilitadoras** — Elas mostram o que é possível, não o que é obrigatório em seguida

> **Personalização:** Os workflows do OPSX são orientados por schemas que definem sequências de artefatos. Consulte [Personalização](customization.md) para detalhes sobre como criar schemas personalizados.

## Visão Geral do Workflow

O workflow padrão continua fluido: exploração e verificação são opcionais, e
você pode atualizar os artefatos de planejamento sempre que a implementação
revelar algo novo.

```mermaid
flowchart TD
    Idea["Ideia ou problema"] --> Explore["/openspec-explore<br/>(opcional)"]
    Idea --> Propose["/openspec-propose"]
    Explore --> Propose
    Propose --> Review{"Artefatos de planejamento<br/>prontos?"}
    Review -->|"Refinar"| Update["/openspec-update-change"]
    Update --> Review
    Review -->|"Implementar"| Apply["/openspec-apply-change"]
    Apply -->|"Plano mudou"| Update
    Apply --> Archive["/openspec-archive-change"]
    Apply --> Verify["/openspec-verify-change<br/>(opcional, seleção personalizada)"]
    Apply --> Sync["/openspec-sync-specs<br/>(opcional, antes de arquivar)"]
    Verify --> Verified{"Pronto para arquivar?"}
    Verified -->|"Corrigir implementação"| Apply
    Verified -->|"Revisar plano"| Update
    Verified -->|"Pronto"| Sync
    Verified -->|"Pronto"| Archive
    Sync --> Archive
```

O assistente de IA conduz o workflow, enquanto a CLI fornece scaffold
determinístico, status e instruções de artefatos:

```mermaid
sequenceDiagram
    actor Human as Humano
    participant Assistant as Assistente de IA
    participant CLI as CLI do BR-OpenSpec
    participant Files as Arquivos de planejamento e implementação

    Human->>Assistant: /openspec-propose "mudança"
    Assistant->>CLI: openspec new change
    CLI->>Files: Cria o scaffold dos metadados da mudança
    Assistant->>CLI: Solicita status e instruções de artefatos
    CLI-->>Assistant: Ordem de construção, caminhos e templates
    Assistant->>Files: Escreve os artefatos de planejamento definidos pelo schema
    Assistant-->>Human: Apresenta os artefatos para revisão

    Human->>Assistant: /openspec-apply-change
    Assistant->>CLI: Solicita as instruções de apply
    CLI-->>Assistant: Arquivos de contexto e estado das tarefas
    Assistant->>Files: Implementa as tarefas e atualiza os checkboxes
    Assistant-->>Human: Relata o status da implementação

    Human->>Assistant: /openspec-archive-change
    Assistant->>CLI: Solicita as entradas de arquivamento e o status dos artefatos
    CLI-->>Assistant: Caminhos de planejamento e conclusão dos artefatos
    Assistant->>Files: Lê o estado das tarefas e compara as delta specs
    opt Existem delta specs
        Assistant-->>Human: Oferece sincronizar antes de arquivar
        alt Sync aceito
            Human->>Assistant: Confirma o sync
            Assistant->>Files: Mescla as delta specs nas specs principais
        else Sync pulado
            Human->>Assistant: Arquiva sem sincronizar
        end
    end
    Assistant->>Files: Move a mudança para o archive
    Assistant-->>Human: Relata o local do arquivamento e o resultado do sync

    Note over Human,CLI: Alternativa via CLI: openspec archive change-name --yes pula os prompts de confirmação. Ele ainda valida, depois aplica as delta specs existentes e arquiva
```

## Dois Modos

### Caminho Rápido Padrão (perfil `core`)

Novas instalações usam `core` por padrão, que fornece:
- `/openspec-explore`
- `/openspec-propose`
- `/openspec-apply-change`
- `/openspec-update-change`
- `/openspec-sync-specs`
- `/openspec-archive-change`

Fluxo típico:

```text
/openspec-explore ──► /openspec-propose ──► /openspec-apply-change ──► /openspec-sync-specs ──► /openspec-archive-change
  (opcional)
```

#### Comece explorando (o hábito que vale formar)

`/openspec-explore` faz parte do perfil padrão, não é um extra avançado. É o movimento a fazer sempre que você tem um problema, mas ainda não um plano — o que, com um assistente de IA, é na maior parte do tempo.

```text
Você: /openspec-explore

IA:   O que você gostaria de explorar?

Você: Nossos resultados de busca parecem desatualizados. Não sei se
      é cache, indexação ou a query em si.

IA:   Deixe-me olhar... [lê o serviço de busca e a camada de cache]
      É o índice: ele só é reconstruído de madrugada, então edições
      só aparecem no dia seguinte. Duas opções: reconstruir na
      escrita (simples, mais carga) ou invalidação de cache com TTL
      curto (mais partes móveis, menos carga). Como seu volume de
      escrita é baixo, reconstruir-na-escrita é a correção mais
      limpa. Quer que eu dimensione isso?

Você: Sim.

Você: /openspec-propose rebuild-search-index-on-write
```

O explore não cria artefatos e não escreve código. É uma conversa gratuita e sem risco que transforma uma preocupação vaga numa mudança precisa, de modo que a proposta que segue é afiada. Já sabe exatamente o que quer? Pule e vá direto para `/openspec-propose`. Guia completo: [Explore Primeiro](explore.md).

### Workflow Expandido/Completo (seleção personalizada)

Se você quiser comandos explícitos de scaffold e construção (`/openspec-new-change`, `/openspec-continue-change`, `/openspec-ff-change`, `/openspec-verify-change`, `/openspec-code-review`, `/openspec-bulk-archive-change`, `/openspec-onboard`), habilite-os com:

```bash
openspec config profile
openspec update
```

## Padrões de Workflow (Modo Expandido)

### Recurso Rápido

Quando você sabe o que quer construir e só precisa executar:

```text
/openspec-new-change ──► /openspec-ff-change ──► /openspec-apply-change ──► /openspec-verify-change ──► /openspec-archive-change
```

**Exemplo de conversa:**

```text
Você: /openspec-new-change add-logout-button

IA:   Criado openspec/changes/add-logout-button/
      Pronto para criar: proposta

Você: /openspec-ff-change

IA:   Criando todos os artefatos de planejamento...
      ✓ proposal.md
      ✓ specs/
      ✓ design.md
      ✓ tasks.md
      Pronto para implementação!

Você: /openspec-apply-change

IA:   Executando as tarefas...
      ✓ Botão de logout adicionado ao cabeçalho
      ✓ Limpeza de sessão implementada
      ✓ Diálogo de confirmação adicionado
      Todas as tarefas concluídas!

Você: /openspec-archive-change

IA:   ✓ Specs mescladas
      ✓ Mudança arquivada
```

**Ideal para:** Recursos pequenos a médios, correções de bugs, mudanças diretas.

### Exploratório

Quando os requisitos não estão claros ou você precisa investigar primeiro:

```text
/openspec-explore ──► /openspec-new-change ──► /openspec-continue-change ──► ... ──► /openspec-apply-change
```

**Exemplo de conversa:**

```text
Você: /openspec-explore

IA:   O que você gostaria de explorar?

Você: Quero melhorar o desempenho de carregamento das páginas, mas não tenho
      certeza de onde estão os gargalos.

IA:   Deixe-me ajudar a investigar...
      [Analisa tamanhos de bundles, identifica consultas lentas, revisa
      padrões de renderização de componentes]

      Encontrei três gargalos principais:
      1. Imagens grandes não otimizadas
      2. Busca de dados síncrona no ProductList
      3. Re-renderizações causadas por mudanças de contexto

      Qual você gostaria de resolver primeiro?

Você: Vamos atacar o problema de busca de dados.

Você: /openspec-new-change optimize-product-list-fetching

IA:   Mudança criada. Pronto para criar: proposta

Você: /openspec-continue-change

IA:   Criando proposta com base na nossa exploração...
      [Escreve a proposta incorporando os insights da investigação]

      Pronto para criar: specs, design
      Qual você gostaria a seguir?

Você: /openspec-continue-change

IA:   Criando specs...
```

**Ideal para:** Otimização de desempenho, depuração, decisões arquiteturais, requisitos pouco claros.

### Mudanças Paralelas

Trabalhe em múltiplas mudanças ao mesmo tempo:

```text
Mudança A: /openspec-new-change ──► /openspec-ff-change ──► /openspec-apply-change (em andamento)
                                          │
                                   troca de contexto
                                          │
Mudança B: /openspec-new-change ──► /openspec-ff-change ──────► /openspec-apply-change
```

**Exemplo de conversa:**

```text
Você: Estou trabalhando no add-dark-mode, mas fui chamado para corrigir um bug

Você: /openspec-new-change fix-login-redirect

IA:   Criado openspec/changes/fix-login-redirect/

Você: /openspec-ff-change

IA:   ✓ Artefatos de planejamento criados

Você: /openspec-apply-change

IA:   Trabalhando no fix-login-redirect...
      [Implementa a correção]
      Todas as tarefas concluídas!

Você: /openspec-archive-change

IA:   ✓ fix-login-redirect arquivado

Você: Vamos voltar ao modo escuro

Você: /openspec-apply-change add-dark-mode

IA:   Retomando add-dark-mode...
      Continuando na tarefa 2.3: Atualizar o Header...
```

**Ideal para:** Fluxos de trabalho paralelos, interrupções urgentes, colaboração em equipe.

Quando você tiver múltiplas mudanças concluídas, use `/openspec-bulk-archive-change`:

```text
Você: /openspec-bulk-archive-change

IA:   Encontradas 3 mudanças concluídas:
      - add-dark-mode (todas as tarefas feitas)
      - fix-login-redirect (todas as tarefas feitas)
      - update-footer (todas as tarefas feitas)

      Verificando conflitos de specs...
      ⚠ add-dark-mode e update-footer tocam em specs/ui/

      Inspecionando a base de código para resolver...
      Ambas as mudanças estão implementadas. Serão aplicadas em ordem cronológica.

      Arquivar as 3 mudanças?

Você: Sim

IA:   ✓ add-dark-mode arquivado
      ✓ fix-login-redirect arquivado
      ✓ update-footer arquivado
      Specs mescladas na ordem: add-dark-mode → update-footer
```

O bulk archive detecta quando múltiplas mudanças tocam nas mesmas specs e resolve conflitos verificando o que está realmente implementado.

### Concluindo uma Mudança

O fluxo de conclusão recomendado:

```text
/openspec-apply-change ──► /openspec-verify-change ──► /openspec-archive-change
                    │                 │
              valida a          solicita sync
              implementação     se necessário
```

#### Verify: Verifique seu Trabalho

`/openspec-verify-change` valida a implementação em relação aos seus artefatos em três dimensões:

```text
Você: /openspec-verify-change

IA:   Verificando add-auth...

      COMPLETUDE
      ✓ Todas as 12 tarefas em tasks.md estão marcadas
      ✓ Todos os requisitos nas specs têm código correspondente
      ⚠ Cenário "Tempo de sessão esgotado por inatividade" não está testado

      CORREÇÃO
      ✓ A implementação corresponde à intenção da spec
      ✓ Casos extremos dos cenários são tratados
      ✓ Estados de erro correspondem às definições da spec

      COERÊNCIA
      ✓ Decisões de design refletidas na estrutura do código
      ✓ Convenções de nomenclatura consistentes com design.md
      ⚠ O design menciona "orientado a eventos", mas a implementação usa polling

      RESUMO
      ─────────────────────────────
      Problemas críticos: 0
      Avisos: 2
      Pronto para arquivar: Sim (com avisos)

      Recomendações:
      1. Adicionar teste para o cenário de timeout de sessão
      2. Considerar refatorar para orientado a eventos conforme projetado, ou atualizar design.md
```

**O que o verify verifica:**

| Dimensão | O que valida |
|----------|--------------|
| Completude | Todas as tarefas feitas, todos os requisitos implementados, cenários cobertos |
| Correção | A implementação corresponde à intenção da spec, casos extremos tratados |
| Coerência | Decisões de design refletidas no código, padrões consistentes |

O verify não bloqueia o archive, mas evidencia problemas que você pode querer resolver antes.

#### Archive: Finalizar a Mudança

`/openspec-archive-change` conclui a mudança e a move para o histórico:

```text
Você: /openspec-archive-change

IA:   Arquivando add-auth...

      Status dos artefatos:
      ✓ proposal.md existe
      ✓ specs/ existe
      ✓ design.md existe
      ✓ tasks.md existe (12/12 tarefas concluídas)

      Delta specs: Ainda não sincronizadas com o principal
      → Você gostaria de sincronizar agora?

Você: Sim

IA:   ✓ Specs sincronizadas com openspec/specs/auth/spec.md
      ✓ Movido para openspec/changes/archive/2025-01-24-add-auth/

      Mudança arquivada com sucesso.
```

O archive solicitará que as specs sejam sincronizadas caso ainda não estejam. Ele não bloqueia em tarefas incompletas, mas irá alertá-lo.

## Quando Usar o Quê

### `/openspec-ff-change` vs `/openspec-continue-change`

| Situação | Use |
|----------|-----|
| Requisitos claros, pronto para construir | `/openspec-ff-change` |
| Explorando, quer revisar cada etapa | `/openspec-continue-change` |
| Quer iterar na proposta antes das specs | `/openspec-continue-change` |
| Pressão de tempo, precisa avançar rápido | `/openspec-ff-change` |
| Mudança complexa, quer controle | `/openspec-continue-change` |

**Regra geral:** Se você consegue descrever o escopo completo antecipadamente, use `/openspec-ff-change`. Se está descobrindo à medida que avança, use `/openspec-continue-change`.

### Quando Atualizar vs Começar do Zero

Uma pergunta comum: quando é adequado atualizar uma mudança existente e quando você deve iniciar uma nova?

**Atualize a mudança existente quando:**

- Mesma intenção, execução refinada
- Escopo reduzido (MVP primeiro, o resto depois)
- Correções orientadas pelo aprendizado (a base de código não era o que você esperava)
- Ajustes de design baseados em descobertas da implementação

**Inicie uma nova mudança quando:**

- A intenção mudou fundamentalmente
- O escopo explodiu para um trabalho completamente diferente
- A mudança original pode ser marcada como "concluída" de forma independente
- As correções confundiriam mais do que esclareceriam

```text
                     ┌─────────────────────────────────────┐
                     │     É o mesmo trabalho?             │
                     └──────────────┬──────────────────────┘
                                    │
                 ┌──────────────────┼──────────────────┐
                 │                  │                  │
                 ▼                  ▼                  ▼
          Mesma intenção?   >50% de sobreposição?  O original pode
          Mesmo problema?   Mesmo escopo?          ser "concluído" sem
                 │                  │              essas mudanças?
                 │                  │                  │
       ┌────────┴────────┐  ┌──────┴──────┐   ┌───────┴───────┐
       │                 │  │             │   │               │
      SIM              NÃO SIM          NÃO  NÃO            SIM
       │                 │  │             │   │               │
       ▼                 ▼  ▼             ▼   ▼               ▼
    ATUALIZAR          NOVA ATUALIZAR   NOVA ATUALIZAR       NOVA
```

**Exemplo: "Adicionar modo escuro"**

- "Preciso também suportar temas personalizados" → Nova mudança (escopo explodiu)
- "Detectar preferência do sistema é mais difícil do que esperado" → Atualizar (mesma intenção)
- "Vamos lançar o toggle primeiro, adicionar preferências depois" → Atualizar e arquivar, depois nova mudança

## Boas Práticas

### Mantenha as Mudanças Focadas

Uma unidade lógica de trabalho por mudança. Se você está fazendo "adicionar recurso X e também refatorar Y", considere duas mudanças separadas.

**Por que isso importa:**
- Mais fácil de revisar e entender
- Histórico de arquivo mais limpo
- Pode ser entregue de forma independente
- Rollback mais simples se necessário

### Use `/openspec-explore` para Requisitos Pouco Claros

Antes de se comprometer com uma mudança, explore o espaço do problema:

```text
Você: /openspec-explore

IA:   O que você gostaria de explorar?

Você: Como devemos lidar com rate limiting para nossa API?

IA:   Deixe-me investigar sua configuração atual e as opções...
      [Pesquisa a base de código, considera padrões]

      Vejo três abordagens que poderíamos adotar:
      1. Baseada em middleware (simples, por endpoint)
      2. Apoiada por Redis (escalável, estado compartilhado)
      3. Token bucket por usuário (justa, complexa)

      Sua stack atual sugere #1 ou #2. Qual é a sua escala?
```

A exploração clarifica o pensamento antes de você criar os artefatos.

### Verifique Antes de Arquivar

Use `/openspec-verify-change` para checar se a implementação corresponde aos artefatos:

```text
Você: /openspec-verify-change

IA:   Verificando add-dark-mode...

      ✓ Todas as tarefas em tasks.md estão marcadas
      ✓ Os requisitos nas specs têm código correspondente
      ✓ As decisões de design estão refletidas na implementação

      Pronto para arquivar!
```

Detecta inconsistências antes de você fechar a mudança.

### Nomeie as Mudanças de Forma Clara

Bons nomes tornam o `openspec list` útil:

```text
Bom:                           Evite:
add-dark-mode                  feature-1
fix-login-redirect             update
optimize-product-query         changes
implement-2fa                  wip
```

## Referência Rápida de Comandos

Para detalhes completos e opções dos comandos, consulte [Comandos](commands.md).

| Comando | Propósito | Quando Usar |
|---------|-----------|-------------|
| `/openspec-propose` | Criar mudança + artefatos de planejamento | Caminho rápido padrão (perfil `core`) |
| `/openspec-explore` | Pensar ideias com a IA | Comece aqui quando estiver em dúvida: requisitos pouco claros, investigação, comparação de opções |
| `/openspec-new-change` | Iniciar um scaffold de mudança | Modo expandido, controle explícito de artefatos |
| `/openspec-continue-change` | Criar o próximo artefato | Modo expandido, criação de artefatos passo a passo |
| `/openspec-ff-change` | Criar todos os artefatos de planejamento | Modo expandido, escopo claro |
| `/openspec-apply-change` | Implementar tarefas | Pronto para escrever código |
| `/openspec-verify-change` | Validar a implementação | Modo expandido, antes de arquivar |
| `/openspec-sync-specs` | Mesclar delta specs | Fluxo padrão (perfil `core`), opcional antes de arquivar |
| `/openspec-archive-change` | Concluir a mudança | Todo o trabalho finalizado |
| `/openspec-bulk-archive-change` | Arquivar múltiplas mudanças | Modo expandido, trabalho paralelo |

## Próximos Passos

- [Escrevendo Boas Specs](writing-specs.md) — Como são um bom requisito e um bom cenário, e como dimensionar uma mudança
- [Revisando uma Mudança](reviewing-changes.md) — A passada de dois minutos num plano elaborado, antes de qualquer código
- [BR-OpenSpec em Equipe](team-workflow.md) — Como as mudanças se encaixam em branches e pull requests
- [Comandos](commands.md) — Referência completa de comandos com opções
- [Conceitos](concepts.md) — Aprofundamento em specs, artefatos e schemas
- [Personalização](customization.md) — Crie workflows personalizados
