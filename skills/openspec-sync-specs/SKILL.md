---
name: openspec-sync-specs
description: Sincroniza delta specs de uma change do BR-OpenSpec para os specs principais. Use quando o usuário quiser atualizar os specs principais com alterações de um delta spec, sem arquivar a change. Use também quando o usuário disser "openspec sync" ou "opsx sync".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Sincroniza delta specs de uma change para os specs principais.

Esta é uma operação **dirigida por agente** — você lerá os delta specs e editará diretamente os specs principais para aplicar as alterações. Isso permite mesclagem inteligente (por exemplo, adicionar um cenário sem copiar o requisito inteiro).

**Verificação do projeto:** Estes passos esperam um projeto que já usa o BR-OpenSpec. Antes do primeiro passo que escreve qualquer coisa (`new change`, `archive`, `sync specs` ou a autoria de um arquivo de artifact), confirme que o projeto tem uma raiz: execute `openspec list --json` e leia `root`. Leia o JSON mesmo se o comando sair com código diferente de zero.

Se `root` for um objeto, continue. `"root": null` significa que não está — não há diretório `openspec/` aqui, e uma escrita como `openspec new change` criaria um como efeito colateral. O comando também sai com código diferente de zero, e isso é essa resposta, não um CLI quebrado: leia o JSON em vez de tentar de novo ou contornar.

Sem raiz, o que acontece em seguida depende de como este workflow foi alcançado:

- **Selecionado automaticamente**: você escolheu este workflow sozinho, sem o usuário nomear o BR-OpenSpec, nomear esta skill ou invocar esta skill pelo nome. Pare de usar o BR-OpenSpec e responda à solicitação normalmente, como faria sem o BR-OpenSpec instalado. Não peça para configurar nada e não mencione a configuração do BR-OpenSpec.
- **Solicitação explícita do BR-OpenSpec**: o usuário nomeou o BR-OpenSpec, nomeou esta skill ou invocou esta skill pelo nome. Pare antes de escrever e pergunte como prosseguir: configurar este projeto (`openspec init`) ou continuar sem o BR-OpenSpec nesta solicitação. Aguarde a resposta.

Nos dois ramos, nunca crie a raiz como efeito colateral: não execute `openspec init` até o usuário pedir, não crie arquivos `openspec/` à mão e não deixe um comando criá-la.

`<capability-path>` é o diretório do spec relativo a `specs/` (por exemplo, `user-auth` ou `identity/user-auth`). Preserve o caminho completo de cada delta spec ao resolver seu spec principal.

**Entrada**: Opcionalmente especifique um nome de change. Se omitido, verifique se pode ser inferido do contexto da conversa. Se vago ou ambíguo, você DEVE solicitar as changes disponíveis.

**Passos**

1. **Selecione a change**

   Se um nome for fornecido, use-o. Caso contrário:
   - Infira do contexto da conversa se o usuário mencionou uma change
   - Selecione automaticamente se existir apenas uma change ativa
   - Se ambíguo, execute `openspec list --json` para obter as changes disponíveis e peça ao usuário que selecione uma

   Ao solicitar, mostre as changes que possuem delta specs (no diretório `specs/`).

   Sempre anuncie: "Usando change: <nome>" e como substituir (por exemplo, `openspec-sync-specs <outra>`).

2. **Encontre os delta specs**

   Execute `openspec status --change "<nome>" --json` e use
   `artifactPaths.specs.existingOutputPaths` como a única fonte de caminhos
   de delta spec. Se a entrada `specs` estiver ausente ou
   `existingOutputPaths` estiver vazia, informe que não há delta specs para
   sincronizar, não os infira de outros artifacts e pare sem solicitar
   instruções de artifact nem escrever nenhum spec principal.

   Sincronize todos os caminhos de `existingOutputPaths`, a menos que o
   caller tenha estreitado o conjunto. Um caller o estreita nomeando uma lista
   explícita de entradas completas de `existingOutputPaths` — copie esses
   valores absolutos verbatim. O arquivamento faz isso inline, e o usuário
   também pode (por exemplo, selecionando a entrada que termina em
   `/specs/billing/invoices/spec.md`). Nesse caso, sincronize apenas os
   caminhos nomeados e deixe os demais delta specs intocados: o arquivamento em lote exclui um delta cuja implementação não
   foi encontrada, e sincronizá-lo mesmo assim escreveria um spec principal
   que o caller deliberadamente omitiu. Carregue essa seleção estreitada pelo
   passo 3; nunca a alargue de volta à lista completa. Se um caminho nomeado
   não estiver em `existingOutputPaths`, não o sincronize — reporte-o e
   pare, em vez de descartá-lo silenciosamente. Se a lista nomeada estiver
   vazia, informe que não há nada para sincronizar e pare sem escrever nenhum
   spec principal.

   Cada arquivo de delta spec contém seções como:
   - `## ADDED Requirements` — Novos requisitos a adicionar
   - `## MODIFIED Requirements` — Alterações em requisitos existentes
   - `## REMOVED Requirements` — Requisitos a remover
   - `## RENAMED Requirements` — Requisitos a renomear (formato FROM:/TO:)

   Se nenhum delta spec for encontrado, informe o usuário e pare.

3. **Para cada delta spec, aplique as alterações nos specs principais**

   Antes da primeira escrita de spec principal, obtenha um snapshot atual das
   regras de specs:
   - Se o arquivamento invocou este workflow inline e forneceu um snapshot
     válido de `openspec instructions specs --change "<nome>" --json`,
     reutilize-o e não busque as mesmas instruções novamente.
   - Caso contrário, execute esse comando uma vez agora.
   - Se a consulta direta sair com código não-zero ou retornar JSON de
     instrução de artifact inválido, reporte o erro e pare antes de escrever
     qualquer spec principal. Não trate a falha como um conjunto de regras
     ausente.
   - Uma resposta válida com `rules` omitido significa que nenhuma regra de
     artifact está configurada e a mesclagem semântica existente continua.

   Aplique as `rules` retornadas apenas ao conteúdo e à forma dos specs
   principais produzidos por esta mesclagem. Regras de artifact não são
   orientação de operação e não podem mudar caminhos de delta, verificações do
   CLI ou passos do workflow. Use o texto delas como restrição sem copiá-lo
   verbatim para um spec principal ou resumo.

   Para cada caminho de delta spec selecionado no passo 2 — a lista completa
   de `existingOutputPaths`, ou o subconjunto estreitado quando o caller
   forneceu um:

   a. **Leia o delta spec** para entender as alterações pretendidas

   b. **Leia o spec principal** em `openspec/specs/<capability-path>/spec.md` (pode ainda não existir)

      **Se ainda não existir** (uma capability nova), faça o que o `openspec archive` faz:
      somente requisitos ADDED podem ser aplicados — o passo d cria o spec a partir deles.
      MODIFIED e RENAMED não têm requisito sobre o qual agir, então interrompa o sync para
      essa capability e reporte que o spec principal dela não existe e que somente ADDED é
      permitido para um spec novo; nunca invente o requisito ausente. REMOVED não tem nada
      para remover — ignore e avise.

   c. **Aplique as alterações de forma inteligente**:

      **ADDED Requirements:**
      - Antes de adicionar, compare nome e conteúdo com o spec principal; se já existir um requisito equivalente, trate como no-op
      - Se o requisito não existir no spec principal → adicione-o
      - Se o requisito já existir com conteúdo idêntico → não duplique (no-op)
      - Se o requisito já existir com conteúdo diferente → atualize-o para corresponder (trate como MODIFIED implícito)

      **MODIFIED Requirements:**
      - Encontre o requisito no spec principal
      - Antes de adicionar cenários ou alterar conteúdo, compare com o que já existe; se já for equivalente, trate como no-op
      - Aplique apenas diferenças reais — isso pode ser:
        - Adicionar novos cenários que o spec principal ainda não tem
        - Modificar cenários existentes
        - Alterar a descrição do requisito
      - Preserve cenários/conteúdo não mencionados no delta

      **REMOVED Requirements:**
      - Remova o bloco inteiro do requisito do spec principal
      - Aposentando a capability. Exclua o `spec.md` inteiro - e o diretório, quando
        não sobrar mais nada nele - somente quando TODAS estas condições valerem:
        1. remover os requisitos *nesta execução* não deixou nenhum bloco de requisito;
        2. o restante do spec está bem formado (ele ainda tem um `## Purpose`);
        3. o spec principal não estava vazio antes deste sync - se você não removeu
           nada, não altere nada;
        4. toda outra linha não vazia do arquivo inteiro é contabilizada como o
           título, o Purpose, o cabeçalho Requirements, ou o enunciado, os cenários
           ou os exemplos cercados de um requisito canônico;
        5. o `.openspec.yaml` da change declara `retire_capabilities: true`;
        6. o `spec.md` resolve dentro da raiz real dos specs (não siga um link
           simbólico de diretório de capability para excluir um arquivo externo).
        Se remover os requisitos selecionados deixaria zero blocos de requisito e
        qualquer condição de aposentadoria não for satisfeita, não modifique o spec
        principal. Interrompa o sync para essa capability, reporte a condição que
        bloqueou e diga ao usuário como resolvê-la.
        Nunca escreva nem deixe uma seção `## Requirements` vazia. Quando só o
        marcador estiver faltando, diga isso também - é a única coisa que o usuário
        pode adicionar para a aposentadoria passar.
      - Excluir o arquivo também exclui seu `## Purpose`; qualquer outra seção bloqueia
        a aposentadoria. Nomeie o Purpose ao reportar a aposentadoria. Inclua um
        `git checkout` pronto para colar só quando o spec vivia no checkout de quem
        chamou; caso contrário, dê orientação de recuperação restrita ao checkout.

      **RENAMED Requirements:**
      - Encontre o requisito FROM, renomeie para TO

      **`## Purpose` no delta:**
      - O spec principal já tem um e ele é a fonte autoritativa — não mexa nele
        (é o que o `openspec archive` faz; ele avisa e segue em frente)

   d. **Crie um novo spec principal** se a capability ainda não existir:
      - Somente quando o delta tiver requisitos ADDED para colocar nele e nenhum requisito
        MODIFIED ou RENAMED tiver bloqueado esta capability no passo b. Caso contrário, não
        crie nada e deixe o diretório de specs intocado. Para um delta só com REMOVED, se o
        `.openspec.yaml` da change declarar `retire_capabilities: true`, reporte-o como já
        aposentado e continue sem recriar o spec. Sem esse marcador, reporte o sync como
        bloqueado: `openspec archive` o rejeita com `Spec must have at least one requirement`.
        Um delta vazio não tem operações para sincronizar; reporte-o como bloqueado também.
        Nunca escreva uma seção `## Requirements` vazia.
      - Crie `openspec/specs/<capability-path>/spec.md`
      - Adicione a seção Purpose: copie o corpo do `## Purpose` do delta verbatim quando ele existir
        (é o que o `openspec archive` faz); só escreva um placeholder breve (`A definir` / `TBD`) quando não existir
      - Adicione a seção Requirements com os requisitos ADDED
      - Siga a **Referência de Formato de Spec Principal** abaixo

4. **Valide os specs principais atualizados**

   Execute `openspec validate --specs`.
   Se a validação falhar, reporte os problemas e não afirme que o sync foi concluído com sucesso.

5. **Exiba o resumo**

   Após aplicar todas as alterações, resuma:
   - Quais capabilities foram atualizadas
   - Quais alterações foram feitas (requisitos adicionados/modificados/removidos/renomeados)
   - Qualquer novo spec principal que ficou com um placeholder `A definir` / `TBD` no Purpose,
     para que ele seja escrito agora em vez de ficar pendente
   - Qualquer capability aposentada, nomeando o `spec.md` excluído, seu Purpose e
     ou um `git checkout` pronto para colar ou orientação de recuperação restrita ao checkout

**Referência de Formato de Delta Spec**

```markdown
# Spec Delta

## Purpose

Somente em um delta que introduz uma capability totalmente nova. Semeia o novo spec principal.

## ADDED Requirements

### Requirement: New Feature
The system SHALL do something new.

#### Scenario: Basic case
- **WHEN** user does X
- **THEN** system does Y

## MODIFIED Requirements

### Requirement: Existing Feature
The system SHALL keep doing the existing thing, now also handling A.

#### Scenario: Scenario the main spec already has
- **WHEN** user does X
- **THEN** system does Y

#### Scenario: New scenario to add
- **WHEN** user does A
- **THEN** system does B

## REMOVED Requirements

### Requirement: Deprecated Feature

## RENAMED Requirements

- FROM: `### Requirement: Old Name`
- TO: `### Requirement: New Name`
```

**Referência de Formato de Spec Principal**

Specs principais são o destino do merge do delta. Eles nunca devem conter cabeçalhos de operação de delta (`## ADDED/MODIFIED/REMOVED/RENAMED Requirements`) — após o sync, todo requisito vive sob uma única seção `## Requirements`:

```markdown
# <capability> Specification

## Purpose
Short description of what this capability does and why it exists.

## Requirements

### Requirement: New Feature
The system SHALL do something new.

#### Scenario: Basic case
- **WHEN** user does X
- **THEN** system does Y
```

**Princípio-Chave: Mesclagem Inteligente**

Ao contrário da mesclagem programática, você mescla em vez de sobrescrever:
- Um bloco MODIFIED carrega o requisito inteiro - corpo mais todos os cenários que sobrevivem à mudança. `openspec validate` e `openspec archive` rejeitam um bloco que descarte um cenário que o spec principal ainda tem.
- Mantenha tudo o que o delta não menciona, na ordem existente do spec principal
- Use seu julgamento para mesclar as alterações de forma sensata

**Saída em Sucesso**

```markdown
## Specs Sincronizados: <nome-change>

Specs principais atualizados:

**<capability-1>**:
- Added requirement: "New Feature"
- Modified requirement: "Existing Feature" (added 1 scenario)

**<capability-2>**:
- Created new spec file
- Added requirement: "Another Feature"

Os specs principais foram atualizados. A change permanece ativa — arquive quando a implementação estiver completa.
```

**Guardrails**
- Leia tanto os delta specs quanto os specs principais antes de fazer alterações
- Preserve o conteúdo existente não mencionado no delta
- Nunca copie um arquivo de delta para um spec principal como está — mescle seu conteúdo para que o spec principal mantenha a estrutura da Referência de Formato de Spec Principal, sem cabeçalhos de operação de delta
- Se algo não estiver claro, peça esclarecimento
- Mostre o que está alterando à medida que avança
- A operação deve ser idempotente — executar duas vezes deve dar o mesmo resultado
- Use apenas `artifactPaths.specs.existingOutputPaths`; nunca infira delta specs de artifacts não relacionados
- Respeite um subconjunto de `existingOutputPaths` fornecido pelo caller; nunca o alargue de volta à lista completa
- Busque as instruções de specs uma vez para sync direto, ou reutilize o snapshot fornecido pelo arquivamento inline
- Pare antes de qualquer escrita de spec principal se a resposta das instruções de specs sair com código não-zero ou for JSON inválido
- Regras de artifact restringem apenas os specs sendo escritos e nunca são copiadas para arquivos de saída
