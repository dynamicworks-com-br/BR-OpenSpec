# Presets

> Use a mesma configuração do BR-OpenSpec em vários projetos: crie uma coleção de presets, vincule presets em um commit fixado e distribua atualizações entre repositórios.

Um preset é um arquivo YAML que guarda uma configuração reutilizável do BR-OpenSpec: um schema, além de contexto, regras por artefato, orientações de operação e ações de lifecycle opcionais. Você mantém os presets em um único lugar — uma **coleção de presets** — e os vincula a partir de cada projeto que os utiliza.

> [!IMPORTANT]
> Todos que trabalham no projeto precisam [atualizar o BR-OpenSpec](installation.md#atualizando) antes de vincular um preset, incluindo a CI. Versões antigas ignoram o campo `presets:` sem emitir aviso.

## Criar um preset

Se um projeto já possui a configuração que você quer compartilhar, extraia-a para um preset. Caso contrário, escreva um do zero.

### Usar a configuração do seu projeto

Execute dentro do projeto informando um nome para o preset e uma pasta para a coleção de presets:

```bash
openspec preset extract strict-tdd ../openspec-presets
```

O BR-OpenSpec faz três coisas:

- Move `rules`, `operations`, `lifecycle` e o schema padrão para o preset (movendo schemas de `openspec/schemas/` ou copiando da pasta global de schemas da sua máquina).
- Vincula o novo preset no `openspec/config.yaml` do projeto.
- Atualiza mudanças em andamento que usam o schema padrão para passarem a usar o preset.

O `context` específico do projeto e outros schemas permanecem no repositório.

### Escrever manualmente

**1. Crie uma coleção de presets.** É um repositório Git ou uma pasta local com arquivos de preset em `presets/`:

```text
openspec-presets/
├── presets/
│   └── strict-tdd.yaml
└── schemas/
    └── tdd/
        ├── schema.yaml
        └── templates/
            └── ...
```

A pasta `schemas/` só é necessária quando o preset usa um [schema personalizado](customization.md#schemas-personalizados) em vez de um schema embutido como `spec-driven`.

**2. Escreva o preset.** Use apenas os campos suportados em `presets/<nome>.yaml`:

```yaml
schema: spec-driven

rules:
  tasks:
    - Escreva um teste que falhe antes de cada tarefa de implementação
```

O nome do arquivo define o nome do preset (em kebab-case, sensível a maiúsculas/minúsculas). Todo preset precisa definir `schema` (`schema`, `context`, `rules`, `operations` e `lifecycle` são as únicas chaves aceitas).

## Vincular um preset

> [!WARNING]
> Leia o conteúdo do preset antes de vinculá-lo. Seu assistente segue as instruções dele e executa ações de lifecycle em modo `auto` sem perguntar antes.

Execute no projeto informando um ou mais nomes de preset e a URL do repositório Git da coleção de presets:

```bash
openspec preset add strict-tdd https://github.com/acme/openspec-presets
```

Isso grava o vínculo em `openspec/config.yaml` fixado no commit mais recente do branch padrão do repositório:

```yaml
presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a7b5d4c0e9f8a1b2c3d4e5f6a7b8c9d0e
    use: [strict-tdd]
```

Faça commit de `openspec/config.yaml`. Todos que clonarem ou atualizarem o repositório receberão exatamente essa versão do preset.

### Testar um preset antes de compartilhar

Vincule a partir de uma pasta local durante o desenvolvimento ou testes:

```bash
openspec preset add strict-tdd ../openspec-presets
```

Edições no arquivo do preset passam a valer imediatamente no próximo comando. Caminhos relativos são salvos em relação à pasta `openspec/` (por exemplo `../../openspec-presets`); caminhos absolutos são mantidos como informados:

```yaml
presets:
  - path: ../../my-presets
    use: [experimental]
```

Quando a coleção de presets estiver publicada em um repositório Git, rode `openspec preset add` novamente com a URL do repositório para substituir o vínculo local por `repo` + `sha` compartilhável.

## Atualizar presets

Atualize o projeto para o commit mais recente dos repositórios de presets vinculados:

```bash
openspec preset update
```

O comando atualiza o `sha` em `openspec/config.yaml` e imprime um resumo em Markdown com o diff pronto para colocar na descrição de um pull request. Mudanças em andamento passam a usar a nova versão automaticamente após o pull.

Se alguém adicionou um novo preset a um repositório já vinculado, rode `openspec preset update` antes de rodar `openspec preset add <novo-preset> <repo>`, pois o `add` busca no commit atualmente fixado em `config.yaml`.

> [!NOTE]
> Presets vinculados via `path:` local permanecem inalterados no `openspec preset update`, e o `openspec update` (que atualiza skills de workflow) nunca altera `presets:`.

## Obter presets em outra máquina

O BR-OpenSpec baixa sob demanda presets vinculados a repositórios Git usando `git`, gravando-os em um cache local:

- **macOS / Linux**: `~/.local/share/openspec/presets/` (ou `$XDG_DATA_HOME/openspec/presets/`)
- **Windows**: `%LOCALAPPDATA%\openspec\presets\` (ou `$XDG_DATA_HOME/openspec/presets/`)

Depois que colegas puxarem `openspec/config.yaml`, o próximo comando do BR-OpenSpec baixa os commits fixados:

- **Repositórios privados**: usa suas credenciais Git configuradas na máquina.
- **CI**: garanta acesso de leitura à coleção de presets privada para o job (por exemplo com deploy key).
- **Agentes em sandbox**: se o agente não tiver acesso à rede, execute `openspec list` uma vez no seu terminal para baixar o cache dos commits localmente.
- **Ambientes sem internet**: clone a coleção de presets localmente e vincule por `path:`.

## Escolher um preset para uma mudança

Novas mudanças usam o primeiro preset vinculado por padrão:

```bash
openspec new change add-login
```

Para escolher outro preset vinculado:

```bash
openspec new change add-login --preset lightweight-tdd
```

Para não usar nenhum preset em uma mudança e usar um schema diretamente:

```bash
openspec new change add-login --schema spec-driven
```

A mudança mantém seu `preset:` em `.openspec.yaml` até ser arquivada. Para ver qual preset uma mudança utiliza:

```bash
openspec status --change add-login
```

```text
Mudança: add-login
Esquema: spec-driven
Preset: strict-tdd
```

Não desvincule um preset enquanto existir uma mudança ativa utilizando-o; comandos para essa mudança param até que o preset seja vinculado novamente.

## Combinar um preset com as configurações do projeto

Uma mudança combina a configuração do preset com o `openspec/config.yaml` do projeto:

| Configuração | O que a mudança recebe |
| --- | --- |
| `schema` | O schema do preset |
| `context` | O `context` do preset, seguido pelo `context` do projeto |
| `rules` | As `rules` do preset, seguidas pelas `rules` do projeto |
| `operations` | As orientações de `operations` do preset, seguidas pelas do projeto |
| `lifecycle` | As ações de lifecycle do preset, seguidas pelas do projeto |

Uma mudança criada com `--schema` (sem preset) usa apenas as configurações do `config.yaml` do projeto.

Dê IDs distintos em kebab-case às ações de lifecycle dos presets (por exemplo `acme-run-tests`). Se um preset e o projeto definirem uma ação com o mesmo ID, os comandos param informando o conflito; inspecione todas as ações configuradas com `openspec lifecycle actions`.

## Adotar presets entre vários repositórios

### Decidir o que vai no preset

Separe o processo compartilhado dos fatos específicos de cada repositório:

- **No preset**: schema, regras compartilhadas por artefato, orientações de operação e ações de lifecycle padrão da equipe.
- **No `openspec/config.yaml` de cada repo**: `context` específico do repositório (stack, convenções locais) e regras exclusivas daquele projeto.

### Criar um preset por estilo de fluxo

Cada mudança usa um preset. Se a equipe planeja funcionalidades e correções de formas diferentes, mantenha múltiplos presets na mesma coleção e vincule ambos para que cada repositório acompanhe apenas um commit:

```yaml
presets:
  - repo: https://github.com/acme/openspec-presets
    sha: 3f9c2e1a7b5d4c0e9f8a1b2c3d4e5f6a7b8c9d0e
    use: [strict-tdd, lightweight-tdd]
```

Coloque o preset mais usado primeiro para que `openspec new change <nome>` o selecione automaticamente.

### Atualizar com segurança entre repositórios

Cada repositório permanece no `sha` gravado até ser atualizado via `openspec preset update`. Não renomeie nem exclua um preset ainda vinculado em repositórios: o `openspec preset update` interrompe com erro claro e deixa `openspec/config.yaml` intacto.

## Parar de usar presets

1. **Preserve o schema.** Se alguma mudança ativa usar um schema da coleção de presets, copie a pasta desse schema para `openspec/schemas/` no seu projeto.
2. **Converta as mudanças ativas.** No `.openspec.yaml` de cada mudança em andamento, troque `preset:` por `schema:`:

```yaml
schema: spec-driven
```

3. **Remova o vínculo.** Exclua `presets:` de `openspec/config.yaml`, copiando para o arquivo quaisquer entradas de `rules`, `operations`, `context` ou `lifecycle` que desejar manter no projeto.

## Veja também

- [Referência CLI: `openspec preset`](cli.md#comandos-de-preset) - Referência completa de `add`, `update` e `extract`
- [Personalização](customization.md#presets-presets) - Campos do `config.yaml` e precedência de schemas
- [Ações de Lifecycle](lifecycle-actions.md) - Checkpoints e hooks que podem ser empacotados em presets
