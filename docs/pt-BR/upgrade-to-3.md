# Upgrade para o 3.0

> O que muda no BR-OpenSpec 3.0 (sincronizado com o OpenSpec 2.x) e como migrar seu projeto com segurança.

Para atualizar da versão 2.x, atualize a CLI e execute `openspec update` em cada projeto. O BR-OpenSpec atualiza suas skills embutidas e remove os arquivos de comando gerados anteriormente. Arquivos de comando que você editou são preservados.

> [!WARNING]
> O `update` substitui por inteiro cada pasta de skill embutida em `.agents/skills/` e não mantém cópia de backup. Qualquer edição feita dentro dela — e qualquer arquivo adicionado ali — é removido sem aviso. Salve antes: [Skills personalizadas](#skills-personalizadas). Use `openspec update --dry-run` para ver o que vai mudar.

## O que muda

| | 2.x | 3.0 |
|---|---|---|
| Onde ficam as skills | Uma cópia na pasta de cada ferramenta | Global por padrão (`~/.agents/skills/`), ou uma cópia compartilhada no projeto em `.agents/skills/` com links para as ferramentas que precisam |
| Arquivos de comando (`/opsx:propose`) | Instalados ao lado das skills | Removidos. Use as skills, que executam o mesmo trabalho |
| Configuração `delivery` | `skills`, `commands` ou `both` | Aposentada: tudo é instalado como skills |
| Amazon Q Developer | Prompts e skills | Aposentado: não carrega skills. O `update` remove os arquivos do BR-OpenSpec; use o Kiro |
| Skill roteadora | Não existia | `/openspec` direciona pedidos em linguagem natural para o workflow certo (incluindo `code-review`) |
| Binário standalone | Exigia Node.js | Executável único via `install.sh` / `install.ps1` ou `openspec install` (sem Node.js); instalações via npm passam a exigir Node.js 22.20.0+ |
| Ações de lifecycle | Não existia | Checkpoints declarativos em `lifecycle:` no `openspec/config.yaml` para Create, Apply e Archive |

Veja [Ferramentas Suportadas](supported-tools.md#onde-ficam-as-skills) para o novo layout e quais ferramentas recebem links.

## Atualizando um projeto

Faça commit do seu trabalho antes, para poder voltar atrás se precisar. Esse commit também é a única cópia de qualquer edição feita dentro de uma skill em `.agents/skills/`. O `git stash` não consegue guardar o upgrade em si, porque o Git não faz stash de uma pasta que virou link simbólico.

**1. Atualize a CLI** da mesma forma como você a instalou ([Atualizando](installation.md#atualizando)).

**2. Rode `update` em cada projeto.** No terminal:

```bash
openspec update
```

Em um terminal interativo, o `openspec update` pergunta onde manter as skills do projeto:

```text
Onde o BR-OpenSpec deve manter as skills deste projeto?

❯ Manter neste projeto   Mantém as skills neste repositório.
  Mudar para global      Instala as skills globalmente, para todos os projetos desta máquina.
```

- **Manter neste projeto**: aperte Enter para manter as skills em `.agents/skills/` e gravar `skillsScope: project` em `openspec/config.yaml`. Faça commit do `openspec/config.yaml` para que colegas de equipe não recebam a pergunta novamente. Escolha esta opção se você usa o Copilot coding agent (nuvem) do GitHub. Você pode mudar depois com `openspec init --scope global`.
- **Mudar para global**: instala as skills uma vez na sua máquina (`~/.agents/skills/` e pastas globais vinculadas) e remove as cópias do repositório. Faça commit das remoções; cada colega puxa o código, roda `openspec update` e confirma quando a CLI oferecer instalar as skills na máquina dele.

Nada muda até você escolher. Em CI ou em execuções por agentes não há pergunta: o `update` apenas atualiza as skills onde elas estão.

**3. Faça commit do resultado.**

Rodar `update` novamente não altera nada.

> [!NOTE]
> As skills globais usam os mesmos nomes `openspec-*` em `~/.agents/skills/` que o OpenSpec original, e as duas CLIs disputam o mesmo comando `openspec`. Por isso, as duas CLIs não coexistem globalmente na mesma máquina.

## Se um script configura seus repositórios

Na 2.x, `openspec init --tools claude` gravava as skills dentro do repositório. Na 3.0 ele as instala globalmente quando todas as ferramentas escolhidas suportam escopo global. Para mantê-las no repositório do projeto, adicione `--scope project`:

```bash
openspec init --scope project --tools claude
```

## O que o update faz

- **Skills do projeto**: o instalador grava em `.agents/skills/` e posiciona cada skill onde as ferramentas escolhidas conseguem lê-la. No Windows usa cópias.
- **Cópias antigas de skills**: as cópias que versões anteriores gravaram na pasta própria de cada ferramenta são removidas.
- **Arquivos de comando**: os arquivos de comando gerados por versões anteriores são removidos.
- **Comandos antigos editados por você**: o `update` os preserva e lista para revisão.
- **Skills instaladas pelo BR-OpenSpec**: atualizadas no local, como em qualquer update da 2.x. Qualquer edição dentro delas é substituída.
- **Links**: nunca são seguidos para fora do projeto.
- **Skills globais**: atualizadas apenas se o projeto usa skills globais.
- **Outras mudanças fora do projeto**: o `update` pode atualizar sua configuração global e a lista de projetos conhecidos. Prompts antigos do BR-OpenSpec em `~/.codex/prompts/` só são removidos com `--force` ou com a sua confirmação.

## Comandos antigos e suas skills

Cada comando da 2.x tem uma skill com as mesmas instruções:

| Comando 2.x | Skill 3.0 |
|---|---|
| `/opsx:propose` | `openspec-propose` |
| `/opsx:explore` | `openspec-explore` |
| `/opsx:apply` | `openspec-apply-change` |
| `/opsx:update` | `openspec-update-change` |
| `/opsx:sync` | `openspec-sync-specs` |
| `/opsx:archive` | `openspec-archive-change` |
| `/opsx:new` | `openspec-new-change` |
| `/opsx:continue` | `openspec-continue-change` |
| `/opsx:ff` | `openspec-ff-change` |
| `/opsx:verify` | `openspec-verify-change` |
| `/opsx:code-review` | `openspec-code-review` |
| `/opsx:bulk-archive` | `openspec-bulk-archive-change` |
| `/opsx:onboard` | `openspec-onboard` |

Você também pode invocar a skill roteadora `/openspec` ou pedir o trabalho em português natural ("proponha uma mudança para adicionar dark mode"). Para invocar uma skill pelo nome, digite `/openspec-propose` no Claude Code e na maioria das ferramentas, ou `$openspec-propose` no Codex. Veja [Ferramentas Suportadas](supported-tools.md#matriz-de-suporte) para a grafia exata de cada ferramenta.

## Arquivos de comando que você editou

O `update` remove apenas arquivos de comando que correspondem ao que o BR-OpenSpec (ou o OpenSpec original) gerou. Se você alterou um arquivo, ele é mantido e listado:

```text
Mantido 1 arquivo de comando que não corresponde ao que o BR-OpenSpec gerou (provavelmente editado):
  .claude/commands/opsx/apply.md
Mova o que valer a pena manter para a skill e depois exclua manualmente.
```

Sua ferramenta pode continuar exibindo um arquivo mantido como comando. Exclua-o assim que mover o que quiser preservar.

Projetos configurados antes da 1.0 têm arquivos mais antigos, como `.claude/commands/openspec/`. Quando estão intocados em relação a uma release anterior, o `update` os remove sem perguntar. Caso contrário, pergunta antes, e uma execução não interativa os deixa intactos. Com `--force`, são removidos sem perguntar, editados ou não — faça backup antes.

## Skills personalizadas

Salve edições em skills embutidas antes de atualizar, junto com qualquer arquivo que você tenha adicionado dentro da pasta de uma skill embutida. O BR-OpenSpec substitui cada uma dessas pastas pelas instruções da versão instalada da CLI.

Para manter uma personalização entre atualizações, coloque-a onde o `update` não escreve:

- **Instruções do projeto**: `context`, `rules`, `operations` e `lifecycle` em `openspec/config.yaml` entregam suas instruções ao agente sem editar nenhuma skill ([Personalização](customization.md)).
- **Uma skill própria**: crie uma skill com nome diferente das embutidas, como `.agents/skills/team-propose/`. O `update` nunca toca nela.

## Configurar o Windows para links versionados

Os links são versionados no Git como qualquer arquivo. Colegas no Windows precisam de duas configurações para fazer checkout deles como links reais:

**1. Habilite links simbólicos no Git.** No terminal:

```bash
git config --global core.symlinks true
```

Ou clone com `git clone -c core.symlinks=true <url>`.

**2. Habilite o Modo de Desenvolvedor** nas configurações do Windows, para permitir a criação de links simbólicos.

Sem essas duas configurações, cada link aparece no checkout como um pequeno arquivo de texto. O `openspec update` o substitui por uma cópia comum da skill.

## Vincular uma ferramenta não vinculada automaticamente

A maioria das ferramentas lê `.agents/skills/` diretamente. Se a sua lê apenas a própria pasta, veja [Vincular outra ferramenta](supported-tools.md#vincular-outra-ferramenta) para o comando que a aponta para a cópia compartilhada.

## Equipes com versões mistas

Atualize a CLI de toda a equipe antes de migrar um repositório para skills globais. Versões anteriores só entendem skills no projeto. Se colegas rodarem releases diferentes sobre as mesmas skills instaladas, cada `update` restaura as instruções da versão daquela CLI.

## Skills que você já instalou globalmente

**Instalou as skills oficiais com `npx skills add`?** Mantenha essa instalação e rode `openspec update`. Ele atualiza os workflows embutidos para o seu perfil em português.

**Configurou skills globais manualmente?** Salve suas edições e mova skills personalizadas para nomes próprios. Remova eventuais links que você tenha criado do repositório para sua pasta home antes de migrar. Use `openspec init --scope global --tools <id>` para configurar os caminhos suportados pela ferramenta.

## Continuar na 2.x

Você não precisa atualizar agora. A 2.x continua funcionando normalmente. Fixe a versão no npm pelo terminal:

```bash
npm install -g @dynamicworks/br-openspec@2
```

Quando o `openspec update` oferecer atualizar a CLI, recuse. Para desligar a verificação, defina `OPENSPEC_NO_UPDATE_CHECK=1`.
