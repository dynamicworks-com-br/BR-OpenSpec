---
name: openspec-archive-change
description: Arquiva uma change concluída do BR-OpenSpec no workflow experimental. Use quando o usuário quiser finalizar e arquivar uma change após a implementação estar completa. Use também quando o usuário disser "openspec archive" ou "opsx archive".
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
---

Arquiva uma change concluída no workflow experimental.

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

   Ao solicitar, mostre apenas as changes ativas (não arquivadas).
   Inclua o schema usado para cada change, se disponível.

   Sempre anuncie: "Usando change: <nome>" e como substituir (por exemplo, `openspec-archive-change <outra>`).

   **Carregue as entradas atuais de arquivamento antes das verificações de arquivamento existentes:**

   Após resolver a change selecionada, execute isto uma vez para o arquivamento:
   ```bash
   openspec instructions archive --change "<nome>" --json
   ```
   Essa consulta é consultiva e opcional: uma consulta malsucedida nunca deve
   bloquear o arquivamento. Se sair com código não-zero ou retornar JSON
   inválido — por exemplo em um CLI mais antigo que ainda não suporta este
   comando — continue o workflow de arquivamento sem contexto, sem orientação
   de operação e sem ações de lifecycle. Não reporte erro e não pare.

   Uma resposta bem-sucedida pode omitir qualquer campo opcional. Trate
   `context` como uma entrada obrigatória em nível de prompt: leia e considere
   esse conteúdo, aplicando fatos, convenções e restrições relevantes do
   projeto. Trate `operationGuidance` como conselho aditivo opcional: leia e
   considere cada entrada, seguindo as que forem aplicáveis e compatíveis com o
   workflow de arquivamento embutido.

   Mantenha ambos os campos separados dos passos embutidos, das escolhas
   explícitas do usuário, dos caminhos resolvidos, das verificações do CLI e
   dos contratos de comandos. Se o contexto conflitar com uma dessas entradas
   controladoras, reporte o conflito e preserve o valor controlador. Se a
   orientação for inaplicável ou conflitar com uma entrada controladora, não a
   siga e explique por quê. Não infira caminhos substitutos, prompts ignorados
   ou flags a partir desses campos, e não copie o texto deles verbatim para
   specs, artifacts da change ou resumos de arquivamento, a menos que o usuário
   peça separadamente por esse conteúdo. Estes são contratos de comportamento
   em nível de prompt, não verificações impostas.

   A resposta também pode incluir `lifecycle` (`before`, `completed`,
   `handling`) ou `lifecycleError`: ações de lifecycle do projeto para este
   arquivamento. CLIs mais antigos omitem ambos. Quando ambos estiverem
   ausentes, pule todos os passos de lifecycle abaixo.

2. **Verifique o status de conclusão dos artifacts**

   Execute `openspec status --change "<nome>" --json` para verificar a conclusão dos artifacts.

   Analise o JSON para entender:
   - `schemaName`: O workflow sendo usado
   - `changeRoot`, `artifactPaths` e `actionContext`: contexto de caminho e escopo
   - `artifacts`: Lista de artifacts com seu status (`done`, `skipped` ou outro)

   **Se algum artifact não estiver `done` nem `skipped`** (artifacts ignorados satisfazem o requisito - a change declara skip_specs):
   - Exiba um aviso listando os artifacts incompletos
   - Peça ao usuário que confirme se deseja prosseguir
   - Prossiga se o usuário confirmar

3. **Verifique o status de conclusão das tarefas**

   Execute `openspec list --json` e encontre a entrada em `changes` cujo
   `name` corresponda exatamente à change selecionada.
   Exija exatamente um match e inteiros não negativos `totalTasks` e
   `completedTasks`, com `completedTasks <= totalTasks`. O CLI resolve
   os arquivos de tarefas rastreados pelo schema, incluindo nomes de artifact
   personalizados, caminhos de saída e globs.
   Tarefas incompletas = `totalTasks - completedTasks`.

   Não infira a conclusão das tarefas a partir do status do artifact nem da ausência de um
   `tasks.md` no topo. Se a consulta falhar, retornar JSON inválido, omitir ou
   duplicar a change selecionada, ou devolver contagens inválidas, reporte o problema
   e pare antes de sincronizar ou arquivar.
   O CLI conta como concluídos apenas os marcadores de checkbox `x`/`X`;
   outros marcadores, inclusive os não familiares, permanecem incompletos.

   **Se tarefas incompletas forem encontradas:**
   - Exiba um aviso mostrando a quantidade de tarefas incompletas
   - Peça ao usuário que confirme se deseja prosseguir
   - Prossiga se o usuário confirmar

   **Se `totalTasks` for zero:** Prossiga sem aviso relacionado a tarefas.

4. **Avalie o estado de sincronização dos delta specs**

   Se `lifecycleError` estiver presente: reporte seus `issues` e `fix`, e pare antes de sincronizar specs ou mover a change. O arquivamento nunca chega a `lifecycle.completed` em uma configuração quebrada.

   **Verifique primeiro o destino do archive:** Registre o nome de destino como `<target-name>`: use o nome da change como está quando ele já começa com um prefixo `YYYY-MM-DD-`; caso contrário, prefixe a data atual como `YYYY-MM-DD-<nome>`. Nunca empilhe uma segunda data (mesma regra do `openspec archive`).

   Se `openspec/changes/archive/<target-name>` já existir, pare antes de escrever qualquer spec principal. Reporte a colisão, nomeie quaisquer specs principais que esta execução já tenha sincronizado, deixe `changeRoot` onde está e sugira renomear o arquivo existente ou esta change.

   Use `artifactPaths.specs.existingOutputPaths` do JSON de status como a única
   fonte de delta specs. Se a entrada `specs` estiver ausente ou
   `existingOutputPaths` estiver vazia, pule o sync e continue na reverificação
   do destino do archive abaixo. As ações de before continuam valendo. Não
   infira delta specs de outros artifacts.

   **Se delta specs existirem:**
   - Compare cada delta spec com seu spec principal correspondente em `openspec/specs/<capability-path>/spec.md`
   - Um spec principal ausente **não** está automaticamente "já sincronizado". Para uma capability nova, o spec principal é uma *saída* do sync, não uma entrada:
     - Se o delta tiver requirements MODIFIED ou RENAMED, reporte que só requirements ADDED podem criar um spec principal novo e marque essa capability como bloqueada para sync. Nunca invente um requirement que não tem versão atual.
     - Caso contrário, se o delta tiver apenas requirements REMOVED e o `.openspec.yaml` da change declarar `retire_capabilities: true`, a capability já está aposentada: conte-a como já sincronizada, avise que não há mais nada para remover e não recrie o spec principal. Aplique esta regra agora e também ao verificar um sync concluído.
     - Caso contrário, se o delta não tiver requirements ADDED, reporte que nenhum sync é possível e marque essa capability como bloqueada para sync. Para um delta só de REMOVED, avise que não há spec principal de onde remover e deixe a árvore de specs principais inalterada. `openspec archive` recusa o caso REMOVED-only sem marcador com `Spec must have at least one requirement`.
     - Caso contrário, conte a capability como precisando de sync e nomeie-a no resumo (`<capability-path>: new main spec will be created`). Se o delta também tiver requirements REMOVED, avise que eles serão ignorados porque não há spec principal de onde remover. O sync cria o spec principal apenas a partir dos requirements ADDED do delta, exatamente como `openspec archive` faz.
   - Determine quais alterações seriam aplicadas (adições, modificações, remoções, renomeações)
   - Continue avaliando as capabilities restantes mesmo quando uma estiver bloqueada para sync. Mostre um resumo combinado antes de solicitar.

   **Opções de prompt:**
   - Se alguma capability estiver bloqueada para sync: explique por quê e ofereça apenas "Arquivar sem sincronizar", "Cancelar"
   - Caso contrário, se alterações forem necessárias: "Sincronizar agora (recomendado)", "Arquivar sem sincronizar", "Cancelar"
   - Caso contrário, se já estiver sincronizado: "Arquivar agora", "Sincronizar mesmo assim", "Cancelar"

   Encaminhe conforme a resposta:
   - "Cancelar" — pare, não arquive
   - "Arquivar sem sincronizar" ou "Arquivar agora" — pule o sync e continue pelas verificações abaixo
   - "Sincronizar agora" ou "Sincronizar mesmo assim" — selecione o sync e continue pelas verificações abaixo. Não inicie nenhum sync enquanto uma capability estiver bloqueada para sync; explique o bloqueio e repita as opções disponíveis.
   - Qualquer outra resposta — pergunte novamente em vez de arquivar

   Após uma pausa, reutilize as entradas de arquivamento do passo 1 sem buscá-las novamente. Verifique o destino do archive novamente agora. Se `openspec/changes/archive/<target-name>` existir, pare antes de escrever qualquer spec principal, deixe `changeRoot` onde está e sugira renomear o arquivo existente ou esta change.

   **Somente se o sync tiver sido selecionado**, execute
   `openspec instructions specs --change "<nome>" --json` uma vez. Exija código de
   saída zero e JSON de instrução de artifact válido. Se a consulta falhar ou
   retornar JSON inválido, reporte o erro e pare antes de escrever qualquer spec
   principal ou mover a change. Uma resposta válida com `rules` omitido é o
   caso sem regras. Aplique as `rules` retornadas apenas ao conteúdo e à forma
   dos specs principais produzidos por esta mesclagem; não as use como
   orientação de arquivamento, não mude o comportamento do CLI nem copie o
   texto das regras para qualquer arquivo de saída.

   Se `lifecycle.before` estiver presente, trate-o uma vez seguindo `lifecycle.handling`, quer você esteja sincronizando ou não. Se uma ação pausar, verifique novamente o destino do archive antes de escrever.

   Se o sync não tiver sido selecionado, pule o sync e sua verificação e prossiga para o passo 5.

   Em seguida, execute o workflow `openspec-sync-specs` inline se essa skill estiver instalada, ou então faça você mesmo a mesclagem do delta para o spec principal inline (em ambos os casos, merge inteligente dirigido por agente) para a change '<nome>', passando a análise de delta spec e o snapshot de regras de specs obtido acima, e aguarde a conclusão. O sync inline deve reutilizar esse snapshot sem buscar as instruções de `specs` novamente. Não o delegue a uma tarefa em background — o passo 5 moveria `changeRoot` enquanto um sync ainda o lê, deixando a change arquivada e os specs principais nunca atualizados. Se o seu agente só conseguir executá-lo por delegação, delegue de forma síncrona e aguarde o resultado.

   Se o sync reportar qualquer condição de parada ou bloqueio, trate o sync como falho.
   Pare o arquivamento imediatamente. Não faça a comparação de conteúdo pós-sync e não mova o `changeRoot`.
   Nada foi movido, então o usuário pode corrigir a condição de bloqueio ou reexecutar o sync.

   Depois que o sync escrever cada spec principal, verifique a estrutura contra o contrato canônico de sync:
   - Um spec principal novo começa com um título `# <capability> Specification`. Um spec principal existente mantém o título exatamente como está.
   - Preserve seções `## Purpose` existentes completamente intocadas para specs principais já estabelecidos.
   - Para um spec principal novo, copie o `## Purpose` do delta verbatim. Avise somente se o texto do purpose for mais curto do que a validação padrão espera. Não regenere nem reescreva um purpose já escrito. Se não houver um `## Purpose` utilizável, use o comportamento e o aviso de placeholder de Purpose já existentes (`A definir` / `TBD`).
   - Verifique que nenhum cabeçalho de seção no estilo delta (`## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements`, `## RENAMED Requirements`) permaneça no spec principal, seguindo estritamente as regras de formatação do workflow de sync.
   - Os blocos de requirement que o sync escreveu ou alterou usam cabeçalhos `### Requirement:`, e seus cenários usam cabeçalhos `#### Scenario:`, sob a seção `## Requirements` do spec. Deixe exatamente como está o conteúdo que o delta não menciona.

   Em seguida, refaça a comparação do topo deste passo, incluindo o caso de spec ausente explicitamente aposentado, contra cada capability que tem um delta spec em `artifactPaths.specs.existingOutputPaths` — não apenas as que o sync reporta ter tocado. Um sync bem-sucedido não deixa nada para aplicar, então cada capability deve agora constar como já sincronizada:
   - Requisitos ADDED presentes
   - Requisitos MODIFIED carregando as alterações de cenário e descrição nomeadas no delta, com seus demais cenários intactos
   - Requisitos REMOVED ausentes — e, onde este sync aposentou uma capability (removeu seu último requisito, deixando `## Requirements` vazio), seu spec principal foi excluído em vez de deixado vazio.
   - Requisitos RENAMED presentes sob o novo nome e ausentes sob o antigo

   Se o sync falhar, ou qualquer capability não corresponder, reporte a divergência e pare — não arquive. Nada foi movido e `changeRoot` está intacto, então o usuário pode corrigir a inconsistência ou reexecutar o sync e iniciar o arquivamento novamente.

5. **Realize o arquivamento**

   Crie um diretório `archive` em `openspec/changes` se ele não existir:
   ```bash
   mkdir -p "openspec/changes/archive"
   ```

   Use o `<target-name>` registrado no passo 4, sem alterá-lo.

   **Verifique novamente imediatamente antes de mover:**
   - Se o destino agora existir: falhe com erro, deixe `changeRoot` onde está, reporte quaisquer specs principais que o passo 4 sincronizou e sugira renomear o arquivo existente ou esta change
   - Se não existir: mova `changeRoot` para o diretório de archive

   ```bash
   mv "<changeRoot>" "openspec/changes/archive/<target-name>"
   ```

   Após a movimentação, se `lifecycle.completed` estiver presente, trate-o uma vez seguindo `lifecycle.handling`, quer os specs tenham sido sincronizados ou não. A change agora reside no caminho de archive.

6. **Exiba o resumo**

   Mostre o resumo de conclusão do arquivamento incluindo:
   - Nome da change
   - Schema que foi usado
   - Local do arquivo
   - Se os specs foram sincronizados (se aplicável)
   - Observação sobre quaisquer avisos (artifacts/tarefas incompletos)

**Saída em Sucesso**

```markdown
## Arquivamento Concluído

**Change:** <nome-change>
**Schema:** <nome-schema>
**Arquivado em:** openspec/changes/archive/<target-name>/
**Specs:** <"✓ Sincronizados com os specs principais" somente se a verificação do passo 4 passou; caso contrário "Sem delta specs" ou "Sincronização ignorada">

<"Todos os artifacts completos. Todas as tarefas completas." — ou, se arquivado com avisos, liste-os em vez disso (ex.: "Arquivado com 2 tarefas incompletas")>
```

**Guardrails**
- Anuncie a change selecionada; solicite a seleção quando for ambígua
- Use o grafo de artifacts (openspec status --json) para verificação de conclusão
- Não bloqueie o arquivamento por avisos - apenas informe e confirme
- Preservar .openspec.yaml ao mover para o arquivo (ele move com o diretório)
- Mostre um resumo claro do que aconteceu
- Se sync for solicitado, execute o workflow `openspec-sync-specs` inline se essa skill estiver instalada, ou então faça você mesmo a mesclagem do delta para o spec principal inline (em ambos os casos, dirigido por agente)
- Quando fizer a mesclagem inline porque a skill de sync não está instalada, mantenha as salvaguardas dela. Exclua um spec cujo último requisito o delta remove somente se o `.openspec.yaml` da change declarar `retire_capabilities: true`, o spec não tiver outras seções autorais e o caminho resolver dentro da raiz real de specs; caso contrário, pare antes de escrever. Após a mesclagem, execute `openspec validate --specs` e trate uma falha como sync falho: pare e deixe `changeRoot` onde está
- Nunca arquive enquanto um sync de specs ainda estiver em andamento — execute o sync inline e verifique os specs principais antes de mover `changeRoot`
- Se delta specs existirem, sempre execute a avaliação de sync e mostre o resumo combinado antes de solicitar
- Aplique o contexto de runtime relevante e reporte conflitos; a orientação da operação permanece consultiva
- Considere cada entrada de orientação e explique qualquer conselho inaplicável ou conflitante
- Verificações do CLI, caminhos resolvidos, prompts e contratos de comandos existentes permanecem inalterados
- Regras de artifact restringem apenas os specs sendo escritos e nunca são orientação de operação
- Nunca copie contexto de runtime, orientação da operação ou texto de regras de artifact verbatim para arquivos de saída
- Obtenha ações de lifecycle apenas da leitura de entradas de arquivamento do passo 1, nunca de `openspec lifecycle actions`. O que uma ação faz, inclusive pausar para aguardar entrada, vem das próprias `instructions` dela
