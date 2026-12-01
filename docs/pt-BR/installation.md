# Instalação

## Instalar

O BR-OpenSpec está disponível como um executável standalone único — sem precisar de Node.js nem de outro runtime (no Alpine Linux, rode antes `apk add libstdc++ libgcc`).

macOS e Linux:

```bash
curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh
```

Windows (PowerShell):

```powershell
irm https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.ps1 | iex
```

O instalador escolhe a release mais recente com todos os arquivos anexados e o pacote certo para a sua máquina, valida contra o `SHA256SUMS` da release e instala em `~/.local/bin` (Windows: `%LOCALAPPDATA%\Programs\br-openspec`, adicionado ao seu `PATH` de usuário). Defina `OPENSPEC_INSTALL_DIR` para escolher outra pasta ou `OPENSPEC_VERSION=3.0.0` para fixar uma release. Prefere npm ou outro gerenciador de pacotes? Veja [Gerenciadores de Pacotes](#gerenciadores-de-pacotes).

### Baixar manualmente

Cada release anexa um pacote por plataforma:

| Plataforma | Arquivo |
|---|---|
| macOS 13+ (Apple Silicon / Intel) | `openspec-darwin-arm64.tar.gz` / `openspec-darwin-x64.tar.gz` |
| Linux (glibc 2.17+) | `openspec-linux-x64.tar.gz` / `openspec-linux-arm64.tar.gz` |
| Alpine 3.17+ (precisa de `apk add libstdc++ libgcc`) | `openspec-linux-x64-musl.tar.gz` / `openspec-linux-arm64-musl.tar.gz` |
| Windows 10+ | `openspec-windows-x64.zip` / `openspec-windows-arm64.zip` |

1. **Baixe** o arquivo da [última release](https://github.com/dynamicworks-com-br/BR-OpenSpec/releases/latest).
2. **Extraia** (`tar -xzf openspec-darwin-arm64.tar.gz`, ou Extrair Tudo no Windows).
3. **No macOS**, rode `xattr -d com.apple.quarantine openspec` se baixou pelo navegador; o script de instalação evita isso automaticamente.
4. **Mova** `openspec` (`openspec.exe` no Windows) para uma pasta no seu `PATH` (como `~/.local/bin` ou `%LOCALAPPDATA%\Programs\br-openspec`) e torne-o executável no Unix (`chmod +x openspec`).

### Verificar um download

Para confirmar que o arquivo baixado foi compilado pelo workflow de release do BR-OpenSpec, use a [GitHub CLI](https://cli.github.com):

```bash
gh attestation verify openspec-darwin-arm64.tar.gz --repo dynamicworks-com-br/BR-OpenSpec
```

O script de instalação já valida cada download contra o `SHA256SUMS` da release, então este passo é opcional.

## Instale com seu assistente de IA

Não quer fazer isso manualmente? Cole o prompt abaixo em qualquer assistente de código que consiga rodar comandos de shell — Claude Code, Codex, Cursor, Gemini CLI, Copilot e as demais [ferramentas suportadas](supported-tools.md). Ele instala a CLI, inicializa este projeto e reporta o que realmente aconteceu.

Os passos manuais desta página são a fonte da verdade — o prompt apenas os executa por você. Se o seu assistente parar e te devolver algo, é por design: ele pede permissão antes de qualquer ação privilegiada e nunca edita seus arquivos de inicialização do shell. Conclua essas partes você mesmo com [Instalar](#instalar) e [Solução de Problemas](troubleshooting.md).

```text
Instale o BR-OpenSpec neste projeto e configure-o para mim. Siga estes passos
em ordem, e pare onde um passo mandar você parar.

1. INSTALAÇÃO. Rode `openspec --version` primeiro. Se imprimir uma versão, o
   BR-OpenSpec já está instalado: rode `openspec version --check`, que imprime
   o comando de atualização adequado à forma como foi instalado quando consegue
   identificar, ofereça rodá-lo e pule para o passo 3. Se eu o instalei com um
   gerenciador de pacotes, mencione uma vez que `openspec install` migra para a
   instalação standalone, mas só migre se eu pedir; nunca troque o método de
   instalação por conta própria. Caso contrário, instale o binário standalone
   do BR-OpenSpec, que não precisa de Node.js. Mostre-me o comando para o meu
   SO e rode somente depois da minha confirmação; depois pule para o passo 3:
     macOS / Linux:        curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh
     Windows (PowerShell): irm https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.ps1 | iex
   Se eu preferir usar um gerenciador de pacotes, ou se o instalador falhar,
   vá para o passo 2.

2. GERENCIADOR DE PACOTES (somente se o passo 1 não instalou). Rode
   `node --version`: é necessário Node.js 22.20.0 ou superior. Se o Node
   estiver ausente ou for mais antigo, avise e pare — não instale o Node, não
   troque de versão nem reconfigure meu gerenciador de versões por mim. Caso
   contrário, use o gerenciador de pacotes já disponível no meu PATH, de
   preferência o npm:
     npm install -g @dynamicworks/br-openspec@latest
     pnpm add -g @dynamicworks/br-openspec@latest
     bun add -g @dynamicworks/br-openspec@latest
     yarn global add @dynamicworks/br-openspec@latest   (somente Yarn 1.x)
   Não escolha com base no lockfile deste projeto — uma instalação global não
   tem nada a ver com como as dependências deste repositório são instaladas.
   Se nenhum desses quatro estiver disponível, pare e me avise — não improvise
   uma instalação. (Se eu estiver no Nix, aponte-me para a seção Nix da
   documentação de instalação do BR-OpenSpec.)
   Mostre-me o comando exato e espere minha confirmação antes de rodá-lo; isso
   instala software fora do projeto, e eu posso preferir que outro gerenciador
   de pacotes cuide dele.
   Pare e me pergunte de novo se a instalação precisar de sudo ou direitos de
   administrador, falhar com erro de permissão, ou reportar que o diretório bin
   global está ausente ou não configurado. Nunca edite meus arquivos de
   inicialização do shell (.bashrc, .zshrc, .profile, fish, perfil do
   PowerShell), e nunca rode um comando de setup que os edite por mim —
   mostre-me a mudança e deixe que eu a faça.

3. PATH. Rode `openspec --version`. Se o comando não for encontrado, ele pode
   apenas estar fora do PATH deste shell: diga-me onde foi instalado (o
   instalador standalone imprime a pasta, ~/.local/bin por padrão; um
   gerenciador de pacotes tem sua própria pasta bin global) e como adicionar
   essa pasta ao PATH do meu shell e do meu SO, e então pare até eu confirmar.
   No Windows o instalador standalone já adiciona ao PATH de usuário; um novo
   terminal carrega a mudança. Se imprimir uma versão mais antiga do que a que
   a instalação acabou de reportar, uma cópia anterior está fazendo shadow no
   PATH — informe as duas versões em vez de continuar. Se eu uso um gerenciador
   de versões, avise em vez de editar o PATH em volta dele: com nvm ou fnm a
   CLI fica atrelada à versão do Node ativa na instalação, e com asdf ou volta
   pode ser preciso regerar um shim.

4. INICIALIZAÇÃO. Pergunte-me qual(is) ferramenta(s) de codificação com IA eu
   uso e mapeie cada uma para um id do `openspec init --help` (Copilot é
   `github-copilot`, Zoo Code é `roocode`). `--tools` aceita uma lista separada
   por vírgulas, então nomeie todas elas.
   Confirme se prefiro skills globais (padrão, compartilhadas entre todos os
   projetos desta máquina) ou skills locais do projeto (`--scope project`).
   `openspec init --tools <ids>` remove sobras intocadas de versões antigas
   automaticamente — incluindo prompts `opsx-*.md` no meu diretório home (o
   Codex os guarda em ~/.codex/prompts). Antes de rodar, procure por elas:
   pastas `.../commands/openspec/`, blocos de marcação do BR-OpenSpec em
   arquivos como CLAUDE.md ou AGENTS.md, e prompts `opsx-*.md` no diretório
   home. Liste o que encontrar e espere meu sinal verde; se não encontrar nada,
   diga isso e siga em frente sem perguntar. Uma pasta `openspec/` existente não
   é problema — o init a atualiza e deixa minhas specs e mudanças intactas.
   Confirme também que estou na pasta certa: o init cria `openspec/` onde quer
   que rode, inclusive dentro de um pacote de monorepo.
   Então rode: openspec init --tools <ids>

5. RELATÓRIO. Não presuma o que deveria existir — diga-me o que o init
   realmente imprimiu: quantas skills ele instalou e onde (`~/.agents/skills/`
   global ou `.agents/skills/` do projeto e eventuais links por ferramenta), a
   linha do arquivo de config, qualquer nota de configuração pendente e o que
   reiniciar ou recarregar. Termine me dizendo como invocar o BR-OpenSpec na
   minha ferramenta: `/openspec-propose` na maioria das ferramentas,
   `$openspec-propose` no Codex, `/skill:openspec-propose` no Kimi Code, ou
   `/openspec` para rotear qualquer pedido.
```

Nada no prompt é específico de fornecedor: são instruções simples mais os mesmos comandos documentados nesta página. Funciona no macOS, Linux e Windows, e ele para de propósito em vez de improvisar quando um passo precisa da sua permissão. Seu assistente precisa conseguir rodar comandos de shell — algumas integrações de IDE não conseguem.

## Gerenciadores de Pacotes

Instalar com um gerenciador de pacotes exige **Node.js 22.20.0 ou superior** (verifique com `node --version`).

### npm

```bash
npm install -g @dynamicworks/br-openspec@latest
```

### pnpm

```bash
pnpm add -g @dynamicworks/br-openspec@latest
```

### yarn

```bash
yarn global add @dynamicworks/br-openspec@latest
```

O Yarn 2 e superior (Berry) removeu o comando `global`. Nessas versões, use o instalador standalone ou instale o BR-OpenSpec com npm, pnpm ou bun — uma CLI global não precisa usar o mesmo gerenciador de pacotes do seu projeto.

### deno

O Deno às vezes tem problemas para interpretar a tag `@latest`, então você pode especificar uma faixa de versão na instalação inicial (como `@^3.0.0`):

```bash
deno install --global \
  --allow-read --allow-write --allow-env --allow-sys=cpus,homedir --allow-net=edge.openspec.dev \
  npm:@dynamicworks/br-openspec@latest
# ou
deno install --global \
  --allow-read --allow-write --allow-env --allow-sys=cpus,homedir --allow-net=edge.openspec.dev \
  npm:@dynamicworks/br-openspec@^3.0.0
```

Nota: se algum subcomando lançar ferramentas externas, como `config edit` ou `feedback`, pode ser necessário um `--allow-run=<programa>` com escopo.

### bun

O Bun consegue instalar o BR-OpenSpec globalmente, mas o pacote npm roda sobre o Node.js.
Você ainda precisa ter o Node.js 22.20.0 ou superior disponível no `PATH`.

```bash
bun add -g @dynamicworks/br-openspec@latest
```

## Nix

> **Nota:** O Nix requer features experimentais habilitadas. Adicione `experimental-features = nix-command flakes` ao seu `~/.config/nix/nix.conf` ou use as flags `--extra-experimental-features nix-command --extra-experimental-features flakes` em cada comando.

Execute o BR-OpenSpec diretamente sem instalação:

```bash
nix run github:dynamicworks-com-br/BR-OpenSpec -- init
```

Ou adicione ao seu perfil:

```bash
nix profile add github:dynamicworks-com-br/BR-OpenSpec
```

Se `add` não estiver disponível na sua versão do Nix, use `nix profile install github:dynamicworks-com-br/BR-OpenSpec`.

Ou adicione ao seu ambiente de desenvolvimento em `flake.nix`:

```nix
{
  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    openspec.url = "github:dynamicworks-com-br/BR-OpenSpec";
  };

  outputs = { nixpkgs, openspec, ... }: {
    devShells.x86_64-linux.default = nixpkgs.legacyPackages.x86_64-linux.mkShell {
      buildInputs = [ openspec.packages.x86_64-linux.default ];
    };
  };
}
```

## Verificar Instalação

```bash
openspec --version
```

## Migrar do npm para a instalação standalone

A migração é opcional; o npm continua funcionando normalmente. Suas configurações e projetos permanecem intactos; apenas o executável muda.

1. Rode `openspec install`. Ele instala a cópia standalone e imprime o comando para remover a instalação antiga.
2. Execute esse comando, por exemplo `npm uninstall -g @dynamicworks/br-openspec`. Até lá, a cópia antiga continua vindo primeiro no `PATH`.
3. Em um novo terminal, rode `openspec version`. A saída deve mostrar `BR-OpenSpec <versão> (standalone)`. Se ainda listar um gerenciador de pacotes, há outra cópia no seu `PATH`: `which -a openspec` (Windows: `where.exe openspec`) mostra todas elas.

## Atualizando

Atualize a CLI e depois atualize as suas skills:

- **Instalação standalone**: rode `openspec install` (substitui o binário no local).
- **Gerenciador de pacotes**: `npm install -g @dynamicworks/br-openspec@latest` (ou equivalente em pnpm/yarn/bun).
- **Nix**: `nix profile upgrade BR-OpenSpec` (rodar `nix profile add` novamente mantém a revisão já instalada).

Em seguida, atualize as skills instaladas:

```bash
openspec update   # rode uma vez para skills globais, ou dentro de cada projeto com skills locais
```

O `openspec update` atualiza as skills para as ferramentas e o perfil configurados. Ele também verifica se há uma CLI mais nova publicada (consultando o GitHub Releases no modo standalone e o npm em instalações por gerenciador de pacotes) — veja [Referência da CLI](cli.md#openspec-update) e [Upgrade para o 3.0](upgrade-to-3.md).

## Desinstalando

Não existe um comando `openspec uninstall`, porque o BR-OpenSpec é apenas um programa mais alguns arquivos em disco. Removê-lo são alguns passos manuais, e nada aqui toca no seu código-fonte.

**1. Remova a CLI.** Na instalação standalone, exclua `~/.local/bin/openspec` (Windows: `%LOCALAPPDATA%\Programs\br-openspec\openspec.exe` e remova essa pasta do `PATH` do usuário). Se instalou com um gerenciador de pacotes:

```bash
npm uninstall -g @dynamicworks/br-openspec
pnpm remove -g @dynamicworks/br-openspec
yarn global remove @dynamicworks/br-openspec
bun remove -g @dynamicworks/br-openspec
```

No Nix: `nix profile remove BR-OpenSpec`.

O binário standalone também mantém, quando gravável, uma cópia dos esquemas embutidos no diretório de dados do OpenSpec (`~/.local/share/openspec/binary-schemas` no macOS e Linux, `%LOCALAPPDATA%\openspec\binary-schemas` no Windows), que você também pode excluir.

**2. Remova o BR-OpenSpec de um projeto (opcional).** Exclua o diretório `openspec/` se você não quiser mais suas specs e mudanças:

```bash
# Unix/macOS/Linux
rm -rf openspec/
```

```powershell
# Windows (PowerShell)
Remove-Item -Recurse -Force .\openspec
```

Pense antes de fazer isso: `openspec/specs/` e `openspec/changes/archive/` são seu registro de como o sistema se comporta e por que mudou. Se você puder querer esse histórico, mantenha a pasta (ou mantenha-a no git) mesmo depois de desinstalar.

**3. Remova as skills geradas das ferramentas de IA (opcional).**

- **Skills globais**: exclua as pastas `openspec` e `openspec-*` em `~/.agents/skills/` e seus links nas pastas globais das ferramentas, como `~/.claude/skills/`.
- **Skills do projeto**: exclua as pastas `openspec`, `openspec-*` e `.openspec-target` em `.agents/skills/`, além dos links `openspec-*` em pastas por ferramenta como `.claude/skills/`. Os caminhos exatos estão em [Ferramentas Suportadas](supported-tools.md).

Se você também tem blocos de marcação do BR-OpenSpec em arquivos como `CLAUDE.md` ou `AGENTS.md`, remova esses blocos manualmente; seu próprio conteúdo nesses arquivos é seu para manter.

## Próximos Passos

Após instalar, inicialize o BR-OpenSpec no seu projeto:

```bash
cd seu-projeto
openspec init
```

Veja [Primeiros Passos](getting-started.md) para um guia completo.
