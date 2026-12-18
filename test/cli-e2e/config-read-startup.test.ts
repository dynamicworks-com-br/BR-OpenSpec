import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cliProjectRoot, ensureCliBuilt } from '../helpers/run-cli.js';

const hookUrl = pathToFileURL(
  path.join(cliProjectRoot, 'test', 'helpers', 'record-loaded-modules.mjs')
).href;
const registerUrl = pathToFileURL(
  path.join(cliProjectRoot, 'dist', 'cli', 'commands', 'config.js')
).href;
const commanderUrl = pathToFileURL(
  path.join(cliProjectRoot, 'node_modules', 'commander', 'index.js')
).href;

const workDirs: string[] = [];

afterAll(() => {
  for (const dir of workDirs) {
    rmSync(dir, { recursive: true, force: true });
  }
});

function runConfigReadInCleanProcess(args: string[]): {
  own: string[];
  packages: Set<string>;
  status: number | null;
} {
  const workDir = mkdtempSync(path.join(os.tmpdir(), 'openspec-config-read-startup-'));
  workDirs.push(workDir);
  const logFile = path.join(workDir, 'modules.log');
  const distPrefix = pathToFileURL(path.join(cliProjectRoot, 'dist')).href + '/';

  const script = `
    import { Command } from ${JSON.stringify(commanderUrl)};
    import { registerConfigCommand } from ${JSON.stringify(registerUrl)};
    const program = new Command('openspec');
    registerConfigCommand(program);
    await program.parseAsync(['node', 'openspec', 'config', ...${JSON.stringify(args)}]);
  `;

  const result = spawnSync(
    process.execPath,
    ['--import', hookUrl, '--input-type=module', '-e', script],
    {
      cwd: workDir,
      encoding: 'utf8',
      env: {
        ...process.env,
        OPENSPEC_TEST_MODULE_LOG: logFile,
        XDG_CONFIG_HOME: path.join(workDir, '.config'),
      },
    }
  );

  const urls = readFileSync(logFile, 'utf8').split('\n').filter(Boolean);
  const own: string[] = [];
  const packages = new Set<string>();
  for (const url of urls) {
    if (url.includes('/node_modules/')) {
      const after = url.split('/node_modules/').pop()!;
      const parts = after.split('/');
      packages.add(parts[0].startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]);
    } else if (url.startsWith(distPrefix)) {
      own.push(url.slice(distPrefix.length));
    }
  }
  return { own, packages, status: result.status };
}

describe('config read commands startup isolation', () => {
  it.each(['path', 'list', 'list --json', 'get profile'])(
    '`openspec config %s` reads settings without loading Zod, skills, or config.js',
    async (args) => {
      await ensureCliBuilt();
      const { own, packages, status } = runConfigReadInCleanProcess(args.split(' '));

      expect(status).toBe(0);
      expect(own).toContain('commands/config-read.js');
      expect(own).not.toContain('commands/config.js');
      expect(own).not.toContain('core/config-schema.js');
      expect(packages).not.toContain('zod');
      expect(packages).not.toContain('skills');
    }
  );
});
