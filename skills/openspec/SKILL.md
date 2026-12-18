---
name: openspec
description: O ponto de partida para qualquer tarefa do BR-OpenSpec. Use para qualquer edição em openspec/config.yaml, mesmo uma única regra. Use quando o usuário pedir trabalho de BR-OpenSpec sem nomear uma skill, não souber como fazer algo no BR-OpenSpec, perguntar onde uma change está ou o que fazer em seguida, ou pedir vários passos do BR-OpenSpec de uma vez. Use também quando o usuário disser "openspec" e nenhuma skill mais específica do BR-OpenSpec se encaixar.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  references: "4601debcce67"
---

O BR-OpenSpec ajuda pessoas e agentes de código a concordarem sobre o que o software deve fazer e mantém esse acordo fiel conforme o código muda. Cada change é planejada como uma atualização nos specs, revisada antes de o código ser escrito e mesclada neles depois de construída.

Use a referência ou skill de workflow que corresponde ao pedido.

**Como o BR-OpenSpec se encaixa**

- `openspec/specs/` diz como o sistema se comporta hoje.
- `openspec/changes/<nome>/` guarda uma change planejada: proposal, atualizações de specs, design e tasks.
- Uma change normalmente segue: explore (opcional), propose, apply, verify (opcional), code-review (opcional), archive. Arquivar atualiza os specs e move a change para `openspec/changes/archive/`.

**Verificação do projeto:** Ajuda geral, configuração e solução de problemas (`references/answers.md`) não exigem uma raiz de projeto. Para solicitações específicas do projeto, verifique a raiz antes de responder, decidir se o BR-OpenSpec se aplica ou escolher um workflow: execute `openspec list --json` e leia `root`. Leia o JSON mesmo se o comando sair com código diferente de zero.

Se `root` for um objeto, continue. `"root": null` significa que não está — não há diretório `openspec/` aqui, e uma escrita como `openspec new change` criaria um como efeito colateral. O comando também sai com código diferente de zero, e isso é essa resposta, não um CLI quebrado: leia o JSON em vez de tentar de novo ou contornar.

Sem raiz, o que acontece em seguida depende de como este workflow foi alcançado:

- **Selecionado automaticamente**: você escolheu este workflow sozinho, sem o usuário nomear o BR-OpenSpec, nomear esta skill ou invocar esta skill pelo nome. Pare de usar o BR-OpenSpec e responda à solicitação normalmente, como faria sem o BR-OpenSpec instalado. Não peça para configurar nada e não mencione a configuração do BR-OpenSpec.
- **Solicitação explícita do BR-OpenSpec**: o usuário nomeou o BR-OpenSpec, nomeou esta skill ou invocou esta skill pelo nome. Pare e pergunte como prosseguir: configurar este projeto (`openspec init`) ou continuar sem o BR-OpenSpec nesta solicitação. Aguarde a resposta.

Nos dois ramos, nunca crie a raiz como efeito colateral: não execute `openspec init` até o usuário pedir, não crie arquivos `openspec/` à mão e não deixe um comando criá-la.

**Leia a referência correspondente**

- Status ou próximos passos → `references/where-things-stand.md`
- Escrever ou editar orientações do projeto em `openspec/config.yaml` ou `config.yml` → `references/project-config.md`
- Ajuda geral, configuração, lifecycle actions ou solução de problemas → `references/answers.md`

**Escolha a skill**

Quando o usuário pedir trabalho, encontre a linha que corresponde, depois use essa skill e siga os passos dela.

| O usuário quer | Use |
|---|---|
| pensar sobre uma ideia ou problema antes de decidir o que construir | `openspec-explore` |
| descrever o que construir e obter o plano completo: proposal, specs, design, tasks | `openspec-propose` |
| iniciar uma change e escrever o plano um artifact por vez | `openspec-new-change` |
| escrever o próximo artifact de uma change | `openspec-continue-change` |
| escrever todos os artifacts restantes de uma change de uma vez | `openspec-ff-change` |
| revisar o plano de uma change existente | `openspec-update-change` |
| implementar as tarefas de uma change | `openspec-apply-change` |
| verificar o código contra uma change antes de arquivá-la | `openspec-verify-change` |
| revisar um diff, branch, PR ou arquivos antes do merge | `openspec-code-review` |
| atualizar os specs principais a partir de uma change mantendo a change aberta | `openspec-sync-specs` |
| finalizar uma change e arquivá-la | `openspec-archive-change` |
| arquivar várias changes concluídas de uma vez | `openspec-bulk-archive-change` |
| fazer uma primeira execução guiada pelo BR-OpenSpec | `openspec-onboard` |

- Se o pedido puder significar mais de uma linha, pergunte qual, nomeando as opções.
- Se a skill necessária não estiver disponível, pare nesse passo e diga ao usuário qual skill adicionar usando `openspec config profile` e depois `openspec update`. Não substitua por outro workflow a menos que o usuário peça explicitamente uma alternativa.

**Vários passos de uma vez**

Para pedidos com vários passos, como "implemente esta change e depois arquive-a", execute-os em ordem, uma skill por vez. Siga as instruções de cada skill e conclua-a antes de iniciar a próxima. Pare se uma skill precisar de entrada do usuário ou não estiver disponível, e explique o que falta. Se você já souber que uma skill posterior não está disponível, mencione isso antes de começar.
