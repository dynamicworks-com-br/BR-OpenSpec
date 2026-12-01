# Respostas a perguntas comuns

Use isto quando o usuário perguntar como o BR-OpenSpec funciona ou como configurá-lo. Confira uma resposta na ajuda da própria CLI (`openspec <comando> --help`) antes de depender de uma flag.

## Onde as coisas ficam

- `openspec/specs/<capability>/spec.md`: como o sistema se comporta hoje, como requisitos com cenários.
- `openspec/changes/<nome>/`: uma change planejada. Normalmente `proposal.md`, `specs/` (as atualizações de spec), `design.md` (opcional) e `tasks.md`.
- `openspec/changes/archive/`: changes concluídas.
- `openspec/config.yaml`: o schema do projeto, linhas de `context` que todo agente lê e `rules` por artifact.

## Verificando o estado

- O que está em andamento: `openspec list`. Os specs: `openspec list --specs`.
- Onde uma change está: `openspec status --change "<nome>"`.
- Ler uma change ou um spec: `openspec show "<nome>"`.
- Verificar se os arquivos estão bem formados: `openspec validate "<nome>"`, ou `openspec validate --all`.
- Um painel de tudo: `openspec view`.

## Configurando

- Configurar um projeto ou adicionar um agente a ele: `openspec init`.
- Escolher quais skills ficam instaladas: `openspec config profile`, depois `openspec update` em cada projeto.
- Atualizar as skills após atualizar o BR-OpenSpec: `openspec update`.
- Ensinar algo sobre este projeto aos agentes: adicione uma linha curta em `context` no `openspec/config.yaml`. Edite o arquivo somente após o usuário aprovar a redação.
- Ver ou trocar o workflow de artifacts: `openspec schemas` lista os schemas e `openspec templates` mostra de onde vem o template de cada artifact.

### Configurar verificações e ações

Configure `lifecycle` no `openspec/config.yaml` do projeto. Defina cada ação sob `actions` com `instructions` e, opcionalmente, `title` e `description`. Sob `triggers`, adicione `on`, `action` (o ID da ação) e `mode`.

Escolha `on` conforme quando o usuário quer que a ação seja executada. Use `change.create.before` ou `change.create.completed` para criação, `change.apply.before` ou `change.apply.completed` para implementação e `change.archive.before` ou `change.archive.completed` para arquivamento. A criação termina antes do primeiro artifact de planejamento. Use `auto` para executar a ação automaticamente ou `suggest` para perguntar antes.

Preserve ações e triggers existentes. Confirme a configuração proposta com o usuário antes de editar. Valide com `openspec lifecycle actions`.

## Algo está errado

- Execute `openspec validate --all` e leia o que ele reporta.
- Para avisar os mantenedores, use `openspec feedback "<mensagem>"`, depois que o usuário aprovar a mensagem.
