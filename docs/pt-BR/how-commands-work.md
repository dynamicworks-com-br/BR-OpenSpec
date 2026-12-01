# Como os Comandos Funcionam

**A única coisa que você precisa saber: o BR-OpenSpec tem dois tipos de comandos, e eles rodam em dois lugares diferentes.**

- Comandos `openspec ...` rodam no seu **terminal**. (Exemplo: `openspec init`.)
- Comandos `/openspec-...` rodam no **chat do seu assistente de IA**. (Exemplo: `/openspec-propose`.)

Se você já digitou `/openspec-propose` no terminal e nada aconteceu, esta página explica por quê. Você está falando com a metade errada do BR-OpenSpec. Slash commands não são comandos de terminal. São instruções que você dá ao seu assistente de codificação com IA, na mesma caixa de chat onde você normalmente digitaria "adicione um formulário de login".

Essa única distinção é a tropeço mais comum de novos usuários, então vamos deixá-la cristalina.

## As duas metades

O BR-OpenSpec é um projeto com dois chapéus.

**A CLI (a metade do terminal).** Um programa chamado `openspec` que você instala e roda a partir do seu shell. Ele prepara seu projeto, lista e valida mudanças, mostra um dashboard e arquiva trabalho concluído. Você digita esses comandos no iTerm, no terminal do VS Code, no PowerShell, em qualquer lugar onde rodaria `git` ou `npm`.

```bash
openspec init        # prepara o BR-OpenSpec neste projeto
openspec list        # ver mudanças ativas
openspec view        # abrir o dashboard interativo
```

**Os slash commands (a metade do chat).** Comandos curtos como `/openspec-propose` e `/openspec-apply-change` que você digita no seu assistente de IA. Eles dizem à IA para seguir o fluxo de trabalho do BR-OpenSpec: elaborar uma proposta, escrever specs, construir a partir da lista de tarefas, arquivar ao terminar. Você os digita no Claude Code, Cursor, Devin Desktop, Copilot, ou qualquer assistente que use.

```text
/openspec-propose add-dark-mode    (digitado no chat da sua IA)
/openspec-apply-change             (digitado no chat da sua IA)
/openspec-archive-change           (digitado no chat da sua IA)
```

Aqui está o modelo mental em uma figura:

```text
        SEU TERMINAL                           CHAT DO SEU ASSISTENTE DE IA
   ┌──────────────────────┐               ┌───────────────────────────────────┐
   │  $ openspec init     │   instala     │  /openspec-propose add-dark-mode  │
   │  $ openspec list     │  ──────────►  │  /openspec-apply-change           │
   │  $ openspec view     │    skills     │  /openspec-archive-change         │
   └──────────────────────┘               └───────────────────────────────────┘
        rode openspec aqui                        rode /openspec-* aqui
```

Note a seta. Rodar `openspec init` no seu terminal é o que *instala* os slash commands na sua ferramenta de IA. A metade do terminal prepara a metade do chat. Depois disso, a condução do dia a dia acontece quase toda no chat.

## "Como eu inicio o modo interativo?"

**Não existe um modo interativo separado para iniciar.** Essa pergunta aparece muito, então merece uma resposta direta.

Você não entra em um modo especial do BR-OpenSpec. Você simplesmente abre seu assistente de codificação com IA como sempre faz, e digita um slash command no chat. O slash command *é* a forma de "entrar" no BR-OpenSpec. Seu assistente o reconhece, carrega a skill correspondente do BR-OpenSpec e começa a seguir o fluxo de trabalho.

Então as instruções reais são:

1. Abra seu assistente de codificação com IA (Claude Code, Cursor, Devin Desktop, etc.) no seu projeto.
2. Digite `/openspec-propose` no chat dele, o mesmo lugar onde você digita qualquer outro pedido.
3. Observe o autocompletar: se o BR-OpenSpec estiver instalado, você verá `/openspec-propose`, `/openspec-apply-change` e os demais aparecerem conforme digita a barra.

É isso. Sem modo para ativar, sem daemon para lançar, sem janela separada.

Uma coisa que *é* genuinamente interativa vive no terminal: `openspec view`. Ele abre um dashboard para navegar pelas suas specs e mudanças. Mas é um visualizador, não a ferramenta com que você propõe e constrói. A construção acontece pelos slash commands no chat.

## Por que essa divisão existe

Vale entender, porque explica por que o BR-OpenSpec funciona com mais de 30 ferramentas de IA diferentes.

A CLI é o **motor**. Ela conhece as regras: como é uma pasta de mudança, quais artefatos dependem de quais, como mesclar uma delta spec na sua fonte de verdade. É a mesma em todo lugar.

Os slash commands são o **volante**, e cada ferramenta de IA tem um levemente diferente. O Claude Code os chama de comandos. Cursor e Devin Desktop têm seus próprios formatos. Algumas ferramentas os chamam de skills. Quando você roda `openspec init`, o BR-OpenSpec gera o tipo certo de arquivo para cada ferramenta que você selecionou, de modo que a mesma intenção `/openspec-propose` funcione não importa qual assistente você prefira.

A força desse design: você aprende o fluxo de trabalho uma vez e o carrega entre ferramentas. O trade-off: a sintaxe exata de um comando pode diferir levemente entre ferramentas, que é a próxima seção.

## Sintaxe das skills por ferramenta

A intenção é idêntica em todo lugar. O BR-OpenSpec 3.0 instala as mesmas skills (`openspec`, `openspec-propose`, `openspec-apply-change` e assim por diante) para todas as ferramentas; apenas o prefixo de invocação muda em duas ferramentas:

| Família de ferramenta | Como você digita | Ferramentas de exemplo |
|-----------------------|------------------|------------------------|
| Skill com barra padrão | `/openspec-propose`, `/openspec` | Claude Code, Cursor, GitHub Copilot, Devin, Gemini CLI, Windsurf, OpenCode, alvo `.agents` compartilhado |
| Skills do Codex | `$openspec-propose`, `$openspec` | Codex |
| Skills do Kimi Code | `/skill:openspec-propose`, `/skill:openspec` | Kimi Code |

Todas as ferramentas estão listadas em [Como Invocar](supported-tools.md#como-invocar) — aquela tabela é a autoritativa.

Na dúvida, leia a linha de "Início rápido" que o `openspec init` imprimiu: ela já usa a forma que suas ferramentas registraram. Você também pode digitar `/openspec` (a skill roteadora) seguido do que quer em linguagem natural.

## Como as skills chegaram lá

Quando você roda `openspec init` (ou `openspec update`), o BR-OpenSpec grava **skills** (`openspec*/SKILL.md`) em uma única pasta compartilhada — `~/.agents/skills/` por padrão (escopo global, uma vez por máquina) ou `.agents/skills/` (escopo de projeto, versionado no Git) — e cria symlinks a partir dos diretórios específicos das ferramentas que precisam deles, como `.claude/skills/openspec-*` ou `~/.claude/skills/openspec-*`.

Saber que esses arquivos existem ajuda quando algo dá errado: se suas skills sumirem ou parecerem desatualizadas, `openspec update` as atualiza.

Veja [Ferramentas Suportadas](supported-tools.md) para os caminhos exatos por ferramenta e [Upgrade para o 3.0](upgrade-to-3.md) se você está migrando dos arquivos de comando da 2.x.

## Confirmando que está instalado

Verificações rápidas, da mais rápida primeiro:

1. **Digite o prefixo da skill no chat da sua IA.** Comece digitando `/openspec` (ou `$openspec` no Codex, `/skill:openspec` no Kimi Code) e observe as sugestões de autocompletar. Se aparecerem, está tudo certo.
2. **Procure os arquivos.** Verifique se `~/.agents/skills/` (escopo global) ou `.agents/skills/` (escopo de projeto) contém pastas `openspec*` e, para ferramentas vinculadas como o Claude Code, verifique `~/.claude/skills/` ou `.claude/skills/`. ([Ferramentas Suportadas](supported-tools.md) lista todos os caminhos.)
3. **Rode a atualização.** Execute `openspec update`. Isso atualiza os arquivos de skill para o escopo e as ferramentas que você configurou.
4. **Reinicie seu assistente.** Muitas ferramentas varrem skills na inicialização, então uma janela nova pode ser o passo que faltava.

## Quais comandos eu tenho, afinal?

Por padrão, o BR-OpenSpec instala o conjunto **core** de slash commands:

- `/openspec-explore`: pense uma ideia com a IA antes de se comprometer com uma mudança (ótimo primeiro passo quando você está em dúvida)
- `/openspec-propose`: crie uma mudança e elabore todos os seus artefatos de planejamento em um passo
- `/openspec-apply-change`: construa a mudança trabalhando pela lista de tarefas
- `/openspec-update-change`: revise os artefatos de planejamento de uma mudança e mantenha-os coerentes
- `/openspec-sync-specs`: mescle as atualizações de spec de uma mudança nas suas specs principais (geralmente automático)
- `/openspec-archive-change`: conclua uma mudança e a arquive

Um bom ritmo padrão: `explore` quando você está descobrindo o que fazer, depois `propose`, `apply`, `archive`. O guia [Explore Primeiro](explore.md) explica por que esse passo inicial compensa.

Há também um conjunto **expandido** para quem quer controle mais fino (`/openspec-new-change`, `/openspec-continue-change`, `/openspec-ff-change`, `/openspec-verify-change`, `/openspec-code-review`, `/openspec-bulk-archive-change`, `/openspec-onboard`). Você o ativa com `openspec config profile` e depois o aplica com `openspec update`.

Novo em tudo isso? `/openspec-onboard` (no conjunto expandido) guia você por uma mudança completa na sua própria base de código, narrando cada passo. É a introdução mais amigável possível.

Para o que cada comando faz em detalhe, veja [Comandos](commands.md). Para quando usar qual, veja [Fluxos de Trabalho](workflows.md).

## Uma primeira execução limpa

Juntando tudo, aqui está a sequência inteira com cada passo marcado pelo lugar onde acontece.

```text
TERMINAL     $ npm install -g @dynamicworks/br-openspec@latest
TERMINAL     $ cd seu-projeto
TERMINAL     $ openspec init
              (instala os slash commands na sua ferramenta de IA)

CHAT DA IA   /openspec-explore
              (opcional: pense a ideia com a IA primeiro)

CHAT DA IA   /openspec-propose add-dark-mode
              (IA elabora proposta, specs, design, tarefas)

CHAT DA IA   /openspec-apply-change
              (IA constrói, marcando as tarefas)

CHAT DA IA   /openspec-archive-change
              (a mudança é mesclada nas suas specs e arquivada)
```

Dois passos no terminal para configurar. Depois você vive no chat. Esse é o ritmo.

## Relacionados

- [Primeiros Passos](getting-started.md): o walkthrough completo da primeira mudança
- [Comandos](commands.md): cada slash command em detalhe
- [CLI](cli.md): cada comando de terminal em detalhe
- [Ferramentas Suportadas](supported-tools.md): sintaxe por ferramenta e localização dos arquivos
- [FAQ](faq.md): mais respostas rápidas
- [Solução de Problemas](troubleshooting.md): correções quando os comandos não aparecem
