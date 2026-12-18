/**
 * The router skill: the one place to start for anything BR-OpenSpec. It answers
 * questions about where things stand and how BR-OpenSpec works, hands a request
 * to the workflow skill that does it, and runs several of them in order. It
 * holds no workflow steps of its own. What it needs only sometimes lives in
 * its `references/` files.
 */
import type { SkillTemplate } from '../types.js';
import { PROJECT_CONFIG_REFERENCE } from './project-config.js';
import { ROUTER_PROJECT_ROOT_GUARD } from './project-root.js';

export const ROUTER_SKILL_NAME = 'openspec';

const WHERE_THINGS_STAND = `# Onde as coisas estão

Use isto quando o usuário perguntar onde as coisas estão ou o que fazer em seguida. Consulte antes de responder:

- \`openspec list --json\` lista as changes em andamento.
- \`openspec status --change "<nome>" --json\` mostra quais partes do plano de uma change existem e o que vem em seguida. \`openspec status --all --json\` faz isso para todas as changes.
- \`openspec show "<nome>"\` imprime uma change ou um spec.

Diga onde as coisas estão em uma ou duas frases, nomeie o próximo passo e a skill que o executa, e ofereça fazê-lo. Não comece até o usuário confirmar.
`;

const ANSWERS = `# Respostas a perguntas comuns

Confira uma resposta na ajuda da própria CLI (\`openspec <comando> --help\`) antes de depender de uma flag.

## Onde as coisas ficam

- \`openspec/specs/<capability>/spec.md\`: como o sistema se comporta hoje, como requisitos com cenários.
- \`openspec/changes/<nome>/\`: uma change planejada. Normalmente \`proposal.md\`, \`specs/\` (as atualizações de spec), \`design.md\` (opcional) e \`tasks.md\`.
- \`openspec/changes/archive/\`: changes concluídas.
- \`openspec/config.yaml\`: o schema do projeto, orientações de workflow e presets vinculados.

## Verificando o estado

- O que está em andamento: \`openspec list\`. Os specs: \`openspec list --specs\`.
- Onde uma change está: \`openspec status --change "<nome>"\`.
- Ler uma change ou um spec: \`openspec show "<nome>"\`.
- Verificar se os arquivos estão bem formados: \`openspec validate "<nome>"\`, ou \`openspec validate --all\`.
- Um painel de tudo: \`openspec view\`.

## Configurando

- Configurar um projeto ou adicionar um agente a ele: \`openspec init\`.
- Escolher quais skills ficam instaladas: \`openspec config profile\`, depois \`openspec update\` em cada projeto.
- Atualizar as skills após atualizar o BR-OpenSpec: \`openspec update\`.
- Ver ou trocar o workflow de artifacts: \`openspec schemas\` lista os schemas e \`openspec templates\` mostra de onde vem o template de cada artifact.
- Usar a mesma configuração em vários projetos: compartilhe-a como um preset.

### Configurar verificações e ações

Configure \`lifecycle\` no \`openspec/config.yaml\` do projeto. Defina cada ação sob \`actions\` com \`instructions\` e, opcionalmente, \`title\` e \`description\`. Sob \`triggers\`, adicione \`on\`, \`action\` (o ID da ação) e \`mode\`.

Escolha \`on\` conforme quando o usuário quer que a ação seja executada. Use \`change.create.before\` ou \`change.create.completed\` para criação, \`change.apply.before\` ou \`change.apply.completed\` para implementação e \`change.archive.before\` ou \`change.archive.completed\` para arquivamento. A criação termina antes do primeiro artifact de planejamento. Use \`auto\` para executar a ação automaticamente ou \`suggest\` para perguntar antes.

Preserve ações e triggers existentes. Confirme a configuração proposta com o usuário antes de editar. Valide com \`openspec lifecycle actions\`.

## Algo está errado

- Execute \`openspec validate --all\` e leia o que ele reporta.
- Para avisar os mantenedores, use \`openspec feedback "<mensagem>"\`, depois que o usuário aprovar a mensagem.
`;

export function getRouterSkillTemplate(): SkillTemplate {
  return {
    name: ROUTER_SKILL_NAME,
    description:
      'O ponto de partida para qualquer tarefa do BR-OpenSpec. Use para qualquer edição em openspec/config.yaml, mesmo uma única regra. Use quando o usuário pedir trabalho de BR-OpenSpec sem nomear uma skill, não souber como fazer algo no BR-OpenSpec, perguntar onde uma change está ou o que fazer em seguida, ou pedir vários passos do BR-OpenSpec de uma vez. Use também quando o usuário disser "openspec" e nenhuma skill mais específica do BR-OpenSpec se encaixar.',
    instructions: `O BR-OpenSpec ajuda pessoas e agentes de código a concordarem sobre o que o software deve fazer e mantém esse acordo fiel conforme o código muda. Cada change é planejada como uma atualização nos specs, revisada antes de o código ser escrito e mesclada neles depois de construída.

Use a referência ou skill de workflow que corresponde ao pedido.

**Como o BR-OpenSpec se encaixa**

- \`openspec/specs/\` diz como o sistema se comporta hoje.
- \`openspec/changes/<nome>/\` guarda uma change planejada: proposal, atualizações de specs, design e tasks.
- Uma change normalmente segue: explore (opcional), propose, apply, verify (opcional), code-review (opcional), archive. Arquivar atualiza os specs e move a change para \`openspec/changes/archive/\`.

${ROUTER_PROJECT_ROOT_GUARD}

**Leia a referência correspondente**

- Status ou próximos passos → \`references/where-things-stand.md\`
- Escrever ou editar orientações do projeto em \`openspec/config.yaml\` ou \`config.yml\` → \`references/project-config.md\`
- Ajuda geral, configuração, lifecycle actions ou solução de problemas → \`references/answers.md\`

**Escolha a skill**

Quando o usuário pedir trabalho, encontre a linha que corresponde, depois use essa skill e siga os passos dela.

| O usuário quer | Use |
|---|---|
| pensar sobre uma ideia ou problema antes de decidir o que construir | \`/opsx:explore\` |
| descrever o que construir e obter o plano completo: proposal, specs, design, tasks | \`/opsx:propose\` |
| iniciar uma change e escrever o plano um artifact por vez | \`/opsx:new\` |
| escrever o próximo artifact de uma change | \`/opsx:continue\` |
| escrever todos os artifacts restantes de uma change de uma vez | \`/opsx:ff\` |
| revisar o plano de uma change existente | \`/opsx:update\` |
| implementar as tarefas de uma change | \`/opsx:apply\` |
| verificar o código contra uma change antes de arquivá-la | \`/opsx:verify\` |
| revisar um diff, branch, PR ou arquivos antes do merge | \`/opsx:code-review\` |
| atualizar os specs principais a partir de uma change mantendo a change aberta | \`/opsx:sync\` |
| finalizar uma change e arquivá-la | \`/opsx:archive\` |
| arquivar várias changes concluídas de uma vez | \`/opsx:bulk-archive\` |
| fazer uma primeira execução guiada pelo BR-OpenSpec | \`/opsx:onboard\` |

- Se o pedido puder significar mais de uma linha, pergunte qual, nomeando as opções.
- Se a skill necessária não estiver disponível, pare nesse passo e diga ao usuário qual skill adicionar usando \`openspec config profile\` e depois \`openspec update\`. Não substitua por outro workflow a menos que o usuário peça explicitamente uma alternativa.

**Vários passos de uma vez**

Para pedidos com vários passos, como "implemente esta change e depois arquive-a", execute-os em ordem, uma skill por vez. Siga as instruções de cada skill e conclua-a antes de iniciar a próxima. Pare se uma skill precisar de entrada do usuário ou não estiver disponível, e explique o que falta. Se você já souber que uma skill posterior não está disponível, mencione isso antes de começar.`,
    references: {
      'answers.md': ANSWERS,
      'project-config.md': PROJECT_CONFIG_REFERENCE,
      'where-things-stand.md': WHERE_THINGS_STAND,
    },
    license: 'MIT',
    compatibility: 'Requer openspec CLI.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}
