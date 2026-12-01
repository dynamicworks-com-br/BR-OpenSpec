# Ferramentas Suportadas

Toda ferramenta da matriz executa os mesmos fluxos de trabalho do BR-OpenSpec, instalados apenas como **skills** (sem arquivos separados de slash command). Versões 2.x também gravavam arquivos de comando — veja [Upgrade para o 3.0](upgrade-to-3.md) para saber o que acontece com eles.

## Onde Ficam as Skills

Projetos novos usam **skills globais (por máquina)** por padrão quando todas as ferramentas escolhidas têm pasta global de skills (`~/.agents/skills/` mais a pasta global de cada ferramenta vinculada).

Com `--scope project`, o BR-OpenSpec grava uma única cópia compartilhada em `.agents/skills/` e cria links (ou cópias no Windows) de cada skill para as ferramentas que precisam de sua própria pasta.

Um projeto configurado com `--scope project` para Claude Code, Cursor e Codex:

```text
meu-projeto/
├── .agents/skills/
│   ├── .openspec-target           ferramentas configuradas aqui, uma por linha
│   ├── openspec/SKILL.md          skill roteadora /openspec (+ references/)
│   └── openspec-propose/SKILL.md  a cópia única que todas as ferramentas leem
└── .claude/
    └── skills/openspec-propose    link para ../../.agents/skills/openspec-propose
```

Cursor e Codex leem `.agents/skills/` diretamente, então não precisam de nada além disso. O Claude Code recebe `.claude/skills/openspec-*`, que apontam para `.agents/skills/openspec-*`.

Instalações no projeto deixam `skills-lock.json` intocado.

O arquivo `.openspec-target` é como o `openspec update` sabe quais ferramentas estão configuradas e o que pertence ao BR-OpenSpec. Cada linha tem um destes formatos:

| Linha | Significado |
|---|---|
| `<tool>` | Uma ferramenta configurada neste projeto, como `cursor`. |
| `<tool> own-files` | O BR-OpenSpec criou links na pasta própria da ferramenta, como `claude own-files`. Exclua essa pasta e o `update` remove a ferramenta. |

O pacote `skills` da Vercel posiciona as skills nas pastas que cada agente lê. Instalações de projeto no Windows usam cópias. Rode `openspec init --help` para ver a lista completa de IDs de ferramentas suportadas. Os IDs existentes do BR-OpenSpec continuam funcionando: use `claude` para Claude Code e `windsurf` (alias de `devin`) para Devin Desktop.

No escopo global, as ferramentas compartilham `~/.agents/skills/` ou leem de sua própria pasta global de skills. Ferramentas sem pasta global (ou projetos que optam pelo Copilot coding agent na nuvem do GitHub) usam o escopo de projeto.

> [!NOTE]
> As skills globais usam os mesmos nomes `openspec-*` em `~/.agents/skills/` que o OpenSpec original, e as duas CLIs disputam o mesmo comando `openspec` — portanto, não coexistem globalmente na mesma máquina.

## Matriz de Suporte

As invocações abaixo mostram o fluxo de aplicação (`apply`). Todos os fluxos seguem o mesmo padrão, e `/openspec` roteia pedidos em português natural para qualquer skill instalada. O ID vai em `openspec init --tools <id>` para pular o seletor interativo ([CLI](cli.md)).

| Ferramenta | ID em `--tools` | Skills | Invocação da skill |
|---|---|---|---|
| Amp | `amp` | `.agents/skills/` | `/openspec-apply-change` |
| Antigravity | `antigravity` | `.agents/skills/` | `/openspec-apply-change` |
| AtomCode | `atomcode` | `.agents/skills/` | `/openspec-apply-change` |
| Auggie (Augment CLI) | `auggie` | `.agents/skills/` (também em `.augment/skills/`) | `/openspec-apply-change` |
| IBM Bob | `bob` | `.agents/skills/` (também em `.bob/skills/`) | `/openspec-apply-change` |
| Claude Code | `claude` | `.agents/skills/` (também em `.claude/skills/`) | `/openspec-apply-change` |
| Cline | `cline` | `.agents/skills/` | `/openspec-apply-change` |
| CodeArts | `codeartsagent` | `.agents/skills/` (também em `.codeartsdoer/skills/`) | `/openspec-apply-change` |
| CodeBuddy Code (CLI) | `codebuddy` | `.agents/skills/` (também em `.codebuddy/skills/`) | `/openspec-apply-change` |
| Code Studio | `codestudio` | `.agents/skills/` (também em `.codestudio/skills/`) | `/openspec-apply-change` |
| Codex | `codex` | `.agents/skills/` | `$openspec-apply-change` |
| Continue | `continue` | `.agents/skills/` (também em `.continue/skills/`) | `/openspec-apply-change` |
| CoStrict | `costrict` | `.agents/skills/` | `/openspec-apply-change` |
| Crush | `crush` | `.agents/skills/` (também em `.crush/skills/`) | `/openspec-apply-change` |
| Cursor | `cursor` | `.agents/skills/` | `/openspec-apply-change` |
| DeepSeek Harness | `dsh` | `.agents/skills/` | `/openspec-apply-change` |
| Devin Desktop (ex-Windsurf) | `devin` | `.agents/skills/` (também em `.devin/skills/`) | `/openspec-apply-change` |
| EasyCode | `easycode` | `.agents/skills/` | `/openspec-apply-change` |
| Factory Droid | `factory` | `.agents/skills/` | `/openspec-apply-change` |
| ForgeCode | `forgecode` | `.agents/skills/` (também em `.forge/skills/`) | `/openspec-apply-change` |
| Gemini CLI | `gemini` | `.agents/skills/` | `/openspec-apply-change` |
| GigaCode | `gigacode` | `.agents/skills/` | `/openspec-apply-change` |
| GitHub Copilot | `github-copilot` | `.agents/skills/` | `/openspec-apply-change` |
| Grok Build | `grok` | `.agents/skills/` (também em `.grok/skills/`) | `/openspec-apply-change` |
| GSD | `gsd` | `.agents/skills/` | peça por `openspec-apply-change` |
| Hermes Agent | `hermes` | `.agents/skills/` (também em `.hermes/skills/`) | `/openspec-apply-change` |
| iFlow | `iflow` | `.agents/skills/` (também em `.iflow/skills/`) | `/openspec-apply-change` |
| Junie | `junie` | `.agents/skills/` (também em `.junie/skills/`) | `/openspec-apply-change` |
| Kilo Code | `kilocode` | `.agents/skills/` | `/openspec-apply-change` |
| Kimi Code | `kimi` | `.agents/skills/` | `/skill:openspec-apply-change` |
| Kiro | `kiro` | `.agents/skills/` (também em `.kiro/skills/`) | `/openspec-apply-change` |
| Lingma | `lingma` | `.agents/skills/` (também em `.lingma/skills/`) | `/openspec-apply-change` |
| MiniMax Code | `minimax-code` | `.agents/skills/` (também em `.minimax/skills/`) | `/openspec-apply-change` |
| Mistral Vibe | `vibe` | `.agents/skills/` (também em `.vibe/skills/`) | `/openspec-apply-change` |
| Oh My Pi | `oh-my-pi` | `.agents/skills/` | `/openspec-apply-change` |
| OpenCode | `opencode` | `.agents/skills/` | `/openspec-apply-change` |
| Pi | `pi` | `.agents/skills/` | `/openspec-apply-change` |
| Qoder | `qoder` | `.agents/skills/` (também em `.qoder/skills/`) | `/openspec-apply-change` |
| Qwen Code | `qwen` | `.agents/skills/` (também em `.qwen/skills/`) | `/openspec-apply-change` |
| Rovo Dev CLI | `rovodev` | `.agents/skills/` (também em `.rovodev/skills/`) | peça por `openspec-apply-change` |
| Trae | `trae` | `.agents/skills/` (também em `.trae/skills/`) | `/openspec-apply-change` |
| Veai | `veai` | `.agents/skills/` | `/openspec-apply-change` |
| Warp | `warp` | `.agents/skills/` | `/openspec-apply-change` |
| ZCode | `zcode` | `.agents/skills/` (também em `.zcode/skills/`) | `/openspec-apply-change` |
| Zed Agent | `zed` | `.agents/skills/` | `/openspec-apply-change` |
| Zoo Code | `roocode` | `.agents/skills/` (também em `.roo/skills/`) | `/openspec-apply-change` |
| Outras / Universal | `agents` | `.agents/skills/` | `/openspec-apply-change` |

Rode `openspec init --help` para ver também todos os agentes adicionais expostos pelo pacote `skills` instalado.

## Vincular Outra Ferramenta

Uma ferramenta que lê `.agents/skills/` não precisa de nada extra: escolha `agents` no `init`. Se a sua ferramenta lê apenas a própria pasta, aponte-a para a cópia compartilhada com um único link. No terminal, a partir da raiz do projeto:

```bash
mkdir -p .minha-ferramenta
ln -s ../.agents/skills .minha-ferramenta/skills
```

No Windows, no Prompt de Comando:

```cmd
mkdir .minha-ferramenta
mklink /J .minha-ferramenta\skills .agents\skills
```

Com skills globais, crie o link no seu diretório home: `ln -s ~/.agents/skills ~/.minha-ferramenta/skills`.

Troque `.minha-ferramenta` pela pasta da sua ferramenta. Se a ferramenta já tiver uma pasta `skills/` própria, vincule cada skill individualmente: `ln -s ../../.agents/skills/openspec-propose .minha-ferramenta/skills/openspec-propose`.

**Versionando links no Git**: o Git armazena links simbólicos como links. Colegas no Windows devem rodar `git config --global core.symlinks true` (ou clonar com `git clone -c core.symlinks=true <url>`) e habilitar o Modo de Desenvolvedor. Caso contrário, cada link aparece como um pequeno arquivo de texto, que o `openspec update` substitui por uma cópia comum da skill. Uma junction criada com `mklink /J` não é versionada como link; recrie-a em cada máquina.

## Notas por Ferramenta

### Amazon Q Developer (aposentado)

O BR-OpenSpec 3.0 não oferece mais suporte ao Amazon Q Developer: ele não consegue carregar skills e a AWS o está substituindo pelo Kiro. `openspec init --tools amazon-q` interrompe com essa mensagem. Em projetos configurados para ele, `openspec update` remove os prompts e skills escritos pelo BR-OpenSpec em `.amazonq/` e preserva (listando) qualquer arquivo que você editou. Configure o Kiro no lugar: `openspec init --tools kiro`.

### Antigravity

- **Pasta atual**: Antigravity v1.20.5+ lê as skills do workspace em `.agents/skills/`.
- **Pasta legada**: após gravar as substituições, o BR-OpenSpec remove arquivos legados intocados de `.agent/` e workflows antigos de `.agents/workflows/`. Arquivos personalizados e alterados ficam para revisão.
- **Skills globais**: em uma instalação por máquina, o pacote `skills` mantém as skills do Antigravity em `~/.gemini/config/skills/`, vinculadas à cópia compartilhada (ou como cópias no Windows). O `openspec update` as mantém atualizadas.

### Claude Code

O Claude Code lê `.claude/skills/openspec-*`, que apontam para `.agents/skills/openspec-*` (ou `~/.claude/skills/openspec-*` em instalações globais). Arquivos de comando legados da 2.x são removidos automaticamente no `openspec update`, exceto os que você editou. Invoque skills com `/openspec-propose` ou `/openspec`.

### Cline

As skills ficam na cópia compartilhada em `.agents/skills/`. Workflows gravados em `.clinerules/workflows/` antes da 3.0 são removidos no `update`; suas próprias regras ali permanecem intactas.

### Codex

- **CLI e extensão de IDE**: mencione `$openspec-propose` com sua ideia, ou rode `/skills` para selecionar a skill. O Codex não reconhece `/openspec-propose` ([issue upstream](https://github.com/openai/codex/issues/11817)).
- **App desktop**: abra Skills na barra lateral e selecione `openspec-propose`.
- **Pasta compartilhada**: o Codex lê a mesma cópia `.agents/skills/` de todas as outras ferramentas.
- **Caminho legado**: skills instaladas em `.codex/skills/` por versões antigas são migradas no próximo `openspec update`.

### DeepSeek Harness

- **Raiz do projeto**: o DSH usa o ancestral `.git` mais próximo, ou o diretório atual fora do Git. Rode `openspec init --tools dsh` ali.
- **Cópias antigas**: uma cópia em `.dsh/skills/` anterior à 3.0 teria precedência sobre `.agents/skills/`. O `openspec update` remove as intocadas e reporta as alteradas.

### Devin Desktop (ex-Windsurf)

- **Ambos os agentes**: Devin Desktop e Devin Local executam as skills compartilhadas. Workflows gravados em `.devin/workflows/` antes da 3.0 são removidos no `update`.
- **Renomeação**: `--tools windsurf` continua resolvendo para `devin`. Projetos que ainda guardam arquivos em `.windsurf/` recebem a oferta de migração no próximo `openspec update`.

### GitHub Copilot

- **Skills**: o Copilot carrega `.agents/skills/openspec-*/SKILL.md`. Invoque uma skill como `/openspec-<skill>`. Na CLI, se uma skill sumir enquanto o arquivo ainda existe, rode `/skills reload` e depois `/skills info openspec-propose`. Em IDEs, reinicie o editor.
- **Prompts antigos**: arquivos legados em `.github/prompts/` gravados antes da 3.0 são removidos no `update`.

#### Copilot coding agent (nuvem) do GitHub

O [Copilot coding agent](https://docs.github.com/en/copilot/using-github-copilot/coding-agent) do GitHub roda em ambiente do GitHub Actions. O BR-OpenSpec pode configurá-lo gerando:

- `.github/workflows/copilot-setup-steps.yml` — instala o `@dynamicworks/br-openspec` no ambiente do agente
- `.github/agents/openspec.agent.md` — ensina o agente a conduzir o BR-OpenSpec

Por gravar um workflow do GitHub Actions no repositório, esse recurso é **opt-in** e exige `--scope project` (o Copilot na nuvem lê as skills do repositório):

| Como | Comportamento |
|---|---|
| `openspec init` (interativo) | Pergunta se deve configurar os arquivos da nuvem. O padrão é **Não**. |
| `openspec init --copilot-cloud` | Configura sem perguntar (para scripts/CI). |
| `openspec init --no-copilot-cloud` | Pula sem perguntar e remove os arquivos gerados anteriormente. |
| `openspec update` | Nunca pergunta. Atualiza os arquivos apenas se você optou por eles. |

Sua escolha fica salva em `openspec/config.yaml` como `githubCopilot.cloudAgent: true|false`.

### GSD

O GSD lê as skills do BR-OpenSpec em `.agents/skills/`. Peça ao GSD para usar a skill `openspec-<workflow>`. O BR-OpenSpec não grava definições de subagente em `.gsd/agents/`.

### Hermes Agent

O BR-OpenSpec vincula cada skill em `.hermes/skills/`. O Hermes v2026.6.5+ carrega essa pasta assim que você confia no repositório: rode `hermes skills trust` dentro do projeto. Em versões anteriores, adicione `.hermes/skills/` em `skills.external_dirs` no `~/.hermes/config.yaml`.

### MiniMax Code

Instalações de projeto usam `.minimax/skills/`. Instalações globais usam `~/.minimax/skills/`.

### Warp

Nada é gravado em `.warp/`; o Warp lê `.agents/skills/` diretamente. O `WARP.md` não é criado nem editado.

### Outras / Universal (skills `.agents` compartilhadas)

Escolha `agents` para qualquer ferramenta que leia `.agents/skills/` e não esteja listada acima. O `AGENTS.md` nunca é criado nem editado pelo `openspec init`.

## Configuração Não Interativa

Para CI/CD ou configuração via script, use `--tools`, `--scope` e opcionalmente `--profile`:

```bash
# Skills globais (padrão quando todas as ferramentas selecionadas suportam escopo global)
openspec init --tools claude,cursor

# Skills locais do projeto versionadas no repositório
openspec init --scope project --tools claude,cursor

# Pular configuração de ferramentas (cria apenas openspec/)
openspec init --tools none

# Sobrescrever perfil nesta execução do init
openspec init --profile core
```

## Nomes de Skills Geradas

O BR-OpenSpec sempre inclui a skill roteadora `/openspec` junto aos fluxos do perfil ativo:

- `openspec` (skill roteadora, sempre instalada, inclui `references/`)
- **Perfil core (padrão):** `openspec-propose`, `openspec-explore`, `openspec-apply-change`, `openspec-update-change`, `openspec-sync-specs`, `openspec-archive-change`
- **Fluxos adicionais (`openspec config profile`):** `openspec-new-change`, `openspec-continue-change`, `openspec-ff-change`, `openspec-verify-change`, `openspec-code-review`, `openspec-bulk-archive-change`, `openspec-onboard`

## Relacionados

- [Upgrade para o 3.0](upgrade-to-3.md) — Migrando dos comandos da 2.x para as skills do 3.0
- [Referência da CLI](cli.md) — Comandos de terminal (`init`, `update`, `tools`, `install`)
- [Referência de Skills](commands.md) — Skills de fluxo de trabalho
- [Primeiros Passos](getting-started.md) — Configuração inicial
