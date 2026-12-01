#!/usr/bin/env node
/**
 * Relatório de status da sincronização com o upstream (ferramenta de manutenção).
 *
 * Lê o marcador .upstream-sync.json, busca o upstream e lista os commits novos
 * desde o último ponto sincronizado, classificando cada um como STABLE (Bloco A,
 * deve ser portado e traduzido) ou WORKSPACE (subsistema beta, adiado).
 *
 * NÃO é publicado no npm (o campo "files" do package.json não inclui scripts/).
 * Uso: node scripts/upstream-sync-status.mjs [--no-fetch]
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

// execFileSync com array de argumentos: nenhum shell é invocado, então não há
// risco de injeção a partir dos valores do marcador ou da saída do git.
const git = (args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();

// Caminhos ancorados que pertencem ao subsistema workspace/stores beta ou
// superfícies adiadas nas sincronizações (website, docs-lab).
const DEFERRED_PATH_PATTERNS = [
  /^src\/core\/store\//,
  /^src\/core\/(root-selection|file-state|change-status-policy|planning-home|worksets)\.ts$/,
  /^src\/(cli\/)?commands\/(store|workset|doctor)\b/,
  /^src\/core\/templates\/workflows\/store-selection\.ts$/,
  /^test\/.*\/(store|workset)([-.]|$)/,
  /^test\/.*\/root-selection\b/,
  /^test\/cli-e2e\/store-/,
  /^docs-lab\//,
  /^website\//,
];

// Caminhos explicitamente permitidos (evitam falsos positivos históricos como
// pnpm-workspace.yaml, command-registry.ts e .changeset/*).
const ALLOWED_PATH_PATTERNS = [
  /^pnpm-workspace\.yaml$/,
  /^src\/core\/completions\/command-registry\.ts$/,
  /^\.changeset\//,
];

function isDeferredPath(filePath) {
  if (ALLOWED_PATH_PATTERNS.some((re) => re.test(filePath))) {
    return false;
  }
  return DEFERRED_PATH_PATTERNS.some((re) => re.test(filePath));
}

function loadMarker() {
  try {
    return JSON.parse(readFileSync(join(repoRoot, '.upstream-sync.json'), 'utf8'));
  } catch (err) {
    console.error('✖ Não foi possível ler .upstream-sync.json:', err.message);
    process.exit(1);
  }
}

function main() {
  const marker = loadMarker();
  const remote = marker.upstreamRemote || 'upstream';
  const branch = marker.upstreamBranch || 'main';
  const from = marker.lastSyncedCommit;
  const ref = `${remote}/${branch}`;

  if (!process.argv.includes('--no-fetch')) {
    process.stdout.write(`→ git fetch ${remote} --no-tags (+refs/tags/* -> refs/tags/${remote}/*) ...\n`);
    try {
      git([
        'fetch',
        remote,
        '--no-tags',
        `+refs/heads/${branch}:refs/remotes/${remote}/${branch}`,
        `+refs/tags/*:refs/tags/${remote}/*`,
      ]);
      // Evita que fetches futuros do remote upstream importem tags no namespace
      // global local e colidam com tags do próprio fork (ex.: v2.0.0).
      git(['config', `remote.${remote}.tagOpt`, '--no-tags']);
    } catch {
      console.error(`✖ Falha ao buscar o remote "${remote}". Configure-o com:`);
      console.error(`  git remote add ${remote} https://github.com/${marker.upstreamRepo}.git`);
      process.exit(1);
    }
  }

  const tip = git(['rev-parse', ref]);
  const upstreamTagPrefix = `refs/tags/${remote}/`;
  const tipTag =
    git(['for-each-ref', '--points-at', ref, '--format=%(refname)', upstreamTagPrefix])
      .split('\n')
      .filter(Boolean)
      .map((name) => name.slice(upstreamTagPrefix.length))
      .join(', ') || '(sem tag)';

  console.log('\n══════════════════════════════════════════════════════════════');
  console.log(` Status de sincronização — ${marker.upstreamRepo}`);
  console.log('══════════════════════════════════════════════════════════════');
  console.log(` Último sync:   ${marker.lastSyncedVersion}  (${from.slice(0, 8)})  em ${marker.lastSyncedDate}`);
  console.log(` Upstream tip:  ${tipTag}  (${tip.slice(0, 8)})`);

  if (tip === from) {
    console.log('\n✓ Nada novo. O fork já está sincronizado com o tip do upstream.\n');
    return;
  }

  const commits = git(['rev-list', '--reverse', `${from}..${ref}`]).split('\n').filter(Boolean);
  const rows = commits.map((sha) => {
    const subject = git(['show', '-s', '--format=%s', sha]);
    const files = git(['show', '--name-only', '--format=', sha]).split('\n').filter(Boolean);
    const deferredFiles = files.filter(isDeferredPath);
    const stableFiles = files.filter((f) => !isDeferredPath(f));
    let kind = 'STABLE';
    if (deferredFiles.length > 0 && stableFiles.length === 0) {
      kind = 'WORKSPACE';
    } else if (deferredFiles.length > 0 && stableFiles.length > 0) {
      kind = 'MIXED';
    }
    return { sha: sha.slice(0, 8), subject, kind, deferredFiles };
  });

  const stable = rows.filter((r) => r.kind === 'STABLE');
  const mixed = rows.filter((r) => r.kind === 'MIXED');
  const workspace = rows.filter((r) => r.kind === 'WORKSPACE');

  console.log(
    `\n ${commits.length} commit(s) novo(s): ${stable.length} STABLE · ${mixed.length} MIXED (recortar) · ${workspace.length} WORKSPACE (adiado)\n`
  );
  for (const r of rows) {
    const tag =
      r.kind === 'STABLE' ? '  STABLE   ' : r.kind === 'MIXED' ? '  MIXED    ' : '  workspace';
    console.log(` ${tag} ${r.sha}  ${r.subject}`);
    if (r.kind === 'MIXED') {
      console.log(`             ↳ adiados: ${r.deferredFiles.join(', ')}`);
    }
  }

  console.log('\n──────────────────────────────────────────────────────────────');
  console.log(' Próximo passo: portar e traduzir o estado líquido dos commits');
  console.log(' STABLE e a parte estável dos MIXED, commit a commit por tema.');
  console.log(' NÃO faça `git merge`. Os WORKSPACE ficam adiados. Ao terminar,');
  console.log(' atualize .upstream-sync.json e crie a tag synced/upstream-<versão>.');
  console.log('──────────────────────────────────────────────────────────────\n');
}

main();
