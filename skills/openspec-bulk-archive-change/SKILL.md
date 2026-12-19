---
name: openspec-bulk-archive-change
description: Arquiva múltiplas changes concluídas do BR-OpenSpec de uma vez. Use ao arquivar várias changes paralelas. Use também para um pedido de arquivamento no plural — "openspec bulk-archive", "opsx bulk-archive", "openspec archive all" ou "openspec archive these changes".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Arquiva múltiplas changes concluídas em uma única operação.

Esta skill permite arquivar changes em lote, tratando conflitos de specs de forma inteligente verificando a codebase para determinar o que está realmente implementado.

**Verificação do projeto:** Estes passos esperam um projeto que já usa o BR-OpenSpec. Antes do primeiro passo que escreve qualquer coisa (`new change`, `archive`, `sync specs` ou a autoria de um arquivo de artifact), confirme que o projeto tem uma raiz: execute `openspec list --json` e leia `root`. Leia o JSON mesmo se o comando sair com código diferente de zero.

Se `root` for um objeto, continue. `"root": null` significa que não está — não há diretório `openspec/` aqui, e uma escrita como `openspec new change` criaria um como efeito colateral. O comando também sai com código diferente de zero, e isso é essa resposta, não um CLI quebrado: leia o JSON em vez de tentar de novo ou contornar.

Sem raiz, o que acontece em seguida depende de como este workflow foi alcançado:

- **Selecionado automaticamente**: você escolheu este workflow sozinho, sem o usuário nomear o BR-OpenSpec, nomear esta skill ou invocar esta skill pelo nome. Pare de usar o BR-OpenSpec e responda à solicitação normalmente, como faria sem o BR-OpenSpec instalado. Não peça para configurar nada e não mencione a configuração do BR-OpenSpec.
- **Solicitação explícita do BR-OpenSpec**: o usuário nomeou o BR-OpenSpec, nomeou esta skill ou invocou esta skill pelo nome. Pare antes de escrever e pergunte como prosseguir: configurar este projeto (`openspec init`) ou continuar sem o BR-OpenSpec nesta solicitação. Aguarde a resposta.

Nos dois ramos, nunca crie a raiz como efeito colateral: não execute `openspec init` até o usuário pedir, não crie arquivos `openspec/` à mão e não deixe um comando criá-la.

`<capability-path>` é o diretório do spec relativo a `specs/` (por exemplo, `user-auth` ou `identity/user-auth`). Preserve o caminho completo de cada delta spec ao resolver seu spec principal.

**Entrada**: Nenhuma necessária (solicita seleção)

**Passos**

1. **Obtenha as changes ativas**

   Execute `openspec list --json` para obter todas as changes ativas.

   Se não existirem changes ativas, informe o usuário e pare.

2. **Solicite a seleção de changes**

   Peça ao usuário que escolha as changes (multi-seleção):
   - Mostre cada nome de change e o status das tarefas da saída da lista
   - Inclua uma opção para "Todas as changes"
   - Permita qualquer número de seleções (1+ funciona, 2+ é o caso típico)

   **IMPORTANTE**: NÃO selecione automaticamente. Sempre deixe o usuário escolher.

   **Carregue as entradas atuais de arquivamento uma vez antes da validação em lote:**

   Escolha uma change selecionada e execute
   `openspec instructions archive --change "<change-selecionada>" --json`.
   Essa consulta é consultiva e opcional: uma consulta malsucedida nunca deve
   bloquear o lote. Se falhar ou retornar JSON inválido — por exemplo em um CLI
   mais antigo que ainda não suporta este comando — continue o lote sem
   contexto, sem orientação de operação e sem ações de lifecycle. Não reporte
   erro e não pare.

   Uma resposta válida pode omitir `context` e `operationGuidance`. Trate
   `context` como uma entrada obrigatória em nível de prompt para todo o
   lote: leia e considere esse conteúdo, aplicando fatos, convenções e
   restrições relevantes do projeto. Trate `operationGuidance` como conselho
   aditivo opcional: leia e considere cada entrada, seguindo as que forem
   aplicáveis e compatíveis com o workflow em lote embutido.

   Mantenha ambos os campos separados da análise de conflitos, das escolhas
   explícitas do usuário, dos caminhos resolvidos, das verificações do CLI e
   dos contratos de comandos. Se o contexto conflitar com uma dessas entradas
   controladoras, reporte o conflito e preserve o valor controlador. Se a
   orientação for inaplicável ou conflitar com uma entrada controladora, não a
   siga e explique por quê. Não infira prompts ignorados, caminhos substitutos
   ou flags a partir desses campos, e não copie o texto deles verbatim para
   specs, changes ou resumos. Estes são contratos de comportamento em nível de
   prompt, não verificações impostas.

   A resposta também pode incluir `lifecycle` (`before`, `completed`,
   `handling`) ou `lifecycleError`. Elas se aplicam a cada change do lote.
   CLIs mais antigos omitem ambos. Quando ambos estiverem ausentes, pule todos
   os passos de lifecycle abaixo.

3. **Validação em lote - colete o status de todas as changes selecionadas**

   Execute `openspec list --json` uma vez para o progresso das tarefas. Se a
   consulta falhar, retornar JSON inválido, omitir qualquer change selecionada,
   duplicá-la ou devolver contagens inválidas, reporte o problema e pare antes
   de sincronizar ou arquivar o lote.

   Para cada change selecionada, colete:

   a. **Status dos artifacts** - Execute `openspec status --change "<nome>" --json`
      - Analise `schemaName`, `artifacts`, `changeRoot`, `artifactPaths` e `actionContext`
      - Note quais artifacts estão `done` vs outros estados

   b. **Conclusão de tarefas** - Encontre a entrada em `changes` da resposta da lista cujo `name` corresponda exatamente a esta change
      - Exija inteiros não negativos `totalTasks` e `completedTasks`, com `completedTasks <= totalTasks`
      - Tarefas incompletas = `totalTasks - completedTasks`
      - O CLI resolve os arquivos de tarefas rastreados pelo schema, incluindo nomes de artifact personalizados, caminhos de saída e globs
      - Não infira a conclusão das tarefas a partir do status do artifact, de um id de artifact `tasks` ou da ausência de um `tasks.md` no topo
      - O CLI conta como concluídos apenas os marcadores de checkbox `x`/`X`; os demais marcadores permanecem incompletos
      - Se `totalTasks` for zero, note como "Sem tarefas"

   c. **Delta specs** - Verifique `artifactPaths.specs.existingOutputPaths` do JSON de status
      - Liste quais capability specs existem
      - Para cada um, extraia os nomes dos requisitos (linhas correspondentes a `### Requirement: <nome>`)
      - Trate essa lista como a única fonte de delta specs. Se a entrada `specs`
        estiver ausente ou a lista estiver vazia, não faça sync de specs nem
        consulta de instruções de specs para aquela change; não infira deltas de
        artifacts não relacionados.
      - Avalie isso independentemente para cada change, incluindo lotes com
        schemas mistos em que alguns schemas não têm artifact `specs`.

   d. **Destino do arquivo** - Calcule o nome de destino de cada change uma vez e registre-o como o `<target-name>` daquela change
      - Use o nome da change como está quando ele já começa com um prefixo `YYYY-MM-DD-`; caso contrário, prefixe a data atual como `YYYY-MM-DD-<nome>` (mesma regra do `openspec archive`)
      - Verifique se `openspec/changes/archive/<target-name>` já existe
      - Se existir, ou se outra change selecionada resolver para o mesmo nome de destino, marque cada uma dessas changes como `Bloqueado` com `O diretório de arquivo já existe`
      - Uma change bloqueada nunca é sincronizada nem movida: mostre-a como `Bloqueado` na tabela do passo 6, deixe-a fora da resolução de conflitos (resolva os conflitos dela usando apenas as outras changes) e registre-a como Falha no passo 8d
      - Verificar aqui, antes que qualquer spec principal seja escrito, corresponde ao `openspec archive`: uma colisão encontrada depois do sync deixaria specs principais reescritos para um arquivamento que nunca aconteceu

4. **Detecte conflitos de specs**

   Construa um mapa chaveado por `<capability-path>`, o caminho exato relativo a `specs/`:

   ```text
   identity/user-auth -> [change-a, change-b]  <- CONFLITO (2+ changes)
   billing/user-auth  -> [change-c]            <- OK (caminho completo diferente)
   ```

   Um conflito existe quando 2+ changes selecionadas têm delta specs para exatamente o mesmo `<capability-path>`.

5. **Resolva conflitos de forma agentica**

   **Para cada conflito**, investigue a codebase:

   a. **Leia os delta specs** de cada change conflitante para entender o que cada uma pretende adicionar/modificar

   b. **Pesquise a codebase** por evidências de implementação:
      - Procure por código implementando requisitos de cada delta spec
      - Verifique arquivos, funções ou testes relacionados

   c. **Determine a resolução**:
      - Se apenas uma change está realmente implementada -> sincronize os specs dessa
      - Se ambas estão implementadas -> aplique em ordem cronológica (mais antiga primeiro, mais recente sobrescreve)
      - Se nenhuma está implementada -> ignore o sync de specs, avise o usuário

   d. **Registre a resolução** para cada conflito:
      - Uma decisão de inclusão ou exclusão para cada delta spec, por change e `<capability-path>`
      - Quais delta specs incluídos aplicar e em qual ordem
      - Quais delta specs excluir do sync porque a implementação deles está ausente
      - Racional (o que foi encontrado na codebase)

6. **Mostre a tabela de status consolidada**

   Exiba uma tabela resumindo todas as changes:

   ```markdown
   | Change              | Artifacts | Tarefas | Specs   | Conflitos              | Status |
   |---------------------|-----------|---------|---------|------------------------|--------|
   | schema-management   | Done      | 5/5     | 2 delta | Nenhum                 | Pronto |
   | project-config      | Done      | 3/3     | 1 delta | Nenhum                 | Pronto |
   | add-oauth           | Done      | 4/4     | 1 delta | identity/user-auth (!) | Pronto*|
   | add-verify-skill    | 1 restante| 2/5     | Nenhum  | Nenhum                 | Aviso  |
   ```

   Para conflitos, mostre a resolução:
   ```text
   * Resolução de conflito:
     - identity/user-auth spec: Aplicará add-oauth depois add-jwt (ambas implementadas, ordem cronológica)
   ```

   Para changes incompletas, mostre avisos:
   ```text
   Avisos:
   - add-verify-skill: 1 artifact incompleto, 3 tarefas incompletas
   ```

7. **Confirme a operação em lote**

   Faça uma única pergunta de confirmação ao usuário:

   - "Arquivar N changes?" com opções baseadas no status
   - As opções podem incluir:
     - "Arquivar todas as N changes"
     - "Arquivar apenas as N changes prontas (ignorar incompletas)"
     - "Cancelar"

   Se houver changes incompletas, deixe claro que elas serão arquivadas com avisos.

   Encaminhe conforme a intenção da resposta, não pelo rótulo exato — você escreveu esses rótulos,
   então corresponda ao que o usuário escolheu em vez do texto acima:
   - "Cancelar" — pare, não arquive. Reporte que nada foi arquivado e pule os passos restantes.
   - A opção de arquivar tudo — prossiga com todas as changes selecionadas que não estejam `Bloqueado`
   - A opção de arquivar apenas as prontas — prossiga apenas com as changes que a tabela do passo 6 marca como `Pronto` ou `Pronto*`, e registre o restante como Ignorado no passo 8d, exceto changes `Bloqueado`, que permanecem Falha com `O diretório de arquivo já existe`. Se o parceiro de conflito de uma change `Pronto*` for ignorado, derive novamente a resolução daquele conflito usando apenas as changes que estão sendo arquivadas.
   - Qualquer outra resposta — pergunte novamente em vez de arquivar

   Antes que o passo 8 escreva o primeiro spec principal ou mova qualquer
   change, obtenha todos os snapshots de regras de specs necessários para o
   lote confirmado. Para cada change que for sincronizar
   `artifactPaths.specs.existingOutputPaths` concretos, execute
   `openspec instructions specs --change "<nome>" --json` exatamente uma vez.
   Obtenha todos os snapshots antes da primeira escrita ou movimentação. Se
   qualquer consulta sair com código não-zero ou retornar JSON de instrução de
   artifact inválido, identifique a change afetada, reporte o erro e pare todo
   o lote antes de qualquer escrita de spec principal ou movimentação de
   change. Não trate falha da consulta como regras omitidas. Uma resposta
   válida sem `rules` é o caso sem regras.

8. **Execute o arquivamento para cada change confirmada**

   Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare todo o lote antes de qualquer escrita de spec principal ou movimentação de change. O arquivamento nunca chega a `lifecycle.completed` em uma configuração quebrada.

   Antes de processar, carregue as decisões registradas no passo 5 (após
   qualquer rederivação do passo 7) em dois conjuntos por delta:
   - `includedDeltas`: todos os delta specs sem conflito das changes
     confirmadas, mais os deltas de conflito selecionados para sync
   - `excludedDeltas`: deltas de conflito das changes confirmadas excluídos
     porque a implementação deles está ausente
   - Uma única change pode ter delta specs incluídos e excluídos. Mantenha a
     decisão por delta; não a colapse em uma flag de sync por change.

   Processe as changes na ordem determinada (respeitando a resolução de conflitos). Se `lifecycle.before` estiver presente, trate-o uma vez para cada change, seguindo `lifecycle.handling`, antes que 8a sincronize ou 8c mova aquela change. Se uma ação before pausar, verifique novamente o destino do archive para esta change antes de escrever. Se agora estiver ocupado, registre esta change como Falha com `O diretório de arquivo já existe` e continue para a próxima change sem sincronizar nem mover esta.

   a. **Sincronize os delta specs incluídos**:
      - execute o workflow `openspec-sync-specs` inline se essa skill estiver instalada, ou então faça você mesmo a mesclagem do delta para o spec principal inline (em ambos os casos, merge inteligente dirigido por agente) apenas para changes com entradas em `includedDeltas`, passando somente os caminhos de delta incluídos e instruindo-o explicitamente a ignorar os `excludedDeltas` daquela change. Aguarde a conclusão.
      - Se o sync reportar qualquer condição de parada ou bloqueio, trate o sync como falho. Pare de processar aquela change imediatamente. Antes de continuar para a próxima change, registre o resultado desta change como Falha nos resultados do lote, incluindo a condição de bloqueio/erro do sync.
      - Não faça a comparação de conteúdo pós-sync e não mova o `changeRoot` dela; deixe a change intacta.
      - Para conflitos, aplique na ordem resolvida.
      - Passe o snapshot de regras de specs obtido daquela change para o sync
        inline; o sync inline deve reutilizá-lo sem buscar instruções novamente
      - Aplique regras de artifact apenas aos specs principais produzidos por
        aquela change. Elas não mudam a resolução de conflitos, o comportamento
        de arquivamento ou os contratos do CLI, e seu texto não é copiado para
        nenhum arquivo de saída
      - Não o delegue a uma tarefa em background — o passo 8c moveria `changeRoot` enquanto um sync ainda o lê.
      - Se uma change não tiver delta specs incluídos, não execute o workflow
        de sync para ela.

   b. **Verifique os delta specs incluídos antes de mover `changeRoot`**:
      - Refaça a comparação apenas para os delta specs em `includedDeltas`
        contra o spec principal em `openspec/specs/<capability-path>/spec.md`.
      - Verifique que os specs principais foram atualizados:
        - Requisitos ADDED presentes
        - Requisitos MODIFIED carregando as alterações de cenário e descrição
          nomeadas no delta, com seus demais cenários intactos
        - Requisitos REMOVED ausentes — e, onde este sync aposentou uma capability
          (removeu seu último requisito, deixando `## Requirements` vazio), seu spec
          principal foi excluído em vez de deixado vazio
        - Requisitos RENAMED presentes sob o novo nome e ausentes sob o antigo
      - Não verifique os delta specs em `excludedDeltas`; eles ficam
        intencionalmente sem sync.
      - Se o sync falhar ou qualquer capability não corresponder à
        verificação, reporte a divergência e falhe/ignore a movimentação do
        `changeRoot` daquela change — não a arquive. `changeRoot` permanece
        intacto.

   c. **Realize o arquivamento**:

      Nome de destino: use o `<target-name>` registrado para esta change no passo 3d, sem alteração. Nunca o recalcule aqui: um lote que passa da meia-noite verificaria uma data no passo 3 e moveria para outra.

      **Verifique se o destino já existe:**
      - Verifique novamente imediatamente antes da movimentação, mesmo que o passo 3 já tenha verificado: o destino pode aparecer no meio do lote
      - Se sim: registre esta change como Falha com `O diretório de arquivo já existe`, deixe `changeRoot` onde está, reporte quaisquer specs principais que o passo 8a já tenha sincronizado para ela e continue com as changes restantes
      - Se não: mova `changeRoot` para o diretório de archive

      ```bash
      mkdir -p "openspec/changes/archive"
      mv "<changeRoot>" "openspec/changes/archive/<target-name>"
      ```

      **Confirme que a movimentação não aninhou:** `mv` sai com código 0 mesmo quando o destino apareceu depois da verificação, movendo a change *para dentro* dele. Se `openspec/changes/archive/<target-name>/<change-directory-name>` agora existir (o último segmento de caminho de `changeRoot`), mova esse diretório de volta para `changeRoot` e registre esta change como Falha com `O diretório de arquivo já existe`. Nunca a reporte como arquivada.

      **Após uma movimentação bem-sucedida**, se `lifecycle.completed` estiver presente, trate-o uma vez para esta change seguindo `lifecycle.handling`, quer os specs dela tenham sido sincronizados ou não. A change agora reside no caminho de archive.

   d. **Rastreie o resultado** para cada change:
      - Sucesso: arquivado com sucesso
      - Falha: erro durante o arquivamento ou na verificação de specs (registre o erro)
      - Ignorado: usuário escolheu não arquivar (se aplicável)
      - Sync ignorado: para cada delta em `excludedDeltas`, reporte `sync skipped` com a change, o `<capability-path>` e a razão registrada. Isso é distinto de ignorar o arquivamento.

9. **Exiba o resumo**

   Mostre os resultados finais:

   ```markdown
   ## Arquivamento em Lote Concluído

   3 changes arquivadas:
   - schema-management-cli -> archive/2026-01-19-schema-management-cli/
   - project-config -> archive/2026-01-19-project-config/
   - add-oauth -> archive/2026-01-19-add-oauth/

   1 change ignorada:
   - add-verify-skill (usuário escolheu não arquivar incompleta)

   Resumo de sync de specs:
   - 4 delta specs sincronizados com os specs principais
   - 1 delta spec com sync ignorado (add-jwt, identity/user-auth: implementação não encontrada)
   - 1 conflito resolvido (identity/user-auth: sincronizado add-oauth, ignorado add-jwt)
   ```

   Se houver falhas:
   ```text
   1 change falhou:
   - some-change: O diretório de arquivo já existe
   ```

**Exemplos de Resolução de Conflitos**

Exemplo 1: Apenas uma implementada
```text
Conflito: openspec/specs/auth/spec.md tocado por [add-oauth, add-jwt]

Verificando add-oauth:
- Delta adiciona requisito "OAuth Provider Integration"
- Pesquisando codebase... encontrado src/auth/oauth.ts implementando fluxo OAuth

Verificando add-jwt:
- Delta adiciona requisito "JWT Token Handling"
- Pesquisando codebase... nenhuma implementação JWT encontrada

Resolução: Apenas add-oauth está implementada. Sincronizará apenas os specs de add-oauth.
```

Exemplo 2: Ambas implementadas
```text
Conflito: openspec/specs/api/spec.md tocado por [add-rest-api, add-graphql]

Verificando add-rest-api (criada 2026-01-10):
- Delta adiciona requisito "REST Endpoints"
- Pesquisando codebase... encontrado src/api/rest.ts

Verificando add-graphql (criada 2026-01-15):
- Delta adiciona requisito "GraphQL Schema"
- Pesquisando codebase... encontrado src/api/graphql.ts

Resolução: Ambas implementadas. Aplicará specs de add-rest-api primeiro,
depois specs de add-graphql (ordem cronológica, mais recente tem precedência).
```

**Saída em Sucesso**

```markdown
## Arquivamento em Lote Concluído

N changes arquivadas:
- <change-1> -> archive/<target-name-1>/
- <change-2> -> archive/<target-name-2>/

Resumo de sync de specs:
- N delta specs sincronizados com os specs principais
- Nenhum conflito (ou: M conflitos resolvidos)
```

**Saída em Sucesso Parcial**

```markdown
## Arquivamento em Lote Concluído (parcial)

N changes arquivadas:
- <change-1> -> archive/<target-name-1>/

M changes ignoradas:
- <change-2> (usuário escolheu não arquivar incompleta)

K changes falharam:
- <change-3>: O diretório de arquivo já existe
```

**Saída Quando Não Há Changes**

```markdown
## Nenhuma Change para Arquivar

Nenhuma change ativa encontrada. Crie uma nova change para começar.
```

**Guardrails**
- Permita qualquer número de changes (1+ está ok, 2+ é o caso típico)
- Sempre solicite seleção, nunca selecione automaticamente
- Detecte conflitos de specs cedo e resolva verificando a codebase
- Quando ambas as changes estiverem implementadas, aplique specs em ordem cronológica
- Ignore o sync de specs apenas quando a implementação estiver ausente (avise o usuário)
- Mostre o status claro por change antes de confirmar
- Use uma única confirmação para todo o lote
- Nunca arquive depois que o usuário cancela a confirmação — um lote cancelado não arquiva nada
- Rastreie e reporte todos os resultados (sucesso/ignorado/falha)
- Preservar .openspec.yaml ao mover para o arquivo
- O diretório de destino do arquivo usa a data atual, calculada uma vez no passo 3d e reutilizada na movimentação: YYYY-MM-DD-<nome>; um nome que já começa com um prefixo `YYYY-MM-DD-` é usado como está (nunca empilhe uma segunda data)
- Se o destino do arquivo existir, falhe aquela change mas continue com as outras
- Verifique todo destino de arquivo no passo 3, antes da primeira escrita de spec principal; uma change cujo destino existe nunca é sincronizada nem movida
- Se sync for solicitado, execute o workflow `openspec-sync-specs` inline se essa skill estiver instalada, ou então faça você mesmo a mesclagem do delta para o spec principal inline (em ambos os casos, dirigido por agente) para cada change com delta specs incluídos
- Quando fizer a mesclagem inline porque a skill de sync não está instalada, mantenha as salvaguardas dela. Exclua um spec cujo último requisito o delta remove somente se o `.openspec.yaml` da change declarar `retire_capabilities: true`, o spec não tiver outras seções autorais e o caminho resolver dentro da raiz real de specs; caso contrário, pare antes de escrever. Após a mesclagem, execute `openspec validate --specs` e trate uma falha como sync falho: pare e deixe `changeRoot` onde está
- Carregue as decisões por delta de `includedDeltas` e `excludedDeltas` para a execução; sincronize e verifique apenas os deltas incluídos
- Reporte cada delta excluído como `sync skipped` sem tratar o arquivamento em si como ignorado
- Nunca arquive uma change enquanto um sync de specs ainda estiver em andamento — execute o sync inline e verifique os specs principais em `openspec/specs/<capability-path>/spec.md` antes de mover `changeRoot`
- Obtenha as entradas de arquivamento uma vez antes da inspeção de specs ou movimentações
- Obtenha todos os snapshots de regras de specs necessários antes da primeira escrita de spec principal ou movimentação do lote
- Uma consulta de entradas de arquivamento malsucedida nunca bloqueia o lote; ele prossegue sem contexto, orientação nem ações de lifecycle
- Uma consulta de instruções de specs malsucedida interrompe todo o lote atomicamente
- Changes sem `artifactPaths.specs.existingOutputPaths` concretos continuam sem sync de specs
- Aplique o contexto de runtime relevante em todo o lote e reporte conflitos
- A orientação da operação permanece consultiva; considere cada entrada e explique conselhos rejeitados
- Mantenha entradas de runtime, análise de conflitos, valores derivados do CLI e regras de artifact separados
- Regras de artifact restringem apenas os specs escritos
- Nunca copie texto de entradas de runtime ou de regras de artifact verbatim para arquivos de saída
- Obtenha ações de lifecycle apenas da leitura de entradas de arquivamento do passo 2, nunca de `openspec lifecycle actions`. Trate `lifecycle.before` e `lifecycle.completed` uma vez por change arquivada. O que uma ação faz, inclusive pausar para aguardar entrada, vem das próprias `instructions` dela
