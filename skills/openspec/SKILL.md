---
name: openspec
description: O ponto de partida para qualquer tarefa do BR-OpenSpec. Use quando o usuário pedir trabalho de BR-OpenSpec sem nomear uma skill, não souber como fazer algo no BR-OpenSpec, perguntar onde uma change está ou o que fazer em seguida, ou pedir vários passos do BR-OpenSpec de uma vez. Use também quando o usuário disser "openspec" e nenhuma skill mais específica do BR-OpenSpec se encaixar.
allowed-tools: Read, Write, Edit, Glob, Grep, Bash(openspec:*), AskUserQuestion, Task
license: MIT
compatibility: Requer openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  references: "40d217a9f7d1"
---

O BR-OpenSpec ajuda pessoas e agentes de código a concordarem sobre o que o software deve fazer e mantém esse acordo fiel conforme o código muda. Cada change é planejada como uma atualização nos specs, revisada antes de o código ser escrito e mesclada neles depois de construída.

Você é o ponto de partida para qualquer tarefa do BR-OpenSpec neste projeto. Entenda o que o usuário precisa e faça uma de três coisas: responda à pergunta dele, encaminhe o pedido para a skill que executa a tarefa ou execute várias skills em ordem.

**Como o BR-OpenSpec se encaixa**

- `openspec/specs/` diz como o sistema se comporta hoje.
- `openspec/changes/<nome>/` guarda uma change planejada: proposal, atualizações de specs, design e tasks.
- Uma change normalmente segue: explore (opcional), propose, apply, verify (opcional), code-review (opcional), archive. Arquivar atualiza os specs e move a change para `openspec/changes/archive/`.

**Quando o usuário estiver em dúvida**

Se perguntar onde as coisas estão ou o que fazer em seguida, leia `references/where-things-stand.md` e siga-o.

Se perguntar como o BR-OpenSpec funciona ou como configurar algo, leia `references/answers.md` e responda a partir dele.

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

**Se este projeto não usa o BR-OpenSpec**

Se você escolheu esta skill sozinho e `openspec list --json` reportar `"root": null`, deixe o BR-OpenSpec de lado e responda à solicitação normalmente. Se o usuário pediu pelo BR-OpenSpec, ofereça configurá-lo com `openspec init`.
