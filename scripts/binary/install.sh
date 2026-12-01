#!/bin/sh
# Instala o binário standalone `openspec` do BR-OpenSpec (sem precisar de Node.js) no Linux ou macOS.
#
#   curl -fsSL https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.sh | sh
#
# OPENSPEC_VERSION      release a instalar (padrão: a mais recente completa), ex.: 3.0.0
# OPENSPEC_INSTALL_DIR  onde instalar (padrão: ~/.local/bin)
# OPENSPEC_INSTALL_NAME nome do arquivo instalado (padrão: openspec)
# OPENSPEC_RELEASES_URL página de releases de origem (padrão: GitHub do BR-OpenSpec; mirrors, testes)
# OPENSPEC_DOWNLOAD_URL pasta única com os arquivos da release (mirrors, testes)
set -eu

fail() { echo "openspec install: $*" >&2; exit 1; }

# O binário e o SHA256SUMS vêm do mesmo lugar, então uma origem remota em HTTP
# puro poderia trocar ambos: só https, ou http para esta máquina. O host é
# analisado, não casado por prefixo: http://localhost:80@evil.example/ aponta
# para evil.example, portanto qualquer parte de usuário é recusada.
check_source() {
  case "$2" in
    https://*) scheme=https authority=${2#https://} ;;
    http://*) scheme=http authority=${2#http://} ;;
    *) fail "$1 deve usar https (ou http para localhost): $2" ;;
  esac
  authority=${authority%%/*}
  authority=${authority%%\?*}
  authority=${authority%%#*}
  case "$authority" in *@*) fail "$1 deve usar https (ou http para localhost): $2" ;; esac
  [ "$scheme" = https ] && return 0
  host=$authority
  case "$authority" in
    "[::1]:"* | localhost:* | 127.0.0.1:*)
      host=${authority%:*}
      case "${authority##*:}" in "" | *[!0-9]*) fail "$1 tem uma porta inválida: $2" ;; esac
      ;;
  esac
  case "$host" in
    localhost | 127.0.0.1 | "[::1]") return 0 ;;
    *) fail "$1 deve usar https (ou http para localhost): $2" ;;
  esac
}

# Tudo roda a partir de main, para que um download interrompido via pipe para sh
# não execute nada em vez de metade do script.
main() {
  case "$(uname -s)" in
    Linux) os=linux ;;
    Darwin) os=darwin ;;
    *) fail "sistema operacional sem suporte ($(uname -s)). No Windows, use install.ps1." ;;
  esac
  case "$(uname -m)" in
    x86_64 | amd64) arch=x64 ;;
    arm64 | aarch64) arch=arm64 ;;
    *) fail "CPU sem suporte ($(uname -m)). Instale com npm: npm install -g @dynamicworks/br-openspec" ;;
  esac
  # Um shell x64 sob Rosetta ainda roda em um Mac Apple Silicon.
  if [ "$os" = darwin ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || echo 0)" = 1 ]; then
    arch=arm64
  fi
  asset="openspec-$os-$arch"
  # Alpine e outras distros musl não executam o build glibc. Pergunta à glibc primeiro:
  # um sistema glibc pode ter musl instalado lado a lado, loader e tudo.
  if [ "$os" = linux ] && ! getconf GNU_LIBC_VERSION >/dev/null 2>&1 &&
    { ldd --version 2>&1 | grep -qi musl || ls /lib/ld-musl-* >/dev/null 2>&1; }; then
    asset="$asset-musl"
  fi

  version="${OPENSPEC_VERSION:-latest}"
  case "$version" in
    latest) ;;
    @dynamicworks/br-openspec@*) version="${version#@dynamicworks/br-openspec@}" ;;
    v*) version="${version#v}" ;;
  esac
  releases="${OPENSPEC_RELEASES_URL:-https://github.com/dynamicworks-com-br/BR-OpenSpec/releases}"
  releases=${releases%/}
  check_source OPENSPEC_RELEASES_URL "$releases"
  if [ -n "${OPENSPEC_DOWNLOAD_URL:-}" ]; then
    check_source OPENSPEC_DOWNLOAD_URL "$OPENSPEC_DOWNLOAD_URL"
  fi
  if [ -n "${OPENSPEC_INSTALL_DIR:-}" ]; then
    dir="$OPENSPEC_INSTALL_DIR"
  elif [ -n "${HOME:-}" ]; then
    dir="$HOME/.local/bin"
  else
    fail "HOME não está definido; defina OPENSPEC_INSTALL_DIR para escolher onde instalar"
  fi

  # Preparado dentro da pasta de instalação, não em /tmp: /tmp frequentemente é montado
  # como noexec, e um mv no mesmo filesystem substitui a cópia anterior atomicamente.
  mkdir -p "$dir" || fail "não foi possível criar $dir"
  # Absoluto, para que a dica de PATH abaixo funcione de qualquer diretório.
  dir=$(cd "$dir" && pwd) || fail "não foi possível usar $dir"
  name="${OPENSPEC_INSTALL_NAME:-openspec}"
  tmp=$(mktemp -d "$dir/.openspec-install.XXXXXX") || fail "não foi possível gravar em $dir"
  trap 'rm -rf "$tmp"' EXIT
  download() {
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL --retry 3 -o "$2" "$1"
    elif command -v wget >/dev/null 2>&1; then
      wget -q -O "$2" "$1"
    else
      fail "é necessário ter curl ou wget instalado"
    fi
  }
  fetch() {
    if command -v curl >/dev/null 2>&1; then
      curl -fsSL --retry 3 "$1"
    elif command -v wget >/dev/null 2>&1; then
      wget -q -O - "$1"
    else
      fail "é necessário ter curl ou wget instalado"
    fi
  }

  npm_hint="ou instale com npm (Node.js 22.20.0+): npm install -g @dynamicworks/br-openspec"
  if [ -n "${OPENSPEC_DOWNLOAD_URL:-}" ]; then
    base=${OPENSPEC_DOWNLOAD_URL%/}
  elif [ "$version" != latest ]; then
    base="$releases/download/%40dynamicworks%2Fbr-openspec%40$version"
  else
    # A release estável mais recente com todos os arquivos anexados. O GitHub marca
    # a release como "latest" no instante da publicação, minutos antes do workflow
    # Binaries anexar os arquivos (e para sempre, se falhar). SHA256SUMS é enviado
    # por último: uma release que o possui está completa.
    newest=""
    versions=$(fetch "$releases.atom" 2>/dev/null |
      grep -oE '/releases/tag/(%40|@)dynamicworks(%2[Ff]|/)br-openspec(%40|@)[0-9]+\.[0-9]+\.[0-9]+"' |
      sed -E 's#.*br-openspec(%40|@)##; s/"$//' |
      awk '!seen[$0]++') || versions=""
    for ver in $versions; do
      [ -n "$newest" ] || newest=$ver
      tag="%40dynamicworks%2Fbr-openspec%40$ver"
      if download "$releases/download/$tag/SHA256SUMS" "$tmp/SHA256SUMS" 2>/dev/null; then
        version=$ver
        break
      fi
    done
    if [ "$version" = latest ]; then
      fail "nenhuma release com os arquivos standalone encontrada em $releases; $npm_hint"
    fi
    if [ "$version" != "$newest" ]; then
      echo "v$newest ainda em preparo; instalando v$version."
    fi
    base="$releases/download/%40dynamicworks%2Fbr-openspec%40$version"
  fi

  if [ ! -s "$tmp/SHA256SUMS" ]; then
    download "$base/SHA256SUMS" "$tmp/SHA256SUMS" || fail "não foi possível baixar $base/SHA256SUMS; $npm_hint"
  fi

  # Releases publicam um .tar.gz; fallback para o binário puro quando listado assim.
  file="$asset.tar.gz"
  expected=$(awk -v f="$file" '$2 == f { print $1 }' "$tmp/SHA256SUMS")
  if [ -z "$expected" ]; then
    file=$asset
    expected=$(awk -v f="$file" '$2 == f { print $1 }' "$tmp/SHA256SUMS")
  fi
  [ -n "$expected" ] || fail "$asset ausente em SHA256SUMS"

  if [ "$version" = latest ]; then
    display_version="latest"
  else
    display_version="v$version"
  fi
  echo "Baixando $file ($display_version)..."
  download "$base/$file" "$tmp/$file" || fail "não foi possível baixar $base/$file; $npm_hint"
  if command -v sha256sum >/dev/null 2>&1; then
    actual=$(sha256sum "$tmp/$file" | awk '{ print $1 }')
  else
    actual=$(shasum -a 256 "$tmp/$file" | awk '{ print $1 }')
  fi
  [ "$actual" = "$expected" ] || fail "checksum divergente para $file; recusando instalar"

  if [ "$file" != "$asset" ]; then
    mkdir "$tmp/unpacked"
    tar -xzf "$tmp/$file" -C "$tmp/unpacked" openspec || fail "não foi possível extrair $file"
    mv "$tmp/unpacked/openspec" "$tmp/$asset"
  fi
  chmod 755 "$tmp/$asset"
  if ! installed=$("$tmp/$asset" --version); then
    case "$asset" in
      *-musl) fail "$asset precisa do runtime C++ (Alpine 3.17+): apk add libstdc++ libgcc" ;;
      openspec-darwin-*) fail "$asset precisa do macOS 13 ou mais recente" ;;
      *) fail "o $asset baixado não executa nesta máquina" ;;
    esac
  fi
  mv -f "$tmp/$asset" "$dir/$name"
  echo "Instalado openspec $installed em $dir/$name"

  case ":$PATH:" in
    *":$dir:"*) ;;
    *) echo "Adicione $dir ao seu PATH para executá-lo, por exemplo: export PATH=\"$dir:\$PATH\"" ;;
  esac
}

main "$@"
