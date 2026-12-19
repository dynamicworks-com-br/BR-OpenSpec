# Instala o binario standalone `openspec.exe` do BR-OpenSpec (sem precisar de Node.js) no Windows.
#
#   irm https://raw.githubusercontent.com/dynamicworks-com-br/BR-OpenSpec/main/scripts/binary/install.ps1 | iex
#
# $env:OPENSPEC_VERSION      release a instalar (padrao: a mais recente completa), ex.: 3.0.0
# $env:OPENSPEC_INSTALL_DIR  onde instalar (padrao: %LOCALAPPDATA%\Programs\br-openspec)
# $env:OPENSPEC_INSTALL_NAME nome do arquivo instalado (padrao: openspec.exe)
# $env:OPENSPEC_RELEASES_URL pagina de releases de origem (padrao: GitHub do BR-OpenSpec; mirrors, testes)
# $env:OPENSPEC_DOWNLOAD_URL pasta unica com os arquivos da release (mirrors, testes)
#
# Funciona no Windows PowerShell 5.1 e no PowerShell 7. Lanca excecao em vez de
# chamar exit, evitando fechar a janela de quem executou via pipe em iex.
# Arquivo mantido em ASCII puro com escapes [char] para acentos, garantindo
# PT-BR correto mesmo no Windows PowerShell 5.1 sem charset UTF-8 no HTTP.
& {
  $ErrorActionPreference = 'Stop'
  # Windows PowerShell 5.1 pode usar TLS 1.0 por padrao, recusado pelo GitHub,
  # e desenha uma barra de progresso que deixa os downloads muito mais lentos.
  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'

  # A arquitetura do SO, nao deste PowerShell: um shell x64 em um PC ARM
  # ainda deve baixar o build ARM nativo. No Windows PowerShell 5.1 o tipo
  # RuntimeInformation simples pode vincular a uma copia com OSArchitecture
  # vazio (#2220), entao consultamos o mscorlib com fallback para Machine.
  $osArch = try { [System.Runtime.InteropServices.RuntimeInformation, mscorlib]::OSArchitecture } catch { $null }
  if (-not $osArch) { $osArch = [Environment]::GetEnvironmentVariable('PROCESSOR_ARCHITECTURE', 'Machine') }
  $arch = switch ("$osArch") {
    { $_ -in 'X64', 'AMD64' } { 'x64' }
    'Arm64' { 'arm64' }
    default { throw "openspec install: CPU sem suporte ($_). Instale com npm: npm install -g @dynamicworks/br-openspec" }
  }
  $asset = "openspec-windows-$arch.exe"

  $version = if ($env:OPENSPEC_VERSION) { $env:OPENSPEC_VERSION } else { 'latest' }
  if ($version -ne 'latest') {
    if ($version.StartsWith('@dynamicworks/br-openspec@')) {
      $version = $version.Substring('@dynamicworks/br-openspec@'.Length)
    } elseif ($version.StartsWith('v')) {
      $version = $version.Substring(1)
    }
  }
  # O binario e o SHA256SUMS vem do mesmo lugar, entao uma origem remota em HTTP
  # puro poderia trocar ambos: so https, ou http para esta maquina. [Uri] analisa
  # o host, entao http://localhost:80@evil.example/ e evil.example, nao loopback.
  function Assert-Source($label, $value) {
    $uri = $null
    if (-not [Uri]::TryCreate($value, 'Absolute', [ref]$uri) -or $uri.UserInfo -or
        -not ($uri.Scheme -eq 'https' -or ($uri.Scheme -eq 'http' -and $uri.IsLoopback))) {
      throw "openspec install: $label deve usar https (ou http para localhost): $value"
    }
  }
  $releases = if ($env:OPENSPEC_RELEASES_URL) { $env:OPENSPEC_RELEASES_URL.TrimEnd('/') } else { 'https://github.com/dynamicworks-com-br/BR-OpenSpec/releases' }
  Assert-Source 'OPENSPEC_RELEASES_URL' $releases
  if ($env:OPENSPEC_DOWNLOAD_URL) { Assert-Source 'OPENSPEC_DOWNLOAD_URL' $env:OPENSPEC_DOWNLOAD_URL }
  $npmHint = 'Ou instale com npm (Node.js 22.20.0+): npm install -g @dynamicworks/br-openspec'
  $dir = if ($env:OPENSPEC_INSTALL_DIR) { $env:OPENSPEC_INSTALL_DIR } else { Join-Path $env:LOCALAPPDATA 'Programs\br-openspec' }
  # Absoluto, para que a entrada no PATH do usuario funcione de qualquer pasta.
  $dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($dir)
  $name = if ($env:OPENSPEC_INSTALL_NAME) { $env:OPENSPEC_INSTALL_NAME } else { 'openspec.exe' }

  # Preparado na pasta de instalacao para que o movimento final seja no mesmo volume.
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  # Copias deixadas de lado por um upgrade anterior, assim que nada mais as executa.
  Get-ChildItem -Path $dir -Filter "$name.old-*" -ErrorAction SilentlyContinue |
    Remove-Item -Force -ErrorAction SilentlyContinue
  $tmp = Join-Path $dir ('.openspec-install-' + [Guid]::NewGuid().ToString('N'))
  New-Item -ItemType Directory -Path $tmp | Out-Null
  try {
    $exe = Join-Path $tmp $asset
    $sums = Join-Path $tmp 'SHA256SUMS'
    if ($env:OPENSPEC_DOWNLOAD_URL) {
      $base = $env:OPENSPEC_DOWNLOAD_URL.TrimEnd('/')
    } elseif ($version -ne 'latest') {
      $base = "$releases/download/%40dynamicworks%2Fbr-openspec%40$version"
    } else {
      # A release estavel mais recente com todos os arquivos anexados. SHA256SUMS
      # e enviado por ultimo: uma release que o possui esta completa.
      $feed = ''
      try { $feed = (Invoke-WebRequest -UseBasicParsing -Uri "$releases.atom").Content } catch { Write-Verbose "No release feed: $_" }
      $versions = @([regex]::Matches($feed, '/releases/tag/(?:%40|@)dynamicworks(?:%2[Ff]|/)br-openspec(?:%40|@)(\d+\.\d+\.\d+)"') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique)
      foreach ($ver in $versions) {
        $tag = "%40dynamicworks%2Fbr-openspec%40$ver"
        try {
          Invoke-WebRequest -UseBasicParsing -Uri "$releases/download/$tag/SHA256SUMS" -OutFile $sums
          $version = $ver
          break
        } catch {
          Write-Verbose "v$ver is not complete yet: $_"
        }
      }
      if ($version -eq 'latest') { throw "openspec install: nenhuma release com os arquivos standalone encontrada em $releases. $npmHint" }
      if ($versions.Count -gt 0 -and $version -ne $versions[0]) { Write-Host "v$($versions[0]) ainda em preparo; instalando v$version." }
      $base = "$releases/download/%40dynamicworks%2Fbr-openspec%40$version"
    }

    try {
      if (-not (Test-Path $sums)) { Invoke-WebRequest -UseBasicParsing -Uri "$base/SHA256SUMS" -OutFile $sums }
    } catch {
      throw "openspec install: falha ao baixar de ${base}: $($_.Exception.Message). $npmHint"
    }

    # Releases publicam um .zip; fallback para o .exe puro quando listado assim.
    $lines = Get-Content $sums
    $file = $null
    $expected = $null
    foreach ($candidate in "$($asset -replace '\.exe$', '.zip')", $asset) {
      $line = $lines | Where-Object { ($_ -split '\s+')[1] -eq $candidate } | Select-Object -First 1
      if ($line) { $file = $candidate; $expected = ($line -split '\s+')[0]; break }
    }
    if (-not $file) { throw "openspec install: $asset ausente em SHA256SUMS" }

    $displayVersion = if ($version -eq 'latest') { 'latest' } else { "v$version" }
    Write-Host "Baixando $file ($displayVersion)..."
    $download = Join-Path $tmp $file
    try {
      Invoke-WebRequest -UseBasicParsing -Uri "$base/$file" -OutFile $download
    } catch {
      throw "openspec install: falha ao baixar de ${base}: $($_.Exception.Message). $npmHint"
    }
    $actual = (Get-FileHash -Algorithm SHA256 -Path $download).Hash
    if ($actual -ne $expected) { throw "openspec install: checksum divergente para $file; recusando instalar" }
    if ($file -ne $asset) {
      $unpacked = Join-Path $tmp 'unpacked'
      Expand-Archive -Path $download -DestinationPath $unpacked
      Move-Item -Path (Join-Path $unpacked 'openspec.exe') -Destination $exe
    }

    $installed = $null
    # Um binario que nao consegue iniciar lanca excecao em vez de definir exit code.
    try { $installed = & $exe --version } catch { Write-Verbose "openspec --version failed: $_" }
    if ($LASTEXITCODE -ne 0 -or -not $installed) {
      $avWord = "antiv$([char]0x00ED)rus"
      $machineWord = "m$([char]0x00E1)quina"
      # Antivirus que desconfia do arquivo pode remove-lo ou impedir a execucao (#2243).
      if (-not (Test-Path -LiteralPath $exe)) {
        throw "openspec install: $asset foi removido antes de executar, provavelmente pelo seu $avWord. $npmHint"
      }
      throw "openspec install: o $asset baixado n$([char]0x00E3)o executa nesta $machineWord. Ele precisa do Windows 10 ou mais recente; neles, seu $avWord pode estar bloqueando a execu$([char]0x00E7)$([char]0x00E3)o. $npmHint"
    }

    $target = Join-Path $dir $name
    # O Windows nao sobrescreve um .exe em execucao, e `openspec install` roda
    # a partir do proprio .exe que substitui. Renomear um .exe em execucao e
    # permitido, entao movemos a copia antiga de lado.
    $old = $null
    if (Test-Path $target) {
      $old = "$target.old-" + [Guid]::NewGuid().ToString('N')
      Rename-Item -Path $target -NewName (Split-Path $old -Leaf)
    }
    # O Windows pode manter o novo .exe travado por instantes apos a checagem de versao
    # acima, geralmente enquanto o antivirus o analisa, entao tentamos mover novamente.
    for ($attempt = 1; ; $attempt++) {
      try {
        Move-Item -Path $exe -Destination $target
        break
      } catch {
        if ($attempt -lt 10) { Start-Sleep -Milliseconds 500; continue }
        if ($old) { Rename-Item -Path $old -NewName $name -ErrorAction SilentlyContinue }
        throw "openspec install: falha ao instalar em ${target}: $($_.Exception.Message)"
      }
    }
    if ($old) { Remove-Item -Force -Path $old -ErrorAction SilentlyContinue }
    # Remove qualquer marca de "baixado da internet" para que o Windows nao o bloqueie.
    Unblock-File -Path $target -ErrorAction SilentlyContinue
    Write-Host "Instalado openspec $installed em $target"
  } finally {
    Remove-Item -Recurse -Force -Path $tmp -ErrorAction SilentlyContinue
  }

  # Diferente de um perfil de shell, o PATH de usuario e o lugar padrao no Windows.
  # Apenas acrescenta, e somente quando ausente. Lido e gravado sem expandir,
  # para manter entradas como %USERPROFILE%\bin intactas.
  $key = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Environment', $true)
  try {
    $raw = [string]$key.GetValue('Path', '', [Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
    $entries = @($raw -split ';' | Where-Object { $_ })
    if ($entries -notcontains $dir) {
      $key.SetValue('Path', (($entries + $dir) -join ';'), [Microsoft.Win32.RegistryValueKind]::ExpandString)
      # Definir qualquer variavel de usuario propaga a mudanca para novos terminais.
      [Environment]::SetEnvironmentVariable('OPENSPEC_INSTALL_PATH_CHANGED', '1', 'User')
      [Environment]::SetEnvironmentVariable('OPENSPEC_INSTALL_PATH_CHANGED', $null, 'User')
      $env:Path = "$env:Path;$dir"
      Write-Host "Adicionado $dir ao seu PATH de usu$([char]0x00E1)rio. Abra um novo terminal para usar openspec em qualquer pasta."
    }
  } finally {
    $key.Close()
  }
}
