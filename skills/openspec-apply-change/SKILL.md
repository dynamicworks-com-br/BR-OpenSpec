---
name: openspec-apply-change
description: Implementa tarefas de uma change do BR-OpenSpec. Use quando o usuário quiser iniciar a implementação, continuar a implementação ou trabalhar nas tarefas. Use também quando o usuário disser "openspec apply", "opsx apply" ou "openspec implement".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Implementa tarefas de uma change do BR-OpenSpec.

**Verificação do projeto:** Estes passos esperam um projeto que já usa o BR-OpenSpec. Antes do primeiro passo que escreve qualquer coisa (`new change`, `archive`, `sync specs` ou a autoria de um arquivo de artifact), confirme que o projeto tem uma raiz: execute `openspec list --json` e leia `root`. Leia o JSON mesmo se o comando sair com código diferente de zero.

Se `root` for um objeto, continue. `"root": null` significa que não está — não há diretório `openspec/` aqui, e uma escrita como `openspec new change` criaria um como efeito colateral. O comando também sai com código diferente de zero, e isso é essa resposta, não um CLI quebrado: leia o JSON em vez de tentar de novo ou contornar.

Sem raiz, o que acontece em seguida depende de como este workflow foi alcançado:

- **Selecionado automaticamente**: você escolheu este workflow sozinho, sem o usuário nomear o BR-OpenSpec, nomear esta skill ou invocar esta skill pelo nome. Pare de usar o BR-OpenSpec e responda à solicitação normalmente, como faria sem o BR-OpenSpec instalado. Não peça para configurar nada e não mencione a configuração do BR-OpenSpec.
- **Solicitação explícita do BR-OpenSpec**: o usuário nomeou o BR-OpenSpec, nomeou esta skill ou invocou esta skill pelo nome. Pare antes de escrever e pergunte como prosseguir: configurar este projeto (`openspec init`) ou continuar sem o BR-OpenSpec nesta solicitação. Aguarde a resposta.

Nos dois ramos, nunca crie a raiz como efeito colateral: não execute `openspec init` até o usuário pedir, não crie arquivos `openspec/` à mão e não deixe um comando criá-la.

**Entrada**: Opcionalmente especifique um nome de change (por exemplo, `openspec-apply-change add-auth`). Se omitido, verifique se pode ser inferido do contexto da conversa. Se vago ou ambíguo, você DEVE solicitar as changes disponíveis.

**Passos**

1. **Selecione a change**

   Se um nome for fornecido, use-o. Caso contrário:
   - Infira do contexto da conversa se o usuário mencionou uma change
   - Selecione automaticamente se existir apenas uma change ativa
   - Se ambíguo, execute `openspec list --json` para obter as changes disponíveis e peça ao usuário que selecione uma

   Sempre anuncie: "Usando change: <nome>" e como substituir (por exemplo, `openspec-apply-change <outra>`).

2. **Verifique o status para entender o schema**
   ```bash
   openspec status --change "<nome>" --json
   ```
   Analise o JSON para entender:
   - `schemaName`: O workflow sendo usado (por exemplo, "spec-driven")
   - `changeRoot` e `actionContext`: escopo de planejamento e restrições de edição
   - Qual artifact contém as tarefas (tipicamente "tasks" para spec-driven, verifique o status para outros)

3. **Obtenha as instruções de apply**

   ```bash
   openspec instructions apply --change "<nome>" --json
   ```

   Isso retorna:
   - `contextFiles`: artifact ID -> array de caminhos de arquivos concretos (varia por schema - pode ser proposal/specs/design/tasks ou spec/tests/implementation/docs)
   - Progresso (total, completo, restante)
   - Lista de tarefas com status, caminho de origem e linha de origem
   - Instrução dinâmica baseada no estado atual
   - `context` opcional: entrada de instrução de projeto obrigatória, lida da configuração atual
   - `operationGuidance` opcional: orientação consultiva atual para o apply
   - `missingArtifacts` (quando presente): ids de artifacts obrigatórios sem saída
   - `lifecycle` (`before`, `completed`, `handling`) ou `lifecycleError` opcionais: ações de lifecycle do projeto para esta execução. CLIs mais antigos omitem ambos. Quando ambos estiverem ausentes, pule todos os passos de lifecycle abaixo.

   **Trate os estados:**
   - Se `state: "blocked"`: exiba a mensagem e pause a implementação. Pule as ações de lifecycle.
     - Se `missingArtifacts` não estiver vazio: mostre os artifacts ausentes e o passo de recuperação do campo `instruction` do CLI.
     - Caso contrário, siga a instrução do CLI para criar ou reparar o arquivo de rastreamento configurado pelo schema a partir dos artifacts de planejamento existentes. Não assuma que outro artifact está pronto nem comece a implementação enquanto estiver bloqueado.
   - Se `state: "all_done"`: informe que todas as tarefas rastreadas estão concluídas e sugira revisão ou verificação, conforme couber, antes de arquivar. Pule `lifecycle.before`. Se `lifecycle.completed` estiver presente, leia cada caminho de `contextFiles` primeiro e depois trate-o seguindo `lifecycle.handling`. Se `lifecycleError` estiver presente, reporte-o e finalize.
   - Caso contrário: prossiga para a implementação

   Trate `context` como uma entrada obrigatória em nível de prompt. Leia e considere
   esse conteúdo, aplicando fatos, convenções e restrições relevantes do projeto
   durante a implementação. Trate `operationGuidance` como conselho aditivo
   opcional. Leia e considere cada entrada, seguindo as que forem aplicáveis e
   compatíveis com o workflow embutido.

   Mantenha ambos os campos separados do estado retornado pelo CLI, dos artifacts
   ausentes, das tarefas, do progresso, dos `contextFiles` e da `instruction`
   embutida. Eles não são evidência de conclusão de tarefas, não substituem a
   instrução embutida e não permitem ignorar um estado bloqueado. Se o contexto
   conflitar com a instrução embutida, com uma escolha explícita do usuário ou com
   um valor controlado pelo CLI, reporte o conflito e preserve o valor controlador.
   Se a orientação for inaplicável ou conflitar com essas entradas controladoras,
   não a siga e explique por quê. Estes são contratos de comportamento em nível de
   prompt, não verificações impostas.

4. **Leia os arquivos de contexto**

   Leia cada caminho de arquivo listado em `contextFiles` da saída das instruções de apply.
   Os arquivos dependem do schema sendo usado:
   - **spec-driven**: proposal, specs, design, tasks
   - Outros schemas: siga os contextFiles da saída do CLI

   Não copie `context` ou `operationGuidance` verbatim para arquivos de
   implementação ou artifacts de planejamento, a menos que o usuário peça
   separadamente por esse conteúdo.

   Quando pronto para implementar, uma vez por início ou retomada e antes de qualquer edição:
   - Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare antes de editar qualquer arquivo.
   - Se `lifecycle.before` estiver presente: trate-o seguindo `lifecycle.handling`.

5. **Mostre o progresso atual**

   Exiba:
   - Schema sendo usado
   - Progresso: "N/M tarefas concluídas"
   - Visão geral das tarefas restantes
   - Instrução dinâmica do CLI

6. **Implemente as tarefas (loop até concluir ou bloquear)**

   Para cada tarefa pendente:
   - Mostre qual tarefa está sendo trabalhada
   - Faça as alterações de código necessárias
   - Mantenha as alterações mínimas e focadas
   - Antes de editar, confirme que o checkbox no `sourcePath` e na `line` retornados ainda corresponde à descrição da tarefa; se não corresponder, execute de novo as instruções de apply e use a localização atualizada
   - Marque a tarefa como concluída no `sourcePath` e na `line` retornados: `- [ ]` → `- [x]`
   - Execute de novo as instruções de apply e confirme que a tarefa agora está concluída e que o progresso mudou
   - Continue para a próxima tarefa

   Ignore `lifecycle` e `lifecycleError` nessas reexecuções. As ações de lifecycle vêm apenas da leitura do Passo 3.

   **Pare se:**
   - A tarefa estiver incerta → peça esclarecimento
   - A implementação revelar um problema de design → sugira atualizar artifacts
   - Uma tarefa exigir trabalho além do que a spec e as tarefas descrevem, ou você se sentir tentado a descartar, reduzir, adiar ou aceitar exceções ao comportamento especificado para fazê-la caber → traga o escopo adicional à tona e pergunte; não o absorva silenciosamente
   - Encontrar erro ou bloqueio → reporte e aguarde orientação
   - O usuário interromper

7. **Ao concluir ou pausar, mostre o status**

   Exiba:
   - Tarefas concluídas nesta sessão
   - Progresso geral: "N/M tarefas concluídas"
   - Se tudo concluído (a última resposta de apply tiver `state: "all_done"` em schemas com rastreamento, ou a implementação tiver terminado sem pausar em schemas sem rastreamento de tarefas): informe a conclusão e sugira revisão ou verificação, conforme couber, antes de arquivar. Em seguida, se `lifecycle.completed` do Passo 3 estiver presente, trate-o uma vez seguindo `lifecycle.handling`. Se `lifecycleError` estiver presente, reporte-o e finalize.
   - Se pausado: explique o porquê e aguarde orientação. Não trate `lifecycle.completed`.

**Saída Durante a Implementação**

```
## Implementando: <nome-change> (schema: <nome-schema>)

Trabalhando na tarefa 3/7: <descrição da tarefa>
[...implementação acontecendo...]
✓ Tarefa concluída

Trabalhando na tarefa 4/7: <descrição da tarefa>
[...implementação acontecendo...]
✓ Tarefa concluída
```

**Saída ao Concluir**

```
## Implementação Concluída

**Change:** <nome-change>
**Schema:** <nome-schema>
**Progresso:** 7/7 tarefas concluídas ✓

### Concluídas Nesta Sessão
- [x] Tarefa 1
- [x] Tarefa 2
...

Todas as tarefas rastreadas estão concluídas. Revise ou verifique a change conforme couber
antes de arquivar. Revise o trabalho concluído e peça para arquivar esta change.
```

**Saída ao Pausar (Problema Encontrado)**

```
## Implementação Pausada

**Change:** <nome-change>
**Schema:** <nome-schema>
**Progresso:** 4/7 tarefas concluídas

### Problema Encontrado
<descrição do problema>

**Opções:**
1. <opção 1>
2. <opção 2>
3. Outra abordagem

O que você gostaria de fazer?
```

**Guardrails**
- Continue pelas tarefas até concluir ou bloquear
- Sempre leia os arquivos de contexto antes de começar (da saída das instruções de apply)
- Se a tarefa for ambígua, pause e pergunte antes de implementar
- Se a implementação revelar problemas, pause e sugira atualizar artifacts
- Mantenha as alterações de código mínimas e limitadas a cada tarefa
- Atualize a checkbox da tarefa imediatamente após concluir cada tarefa
- Pare em erros, bloqueios ou requisitos incertos - não adivinhe
- Quando uma tarefa exigir trabalho além do que a spec descreve, traga o escopo adicional à tona e pause - nunca reduza, adie ou simplifique silenciosamente o comportamento especificado
- Só marque uma tarefa `- [x]` quando o comportamento especificado estiver totalmente implementado, não quando ela estiver parcialmente feita ou adiada
- Use os contextFiles da saída do CLI, não assuma nomes de arquivos específicos
- Use o sourcePath e a line de cada tarefa para atualizar o checkbox exato
- Não use contexto ou orientação da operação como prova de que uma tarefa está concluída
- Aplique o contexto relevante do projeto; reporte conflitos com as entradas controladoras do workflow
- Considere cada entrada de orientação; explique qualquer conselho inaplicável ou conflitante
- Não copie contexto de runtime ou orientação da operação para arquivos de implementação ou artifacts de planejamento
- Preserve o comportamento de estado blocked/ready/all_done controlado pelo CLI e os critérios de conclusão
- Obtenha ações de lifecycle apenas da leitura do Passo 3, nunca de `openspec lifecycle actions`
- Trate `lifecycle.before` uma vez antes das edições e `lifecycle.completed` uma vez quando o Apply terminar de implementar (`state: "all_done"` em schemas com rastreamento, ou após terminar sem pausar em schemas sem rastreamento de tarefas), nunca quando bloqueado ou pausado
- O que uma ação faz, inclusive pausar para aguardar entrada, vem das próprias `instructions` dela

**Integração com Fluxo Fluido**

Esta skill suporta o modelo de "ações em uma change":

- **Pode ser invocada a qualquer momento**: Antes de todos os artifacts estarem prontos (se tasks existirem), após implementação parcial, intercalada com outras ações
- **Permite atualizações de artifacts**: Se a implementação revelar problemas de design, sugira atualizar artifacts - não está travada em fases, trabalhe de forma fluida
