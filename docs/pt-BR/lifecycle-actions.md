# Ações de Lifecycle

> Anexe verificações e hábitos repetíveis do agente ao fluxo de trabalho do BR-OpenSpec na sua equipe sem precisar criar um schema personalizado.

Uma ação de lifecycle é uma instrução declarada em `openspec/config.yaml` e vinculada a um hook do fluxo de trabalho — como criar uma mudança, aplicar tarefas ou arquivar. Quando uma skill executa essa etapa, a CLI retorna as ações correspondentes para que o assistente as ofereça ou execute em ordem.

As ações são instruções consultivas para o seu assistente de codificação — a CLI `openspec` em si nunca executa comandos de shell nem inicia agentes para hooks de lifecycle.

## Hooks nativos

Cada uma das três etapas de mudança tem um checkpoint `before` (antes) e um checkpoint `completed` (concluído):

| Hook | Etapa | Quando dispara | Entregue por |
| --- | --- | --- | --- |
| `change.create.before` | Create | Uma vez, antes de criar a pasta da nova mudança | `openspec instructions create --json` |
| `change.create.completed` | Create | Uma vez, logo após `openspec new change` ter sucesso e antes de gravar os artefatos de planejamento | `openspec instructions create --json` |
| `change.apply.before` | Apply | Uma vez, antes de implementar tarefas (ignorado se o Apply estiver bloqueado) | `openspec instructions apply --json` |
| `change.apply.completed` | Apply | Uma vez, após a conclusão das tarefas (ignorado se o Apply for pausado) | `openspec instructions apply --json` |
| `change.archive.before` | Archive | Uma vez, antes de arquivar a mudança (ignorado se cancelado ou houver conflito prévio) | `openspec instructions archive --json` |
| `change.archive.completed` | Archive | Uma vez, após mover a mudança para o arquivo morto | `openspec instructions archive --json` |

### Cobertura nos fluxos nativos

- **Hooks de Create** valem para os cinco caminhos de criação: `/openspec-new-change`, `/openspec-propose`, `/openspec-ff-change`, captura confirmada no `/openspec-explore` e `/openspec-onboard`. Retomar uma mudança existente não reexecuta ações de Create.
- **Hooks de Apply** rodam via `/openspec-apply-change`. Uma mudança já concluída executa apenas `change.apply.completed`.
- **Hooks de Archive** valem para `/openspec-archive-change` e por mudança no `/openspec-bulk-archive-change`. A conclusão ocorre após mover a mudança com sucesso, mesmo quando `--skip-specs` ou `skip_specs: true` pula a sincronização de specs.
- **Lista inicial da operação**: os fluxos leem as ações na chamada inicial da operação para que edições no meio do caminho não alterem a ordem dos checkpoints de forma imprevisível.

## Hooks personalizados

Além dos seis hooks nativos, você pode declarar hooks personalizados começando com `custom.` seguido por segmentos em kebab-case separados por ponto, como `custom.security-review.completed`.

As skills nativas não disparam hooks personalizados automaticamente; eles são pensados para skills próprias, scripts ou wrappers de CI que consultam:

```bash
openspec lifecycle actions --at custom.security-review.completed --json
```

## Modos de execução

Cada trigger define um modo:

- **`suggest`**: o assistente apresenta o título e a descrição da ação, então para e aguarda a sua resposta antes de executá-la ou prosseguir para ações seguintes e edições em arquivos.
- **`auto`**: o assistente segue as instruções da ação diretamente no checkpoint sem perguntar antes (as permissões normais de ferramentas continuam valendo).

## Configurando `lifecycle:` em `openspec/config.yaml`

Declare ações reutilizáveis em `lifecycle.actions` e vincule-as a hooks em `lifecycle.triggers`:

```yaml
# openspec/config.yaml
lifecycle:
  actions:
    start-issue:
      title: Vincular issue de acompanhamento
      description: Confirmar se esta mudança deve referenciar um ticket antes de redigir artefatos.
      instructions: |
        Pergunte a qual ticket ou issue esta mudança pertence, caso ainda não tenha sido informado.
        Registre o identificador na proposta ou em metadados x-issue do .openspec.yaml.
    check-requirements:
      title: Verificar requisitos vinculados antes da implementação
      description: Apontar requisitos ausentes ou conflitantes da issue vinculada.
      instructions: |
        Leia os artefatos de planejamento da mudança e qualquer issue vinculada.
        Se não houver issue vinculada, pule esta ação.
        Relate requisitos ausentes ou conflitantes e pergunte como prosseguir.
    release-notes:
      title: Redigir nota de release
      description: Resumir mudanças de comportamento visíveis ao usuário ao concluir o arquivamento.
      instructions: |
        Revise as delta specs arquivadas e escreva um resumo conciso das alterações
        visíveis ao usuário pronto para o CHANGELOG ou notas de release.
  triggers:
    - on: change.create.before
      action: start-issue
      mode: suggest
    - on: change.apply.before
      action: check-requirements
      mode: suggest
    - on: change.archive.completed
      action: release-notes
      mode: auto
```

### Regras e restrições

- **`actions`**: as chaves são IDs em kebab-case (por exemplo `check-requirements`). Toda ação exige `instructions` não vazio e aceita opcionalmente `title` (padrão: o ID da ação) e `description` não vazios.
- **`triggers`**: lista ordenada de entradas `{ on, action, mode }`. Ações acionadas no mesmo hook respeitam a ordem da lista de triggers.
- **Sem pares `(on, action)` duplicados**: a mesma ação não pode ser vinculada duas vezes ao mesmo hook (vincular uma ação a vários hooks distintos é permitido).
- **Chaves estritas**: chaves desconhecidas em qualquer nível (incluindo `policy` em triggers) invalidam todo o bloco `lifecycle:` para que erros nunca passem silenciosamente.

## Inspecionando e validando a configuração

Verifique quais ações estão configuradas sem acionar nenhum agente nem modificar arquivos:

```bash
openspec lifecycle actions
openspec lifecycle actions --at change.apply.before
openspec lifecycle actions --at change.apply.before --json
```

Valide `openspec/config.yaml` (incluindo `lifecycle:`) em verificações locais ou na CI:

```bash
openspec validate --all
```

- `openspec lifecycle actions` sai com código `1` quando `lifecycle:` é inválido ou `--at` recebe um nome de hook inválido.
- `openspec validate --all` relata os problemas em um item `config/lifecycle` com falha (`"type": "config"`, `"id": "lifecycle"` no `--json`) e sai com código `1`.
- `openspec instructions create`, `apply` e `archive` saem com `0` mesmo se `lifecycle:` estiver inválido, retornando `lifecycleError` no JSON (e o cabeçalho `### Erro na configuração de lifecycle` no modo texto, junto de `### Ações de lifecycle` quando válido) para manter o diagnóstico funcionando e impedir alterações automáticas até o ajuste.

## Usando ações de lifecycle com presets

Um projeto pode combinar ações vindas de [Presets](presets.md) com seu próprio `openspec/config.yaml`:

- Quando ambos configuram ações de lifecycle, as ações do preset aparecem antes das do projeto em `openspec lifecycle actions`.
- Os IDs de ação devem ser únicos entre cada preset vinculado e o `config.yaml` do projeto. Se ambos definirem o mesmo ID, o BR-OpenSpec para e aponta qual ID colidiu para que nenhum sobrescreva o outro silenciosamente.

## Veja também

- [Personalização](customization.md#ações-de-lifecycle-lifecycle) - Referência completa no `config.yaml`
- [Presets](presets.md) - Compartilhamento de schemas, regras, orientações e ações de lifecycle entre repositórios
- [Referência CLI: `openspec lifecycle actions`](cli.md#openspec-lifecycle-actions) - Flags, formato JSON e códigos de saída
